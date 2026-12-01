"""
ثبت‌نام، ورود، خروج و وضعیت کاربر — با نام کاربری و رمز عبور.

از جدول و سیستم احراز هویت خود جنگو (django.contrib.auth) استفاده می‌کند:
رمز عبور هش می‌شود، سشن با login() ساخته می‌شود و قوانین رمز عبور از
AUTH_PASSWORD_VALIDATORS در settings.py می‌آید.

این view ها عمداً Django معمولی‌اند (نه DRF) تا محافظت CSRF خود جنگو
روی ثبت‌نام و ورود هم اعمال شود (DRF برای کاربر لاگین‌نکرده CSRF را بررسی نمی‌کند).

مسیر فایل: fuel/auth_views.py
"""
import json
import re

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

User = get_user_model()

# حروف کوچک انگلیسی + «.» و «_» ، بین ۳ تا ۳۰ کاراکتر، حداقل یک حرف
# (اگر عدد هم می‌خواهید: [a-z0-9._] ؛ و در AuthModal.jsx هم همین را عوض کنید)
USERNAME_RE = re.compile(r'(?=.*[a-z])[a-z._]{3,30}')
MIN_PASSWORD = 8
MAX_PASSWORD = 128  # سقف طول، برای جلوگیری از فشار بی‌دلیل روی هش کردن

INVALID_MSG = 'نام کاربری باید ۳ تا ۳۰ کاراکتر و فقط شامل حروف کوچک انگلیسی، نقطه (.) و زیرخط (_) باشد.'
TAKEN_MSG = 'این نام کاربری قبلاً انتخاب شده است.'
BAD_LOGIN_MSG = 'نام کاربری یا رمز عبور اشتباه است.'
THROTTLE_MSG = 'تعداد تلاش‌ها زیاد است؛ کمی بعد دوباره تلاش کنید.'
BAD_REQUEST_MSG = 'درخواست نامعتبر است.'

# پیام فارسی برای خطاهای رایج validator های جنگو
PASSWORD_MESSAGES = {
    'password_too_common': 'این رمز عبور بسیار رایج است؛ رمز دیگری انتخاب کنید.',
    'password_entirely_numeric': 'رمز عبور نباید فقط عدد باشد.',
    'password_too_similar': 'رمز عبور نباید شبیه نام کاربری باشد.',
}


# ---------------------------------------------------------------- کمکی‌ها

def _is_valid_username(username):
    return isinstance(username, str) and USERNAME_RE.fullmatch(username) is not None


def _is_taken(username):
    # iexact: با کاربرانی که قبلاً با حروف بزرگ ساخته شده‌اند (مثل Admin) هم تداخل نکند
    return User.objects.filter(username__iexact=username).exists()


def _password_errors(password, username=''):
    if not isinstance(password, str) or len(password) < MIN_PASSWORD:
        return [f'رمز عبور باید حداقل {MIN_PASSWORD} کاراکتر باشد.']
    if len(password) > MAX_PASSWORD:
        return [f'رمز عبور نباید بیشتر از {MAX_PASSWORD} کاراکتر باشد.']
    try:
        validate_password(password, user=User(username=username))
    except DjangoValidationError as exc:
        return [PASSWORD_MESSAGES.get(e.code, e.message) for e in exc.error_list]
    return []


def _json_body(request):
    try:
        payload = json.loads(request.body or b'{}')
    except ValueError:
        return None
    return payload if isinstance(payload, dict) else None


def _count(key, window):
    """شمارنده‌ی ساده در کش جنگو (با انقضا)."""
    cache.add(key, 0, timeout=window)
    try:
        return cache.incr(key)
    except ValueError:  # کلید بین add و incr منقضی شد
        cache.set(key, 1, timeout=window)
        return 1


def _throttled(request, scope, limit, window):
    """
    محدودیت تعداد درخواست بر اساس IP.
    پشت Nginx/پروکسی، REMOTE_ADDR آدرس پروکسی است؛ در آن حالت IP واقعی را
    به‌صورت امن (فقط از پروکسی مورد اعتماد) تنظیم کنید. اگر چند worker دارید،
    در settings یک کش مشترک (Redis یا database cache) بگذارید تا شمارنده‌ها بین
    worker ها یکی باشد.
    """
    ip = request.META.get('REMOTE_ADDR', 'unknown')
    return _count(f'throttle:{scope}:{ip}', window) > limit


def _current(request):
    user = request.user
    return JsonResponse({
        'authenticated': True,
        'username': user.username,
        'first_name': user.first_name,
    })

# ---------------------------------------------------------------- viewها

@ensure_csrf_cookie
@require_GET
def me(request):
    """وضعیت کاربر فعلی + گذاشتن کوکی csrftoken (React در شروع برنامه صدایش می‌زند)."""
    if request.user.is_authenticated:
        return _current(request)
    return JsonResponse({'authenticated': False})


@require_GET
def username_available(request):
    """بررسی آزاد بودن نام کاربری: GET /api/auth/username-available/?u=name"""
    if _throttled(request, 'check', limit=60, window=60):
        return JsonResponse({'detail': THROTTLE_MSG}, status=429)

    username = request.GET.get('u', '')
    if not _is_valid_username(username):
        return JsonResponse({'available': False, 'reason': 'invalid'})
    if _is_taken(username):
        return JsonResponse({'available': False, 'reason': 'taken'})
    return JsonResponse({'available': True})


@require_POST
def register(request):
    """ساخت کاربر با نام کاربری و رمز عبور، و ورود خودکار (سشن)."""
    if request.user.is_authenticated:
        return _current(request)  # مثلاً در تب دیگری وارد شده

    if _throttled(request, 'register', limit=10, window=3600):
        return JsonResponse({'detail': THROTTLE_MSG}, status=429)

    payload = _json_body(request)
    if payload is None:
        return JsonResponse({'detail': BAD_REQUEST_MSG}, status=400)

    username = payload.get('username', '')
    password = payload.get('password', '')

    errors = {}
    username_ok = _is_valid_username(username)
    if not username_ok:
        errors['username'] = [INVALID_MSG]
    password_errors = _password_errors(password, username if username_ok else '')
    if password_errors:
        errors['password'] = password_errors
    if errors:
        return JsonResponse({'errors': errors}, status=400)

    try:
        with transaction.atomic():
            if _is_taken(username):
                raise IntegrityError
            # create_user رمز را هش می‌کند (هرگز به‌صورت متن ساده ذخیره نمی‌شود)
            user = User.objects.create_user(username=username, password=password)
    except IntegrityError:
        # اگر دو نفر همزمان یک نام را بگیرند، قید unique دیتابیس جلوی دومی را می‌گیرد
        return JsonResponse({'errors': {'username': [TAKEN_MSG]}}, status=409)

    login(request, user, backend='django.contrib.auth.backends.ModelBackend')
    return JsonResponse({'authenticated': True, 'username': user.username}, status=201)


@require_POST
def login_view(request):
    """ورود با نام کاربری و رمز عبور."""
    if request.user.is_authenticated:
        return _current(request)

    if _throttled(request, 'login', limit=30, window=600):
        return JsonResponse({'detail': THROTTLE_MSG}, status=429)

    payload = _json_body(request)
    if payload is None:
        return JsonResponse({'detail': BAD_REQUEST_MSG}, status=400)

    username = payload.get('username', '')
    password = payload.get('password', '')
    if (
        not isinstance(username, str) or not isinstance(password, str)
        or not username or not password
        or len(username) > 150 or len(password) > MAX_PASSWORD
    ):
        return JsonResponse({'detail': BAD_LOGIN_MSG}, status=401)

    # قفل موقت بعد از چند ورود ناموفق پشت‌سرهم برای یک نام کاربری (جلوگیری از حدس رمز)
    fail_key = f'login_fail:{username.lower()}'
    if cache.get(fail_key, 0) >= 8:
        return JsonResponse({'detail': THROTTLE_MSG}, status=429)

    user = authenticate(request, username=username, password=password)
    if user is None:
        _count(fail_key, 900)
        # پیام عمداً یکسان است تا معلوم نشود کدام‌یک (نام کاربری یا رمز) اشتباه بوده
        return JsonResponse({'detail': BAD_LOGIN_MSG}, status=401)

    cache.delete(fail_key)
    login(request, user)
    return _current(request)


@require_POST
def logout_view(request):
    """خروج (سشن پاک می‌شود)."""
    logout(request)
    return JsonResponse({'authenticated': False})
