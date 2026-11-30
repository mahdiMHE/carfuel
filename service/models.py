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