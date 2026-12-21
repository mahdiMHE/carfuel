# fuel/spa_views.py — فایل جدید (کنار views.py)
# دو view برای سرو کردن برنامه‌ی React که با «npm run build» در frontend/dist ساخته می‌شود.
from django.conf import settings
from django.http import Http404, HttpResponse
from django.views.decorators.csrf import ensure_csrf_cookie


def _dist_file(name):
    # BASE_DIR در زمان درخواست خوانده می‌شود (نه هنگام import)؛ تست‌ها می‌توانند آن را عوض کنند
    return settings.BASE_DIR / 'frontend' / 'dist' / name


@ensure_csrf_cookie  # کوکی csrftoken از همان اولین بارگذاری صفحه ست می‌شود (ورود/ثبت‌نام به آن نیاز دارد)
def fuel_app(request, *args, **kwargs):
    """/fuel و همه‌ی زیرمسیرهایش (cars، services، profile، ...) همان index.html ساخته‌شده‌ی React را می‌گیرند؛
    مسیریابی داخل مرورگر با React Router انجام می‌شود."""
    try:
        html = _dist_file('index.html').read_text(encoding='utf-8')
    except FileNotFoundError:
        raise Http404('خروجی React پیدا نشد؛ داخل پوشه‌ی frontend دستور npm run build را اجرا کنید.')
    response = HttpResponse(html)
    response['Cache-Control'] = 'no-cache'  # index.html همیشه تازه باشد (فایل‌های JS/CSS نام یکتا دارند)
    return response


def service_worker(request):
    """
    Service Worker (PWA) باید از مسیری سرو شود که scope آن (/fuel/) را پوشش دهد.
    فایل ساخته‌شده‌ی Vite در /static/fuel/sw.js است و scope آن فقط /static/fuel/ می‌شد،
    پس همان فایل را اینجا در /fuel/sw.js برمی‌گردانیم.
    """
    try:
        body = _dist_file('sw.js').read_text(encoding='utf-8')
    except FileNotFoundError:
        raise Http404('sw.js پیدا نشد؛ npm run build را اجرا کنید.')
    response = HttpResponse(body, content_type='application/javascript; charset=utf-8')
    response['Service-Worker-Allowed'] = '/fuel/'
    response['Cache-Control'] = 'no-cache'  # مرورگر همیشه نسخه‌ی تازه‌ی SW را بررسی کند
    return response