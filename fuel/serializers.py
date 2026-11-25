from rest_framework import serializers
from .models import fuel

class FuelEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = fuel
        fields = ['id', 'litre', 'odo', 'price', 'price_per_litre', 'fuel_date', 'created_at']
        read_only_fields = ['id', 'created_at']