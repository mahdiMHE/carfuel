from django.db import models
from django.conf import settings

# Create your models here.

    
class Car(models.Model):
    """ماشین؛ هر ماشین متعلق به یک کاربر است و چند سوخت‌گیری می‌تواند داشته باشد."""
    name = models.CharField(max_length=100)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='cars')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

class Card(models.Model):
    """کارت سوخت هر کارت سوخت متعلق به یک ماشین است و چند سوخت‌گیری می‌تواند داشته باشد."""
    name = models.CharField(max_length=100)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,  null=True,
        blank=True, related_name='cards')
    car = models.ForeignKey(Car, on_delete=models.SET_NULL, null=True, blank=True, related_name='cards')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name
    
class fuel(models.Model):
    litre = models.FloatField(null=True)
    odo = models.BigIntegerField(null=True)
    price = models.FloatField(null=True)
    price_per_litre = models.IntegerField(null=True)
    fuel_date = models.DateField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                             null=True, blank=True, related_name='fuel_entries')
    # هر سوخت‌گیری حداکثر یک ماشین دارد و انتخاب ماشین اختیاری است.
        # با حذف ماشین، سوخت‌گیری‌هایش حذف نمی‌شوند و فقط بدون ماشین می‌مانند (SET_NULL).
    car = models.ForeignKey(Car, on_delete=models.SET_NULL,
                                null=True, blank=True, related_name='fuel_entries')
    card = models.ForeignKey(Card, on_delete=models.SET_NULL,
                                    null=True, blank=True, related_name='fuel_entries')

    class Meta:
        ordering = ['-fuel_date']

    def __str__(self):
        return f"{self.litre} - {self.fuel_date}"


