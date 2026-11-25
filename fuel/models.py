from django.db import models
from django.conf import settings

# Create your models here.
class fuel(models.Model):
    litre = models.FloatField(null=True)
    odo = models.BigIntegerField(null=True)
    price = models.FloatField(null=True)
    price_per_litre = models.IntegerField(null=True)
    fuel_date = models.DateField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                             null=True, blank=True, related_name='fuel_entries')

    class Meta:
        ordering = ['-fuel_date']

    def __str__(self):
        return f"{self.litre} - {self.fuel_date}"


