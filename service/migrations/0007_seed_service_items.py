# service/migrations/000X_seed_service_items.py
#
# ساخت:  python manage.py makemigrations service --empty -n seed_service_items
# فایل ساخته‌شده خط dependencies درست را خودش دارد؛ فقط تابع seed و operations را مثل زیر بگذارید.
# (با مهاجرت‌ها اجرا می‌شود، پس هنگام انتشار روی هاست هم خودکار سرویس‌های پیش‌فرض ساخته می‌شوند.)
from django.db import migrations

# (عنوان، کیلومتر پیشنهادی تا سرویس بعدی، امکان «بازدید» به‌جای تعویض، ترتیب)
DEFAULT_ITEMS = [
    ('تسمه تایم', 65000, False, 10),
    ('صافی بنزین', 20000, False, 20),
    ('شمع و وایر', 40000, True, 30),   # می‌تواند «بازدید» یا «تعویض» باشد
]


def seed(apps, schema_editor):
    ServiceItem = apps.get_model('service', 'ServiceItem')
    for title, interval_km, allows_inspection, sort_order in DEFAULT_ITEMS:
        # اگر قبلاً (حتی با مقدار ویرایش‌شده در ادمین) وجود داشته باشد، دست نمی‌خورد
        ServiceItem.objects.get_or_create(
            title=title,
            defaults={
                'interval_km': interval_km,
                'allows_inspection': allows_inspection,
                'sort_order': sort_order,
            },
        )


class Migration(migrations.Migration):

    dependencies = [
            ('service', '0006_serviceitem_servicevisit_servicevisititem'),
        ]

    operations = [
        migrations.RunPython(seed, migrations.RunPython.noop),
    ]
