from django.db.models import IntegerField,FloatField, Sum, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework import serializers

from .models import Car, Card, fuel as Fuel


class CarSerializer(serializers.ModelSerializer):
    fuel_count = serializers.SerializerMethodField()
    total_litres = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()

    class Meta:
        model = Car
        fields = ['id', 'name', 'fuel_count', 'total_litres', 'total_price', 'created_at']
        read_only_fields = ['id', 'created_at']
        extra_kwargs = {
            'name': {
                'error_messages': {
                    'required': 'نام ماشین را وارد کنید.',
                    'blank': 'نام ماشین را وارد کنید.',
                    'null': 'نام ماشین را وارد کنید.',
                    'max_length': 'نام ماشین حداکثر ۱۰۰ کاراکتر باشد.',
                },
            },
        }

    def get_fuel_count(self, obj):
        # در لیست، با annotate محاسبه شده؛ در ساخت/ویرایش مستقیم شمرده می‌شود
        n = getattr(obj, 'fuel_count', None)
        return n if n is not None else obj.fuel_entries.count()

    def get_total_litres(self, obj):
        # مجموع لیتر سوخت‌گیری‌های این ماشین؛ در لیست با annotate محاسبه شده
        total = getattr(obj, 'total_litres', None)
        if total is None:
            total = obj.fuel_entries.aggregate(
                total=Coalesce(Sum('litre'), Value(0.0), output_field=FloatField())
            )['total']
        return round(total, 2)

    def get_total_price(self, obj):
        # مجموع هزینه سوخت‌گیری‌های این ماشین؛ در لیست با annotate محاسبه شده
        total = getattr(obj, 'total_price', None)
        if total is None:
            total = obj.fuel_entries.aggregate(
                total=Coalesce(Sum('price'), Value(0), output_field=IntegerField())
            )['total']
        return total

    def validate_name(self, value):
        value = ' '.join(value.split())  # فاصله‌های اضافه حذف شود
        if not value:
            raise serializers.ValidationError('نام ماشین را وارد کنید.')
        request = self.context.get('request')
        duplicates = Car.objects.filter(user=request.user, name__iexact=value)
        if self.instance is not None:
            duplicates = duplicates.exclude(pk=self.instance.pk)
        if duplicates.exists():
            raise serializers.ValidationError('ماشینی با این نام قبلاً ثبت کرده‌اید.')
        return value

class CardSerializer(serializers.ModelSerializer):
    fuel_count = serializers.SerializerMethodField()

    class Meta:
        model = Card
        fields = ['id', 'name', 'fuel_count', 'created_at']
        read_only_fields = ['id', 'created_at']
        extra_kwargs = {
            'name': {
                'error_messages': {
                    'required': 'نام کارت سوخت را وارد کنید.',
                    'blank': 'نام کارت سوخت را وارد کنید.',
                    'null': 'نام کارت سوخت را وارد کنید.',
                    'max_length': 'نام کارت سوخت حداکثر ۱۰۰ کاراکتر باشد.',
                },
            },
        }

    def get_fuel_count(self, obj):
        # در لیست، با annotate محاسبه شده؛ در ساخت/ویرایش مستقیم شمرده می‌شود
        n = getattr(obj, 'fuel_count', None)
        return n if n is not None else obj.fuel_entries.count()


    def validate_name(self, value):
        value = ' '.join(value.split())  # فاصله‌های اضافه حذف شود
        if not value:
            raise serializers.ValidationError('نام کارت سوخت را وارد کنید.')
        request = self.context.get('request')
        duplicates = Card.objects.filter(user=request.user, name__iexact=value)
        if self.instance is not None:
            duplicates = duplicates.exclude(pk=self.instance.pk)
        if duplicates.exists():
            raise serializers.ValidationError('کارت سوختی با این نام قبلاً ثبت کرده‌اید.')
        return value

class OwnCarField(serializers.PrimaryKeyRelatedField):
    """فقط ماشین‌های خود کاربر قابل انتخاب‌اند؛ شناسه‌ی ماشین دیگران رد می‌شود."""

    default_error_messages = {
        'does_not_exist': 'این ماشین پیدا نشد.',
        'incorrect_type': 'شناسه‌ی ماشین نامعتبر است.',
    }

    def get_queryset(self):
        request = self.context.get('request')
        if request is None or not request.user.is_authenticated:
            return Car.objects.none()
        return Car.objects.filter(user=request.user)


class FuelEntrySerializer(serializers.ModelSerializer):
    price_per_litre = serializers.ChoiceField(choices=[1500, 3000, 5000])
    fuel_date = serializers.DateField(required=False)
    car = OwnCarField(required=False, allow_null=True)   # اختیاری
    car_name = serializers.SerializerMethodField()

    class Meta:
        model = Fuel
        fields = ['id', 'litre', 'odo', 'price', 'price_per_litre', 'fuel_date',
                  'car', 'car_name', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_car_name(self, obj):
        return obj.car.name if obj.car_id else None

    def create(self, validated_data):
        # فرم اگر تاریخ نفرستد، تاریخ امروز ثبت می‌شود
        validated_data.setdefault('fuel_date', timezone.localdate())
        return super().create(validated_data)