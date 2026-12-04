from django.contrib import admin

from .models import Service, ServiceItem, ServiceVisit, ServiceVisitItem


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    date_hierarchy = 'service_date'
    list_display = ('car', 'owner', 'service_type', 'service_date', 'odo', 'price', 'next_oil_change_odo')
    list_filter = ('service_type', 'car__user', 'car')
    search_fields = ('car__name', 'oil_name', 'car__user__username')
    list_select_related = ('car', 'car__user')

    @admin.display(description='User', ordering='car__user__username')
    def owner(self, obj):
        return obj.car.user.username


@admin.register(ServiceItem)
class ServiceItemAdmin(admin.ModelAdmin):
    """عنوان سرویس‌ها و کیلومتر پیشنهادی تا سرویس بعدی را از اینجا اضافه و ویرایش کنید."""
    list_display = ('title', 'interval_km', 'allows_inspection', 'is_active', 'sort_order')
    list_editable = ('interval_km', 'allows_inspection', 'is_active', 'sort_order')
    search_fields = ('title',)


class ServiceVisitItemInline(admin.TabularInline):
    model = ServiceVisitItem
    extra = 0
    autocomplete_fields = ('item',)


@admin.register(ServiceVisit)
class ServiceVisitAdmin(admin.ModelAdmin):
    date_hierarchy = 'service_date'
    list_display = ('car', 'owner', 'service_date', 'odo', 'price')
    list_filter = ('car__user', 'car')
    search_fields = ('car__name', 'car__user__username')
    list_select_related = ('car', 'car__user')
    inlines = [ServiceVisitItemInline]

    @admin.display(description='User', ordering='car__user__username')
    def owner(self, obj):
        return obj.car.user.username
