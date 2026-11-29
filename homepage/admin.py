from django.contrib import admin
from fuel.models import Car, fuel, Card

@admin.register(Car)
class CarAdmin(admin.ModelAdmin):
    list_display = ('name', 'user', 'created_at')
    list_filter = ('user',)
    search_fields = ('name', 'user__username')

@admin.register(Card)
class CardAdmin(admin.ModelAdmin):
    list_display = ('name', 'user', 'created_at')
    list_filter = ('user',)
    search_fields = ('name', 'user__username')

# Register your models here.
class fuelAdmin(admin.ModelAdmin):
    date_hierarchy = 'fuel_date'
    #fields = ('title', 'odo', 'fuel_date')
    list_display = ('litre', 'odo', 'price', 'price_per_litre', 'owner', 'fuel_date')
    list_filter = ('price_per_litre',)
    ordering = ['-fuel_date']
    search_fields = ['fuel_date']
    list_display_links = ('litre',)
    list_select_related = ('user', 'car')
    
    def owner(self, obj):
        return obj.user.username if obj.user else '—'
    @admin.display(description='User', ordering='user__username')
    def owner(self, obj):
        return obj.user.username if obj.user else '—'
    
admin.site.register(fuel,fuelAdmin)