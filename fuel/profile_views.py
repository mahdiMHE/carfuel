"""
پروفایل کاربر: نام، ایمیل (اختیاری) و تغییر رمز عبور.
از همان جدول User خود جنگو استفاده می‌کند (first_name و email)؛ مدل یا migration جدیدی لازم نیست.
مسیر فایل: fuel/profile_views.py

این view ها هم Django معمولی‌اند (نه DRF) تا محافظت CSRF خود جنگو اعمال شود.
"""
from django.contrib.auth import get_user_model, update_session_auth_hash
from django.core.cache import cache
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods, require_POST

from .auth_views import THROTTLE_MSG, _count, _json_body, _password_errors

User = get_user_model()

NAME_MAX = 150
EMAIL_MAX = 254


def _unauthorized():
    return JsonResponse({'detail': 'برای این کار باید وارد شوید.'}, status=401)


def _bad_request():
    return JsonResponse({'detail': 'درخواست نامعتبر است.'}, status=400)


def _profile(user):
    return {
        'username': user.username,
        'first_name': user.first_name,
        'email': user.email,
        # حساب‌های قدیمیِ بدون رمز عبور (نسخه‌ی «فقط نام کاربری») هنوز رمز ندارند
        'has_password': user.has_usable_password(),
    }


@require_http_methods(['GET', 'PATCH'])
def profile(request):
    """GET: اطلاعات پروفایل. PATCH: ویرایش نام و ایمیل (هر کدام که فرستاده شود)."""
    user = request.user
    if not user.is_authenticated:
        return _unauthorized()
    if request.method == 'GET':
        return JsonResponse(_profile(user))

    # محدودیت تعداد ویرایش (جلوگیری از امتحان کردن انبوه ایمیل‌ها برای فهمیدن ایمیل‌های ثبت‌شده)
    if _count(f'profile_edit:{user.pk}', 3600) > 30:
        return JsonResponse({'detail': THROTTLE_MSG}, status=429)

    payload = _json_body(request)
    if payload is None:
        return _bad_request()

    errors = {}
    update_fields = []

    if 'first_name' in payload:
        name = payload['first_name']
        if not isinstance(name, str):
            errors['first_name'] = ['نام نامعتبر است.']
        else:
            name = ' '.join(name.split())  # فاصله‌های اضافه حذف شود
            if len(name) > NAME_MAX:
                errors['first_name'] = [f'نام حداکثر {NAME_MAX} کاراکتر باشد.']
            else:
                user.first_name = name
                update_fields.append('first_name')

    if 'email' in payload:
        email = payload['email']
        if not isinstance(email, str):
            errors['email'] = ['ایمیل نامعتبر است.']
        else:
            email = email.strip()
            if not email:
                user.email = ''  # ایمیل اختیاری است؛ خالی یعنی پاک کردن
                update_fields.append('email')
            elif len(email) > EMAIL_MAX:
                errors['email'] = ['ایمیل معتبر نیست.']
            else:
                try:
                    validate_email(email)
                except DjangoValidationError:
                    errors['email'] = ['ایمیل معتبر نیست.']
                else:
                    email = User.objects.normalize_email(email)
                    # برای بازیابی رمز عبور، هر ایمیل باید فقط به یک حساب تعلق داشته باشد
                    if User.objects.filter(email__iexact=email).exclude(pk=user.pk).exists():
                        errors['email'] = ['این ایمیل قبلاً برای حساب دیگری ثبت شده است.']
                    else:
                        user.email = email
                        update_fields.append('email')

    if errors:
        return JsonResponse({'errors': errors}, status=400)
    if update_fields:
        user.save(update_fields=update_fields)
    return JsonResponse(_profile(user))


@require_POST
def change_password(request):
    """تغییر رمز عبور: رمز فعلی + رمز جدید."""
    user = request.user
    if not user.is_authenticated:
        return _unauthorized()

    payload = _json_body(request)
    if payload is None:
        return _bad_request()
    current = payload.get('current_password', '')
    new = payload.get('new_password', '')
    if not isinstance(current, str) or not isinstance(new, str):
        return _bad_request()

    # قفل موقت بعد از چند رمز فعلیِ اشتباه (جلوگیری از حدس رمز از طریق همین فرم)
    fail_key = f'pwchange_fail:{user.pk}'
    if cache.get(fail_key, 0) >= 5:
        return JsonResponse({'detail': THROTTLE_MSG}, status=429)

    errors = {}
    has_password = user.has_usable_password()

    if has_password:
        if not current:
            errors['current_password'] = ['رمز عبور فعلی را وارد کنید.']
        elif not user.check_password(current):
            _count(fail_key, 900)
            errors['current_password'] = ['رمز عبور فعلی اشتباه است.']

    new_errors = _password_errors(new, user.username)
    if new_errors:
        errors['new_password'] = new_errors
    elif has_password and 'current_password' not in errors and current == new:
        errors['new_password'] = ['رمز جدید باید با رمز فعلی فرق کند.']

    if errors:
        return JsonResponse({'errors': errors}, status=400)

    user.set_password(new)
    user.save(update_fields=['password'])
    # سشن فعلی معتبر می‌ماند؛ سشن‌های دیگر (مثلاً مرورگرهای دیگر) با تغییر رمز بیرون می‌افتند
    update_session_auth_hash(request, user)
    cache.delete(fail_key)
    return JsonResponse({'ok': True})