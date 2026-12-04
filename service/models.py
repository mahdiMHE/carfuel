from django.db import models
from django.utils import timezone


class Service(models.Model):
    """
    سرویس انجام‌شده روی یک ماشین.
    هر ماشین چند سرویس دارد و هر سرویس فقط به یک ماشین متصل است.
    مالکیت از طریق ماشین مشخص می‌شود (car.user)؛ فیلد user جدا لازم نیست.
    """
    OIL_CHANGE = 'oil_change'
    TYPE_CHOICES = [
        (OIL_CHANGE, 'تعویض روغن'),
        # سرویس‌های بعدی را اینجا اضافه کنید
    ]

    # ارجاع با رشته ('fuel.Car') تا این اپ مدل‌های fuel را import نکند.
    # با حذف ماشین، سرویس‌های ثبت‌شده‌ی آن هم حذف می‌شوند (CASCADE).
    # related_name='services' یعنی از هر ماشین: car.services
    car = models.ForeignKey('fuel.Car', on_delete=models.CASCADE, related_name='services')
    service_type = models.CharField(max_length=30, choices=TYPE_CHOICES, default=OIL_CHANGE)
    service_date = models.DateField(default=timezone.localdate)
    odo = models.PositiveBigIntegerField()  # کیلومتر هنگام سرویس

    # --- فیلدهای «تعویض روغن» ---
    oil_name = models.CharField(max_length=100, blank=True, default='')           # اختیاری
    oil_filter_changed = models.BooleanField(default=False)                       # فیلتر روغن
    air_filter_changed = models.BooleanField(default=False)                       # فیلتر هوا
    cabin_filter_changed = models.BooleanField(default=False)                     # فیلتر هوای کابین
    next_oil_change_odo = models.PositiveBigIntegerField(null=True, blank=True)   # یادآوری؛ اختیاری
    price = models.PositiveBigIntegerField(null=True, blank=True)                 # هزینه کل سرویس

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-service_date', '-odo', '-id']

    def __str__(self):
        return f"{self.get_service_type_display()} - {self.car} - {self.service_date}"


# ======================================================================
#  سرویس‌های دیگر (تسمه تایم، صافی بنزین، شمع و وایر، ...)
#  کاملاً جدا از مدل Service (تعویض روغن)
# ======================================================================
class ServiceItem(models.Model):
    """
    فهرست عنوان سرویس‌ها و کیلومتر پیشنهادی تا سرویس بعدی؛ از پنل ادمین مدیریت می‌شود.
    interval_km فاصله است، نه عدد مطلق: سرویس بعدی = کیلومتر انجام سرویس + interval_km
    (مثلاً تسمه تایم را در ۸۵٬۰۰۰ انجام دهید، یادآوری بعدی ۱۲۵٬۰۰۰ است).
    """
    title = models.CharField(max_length=100, unique=True)
    interval_km = models.PositiveIntegerField()
    # برخی سرویس‌ها (مثل شمع و وایر) می‌توانند فقط «بازدید» شوند، نه تعویض
    allows_inspection = models.BooleanField(default=False)
    # به‌جای حذف یک سرویس که قبلاً ثبت شده، غیرفعالش کنید تا در فرم‌های جدید نیاید
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.title


class ServiceVisit(models.Model):
    """یک بار ثبت سرویس‌های دیگر برای یک ماشین: یک کیلومتر، یک هزینه‌ی کل، و چند سرویس انجام‌شده."""
    car = models.ForeignKey('fuel.Car', on_delete=models.CASCADE, related_name='service_visits')
    service_date = models.DateField(default=timezone.localdate)
    odo = models.PositiveBigIntegerField()                       # کیلومتر انجام سرویس
    price = models.PositiveBigIntegerField(null=True, blank=True)  # هزینه‌ی کل؛ اختیاری
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-service_date', '-odo', '-id']

    def __str__(self):
        return f"{self.car} - {self.service_date} - {self.odo}"


class ServiceVisitItem(models.Model):
    """یکی از سرویس‌های انجام‌شده در یک ثبت."""
    REPLACE = 'replace'
    INSPECT = 'inspect'
    ACTION_CHOICES = [(REPLACE, 'تعویض'), (INSPECT, 'بازدید')]

    visit = models.ForeignKey(ServiceVisit, on_delete=models.CASCADE, related_name='items')
    # PROTECT: سرویسی که ثبت شده با حذف از فهرست پاک نشود (به‌جای حذف، غیرفعال کنید)
    item = models.ForeignKey(ServiceItem, on_delete=models.PROTECT, related_name='visit_items')
    action = models.CharField(max_length=10, choices=ACTION_CHOICES, default=REPLACE)
    # کیلومتر سرویس بعدی؛ هنگام ثبت از روی (کیلومتر + interval_km) ذخیره می‌شود
    # تا با تغییر بعدیِ interval_km در فهرست، سابقه‌ی قبلی عوض نشود
    next_due_odo = models.PositiveBigIntegerField()

    class Meta:
        ordering = ['item__sort_order', 'item_id']
        constraints = [
            models.UniqueConstraint(fields=['visit', 'item'], name='unique_service_item_per_visit'),
        ]

    def __str__(self):
        return f"{self.item} ({self.get_action_display()})"
