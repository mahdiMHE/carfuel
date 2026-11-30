from django.contrib import admin

# Register your models here.
from django.contrib import admin

from .models import Service


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    date_hierarchy = 'service_date'
    list_display = ('car', 'owner', 'service_type', 'service_date', 'odo', 'next_oil_change_odo')
    list_filter = ('service_type', 'car__user', 'car')
    search_fields = ('car__name', 'oil_name', 'car__user__username')
    list_select_related = ('car', 'car__user')

    @admin.display(description='User', ordering='car__user__username')
    def owner(self, obj):
        return obj.car.user.username