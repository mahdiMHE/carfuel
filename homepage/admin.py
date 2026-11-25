from django.contrib import admin
from fuel.models import fuel

# Register your models here.
class fuelAdmin(admin.ModelAdmin):
    date_hierarchy = 'fuel_date'
    #fields = ('title', 'odo', 'fuel_date')
    list_display = ('litre', 'odo', 'price', 'price_per_litre', 'owner', 'fuel_date')
    list_filter = ('price_per_litre',)
    ordering = ['-fuel_date']
    search_fields = ['fuel_date']
    list_display_links = ('litre',)
    def owner(self, obj):
        return obj.user.username if obj.user else '—'
    
admin.site.register(fuel,fuelAdmin)