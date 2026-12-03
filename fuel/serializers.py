from django.db.models import FloatField, Sum, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework import serializers

from .models import Car, Card, fuel as Fuel


def clean_name(value, queryset, instance, empty_message, duplicate_message):
    """فاصله‌های اضافه را حذف و تکراری بودن نام را (برای همان کاربر) بررسی می‌کند."""
    value = ' '.join(value.split())
    if not value:
        raise serializers.ValidationError(empty_message)
    duplicates = queryset.filter(name__iexact=value)
    if instance is not None:
        duplicates = duplicates.exclude(pk=instance.pk)
    if duplicates.exists():
        raise serializers.ValidationError(duplicate_message)
    return value


class FuelTotalsMixin:
    """تعداد، مجموع لیتر و مجموع مبلغ سوخت‌گیری‌ها؛ در لیست با annotate محاسبه شده، وگرنه مستقیم حساب می‌شود."""

    def get_fuel_count(self, obj):
        n = getattr(obj, 'fuel_count', None)
        return n if n is not None else obj.fuel_entries.count()

    def _sum(self, obj, attr, field):
        total = getattr(obj, attr, None)
        if total is None:
            total = obj.fuel_entries.aggregate(
                total=Coalesce(Sum(field), Value(0.0), output_field=FloatField())
            )['total']
        return round(total, 2)

    def get_total_litres(self, obj):
        return self._sum(obj, 'total_litres', 'litre')

    def get_total_price(self, obj):
        return self._sum(obj, 'total_price', 'price')


# ---------------- فیلدهایی که فقط داده‌های خود کاربر را می‌پذیرند ----------------
class OwnCarField(serializers.PrimaryKeyRelatedField):
    default_error_messages = {
        'does_not_exist': 'این ماشین پیدا نشد.',
        'incorrect_type': 'شناسه‌ی ماشین نامعتبر است.',
    }

    def get_queryset(self):
        request = self.context.get('request')
        if request is None or not request.user.is_authenticated:
            return Car.objects.none()
        return Car.objects.filter(user=request.user)


class OwnCardField(serializers.PrimaryKeyRelatedField):
    default_error_messages = {
        'does_not_exist': 'این کارت سوخت پیدا نشد.',
        'incorrect_type': 'شناسه‌ی کارت سوخت نامعتبر است.',
    }

    def get_queryset(self):
        request = self.context.get('request')
        if request is None or not request.user.is_authenticated:
            return Card.objects.none()
        return Card.objects.filter(user=request.user)


# ---------------- ماشین ----------------
class CarSerializer(FuelTotalsMixin, serializers.ModelSerializer):
    fuel_count = serializers.SerializerMethodField()
    total_litres = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()
    service_count = serializers.SerializerMethodField()
    total_price_service = serializers.SerializerMethodField()

    class Meta:
        model = Car
        fields = ['id', 'name', 'fuel_count', 'total_litres', 'total_price', 'service_count', 'total_price_service', 'created_at']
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

    def get_service_count(self, obj):
        # تعداد سرویس‌های ماشین (برای هشدار هنگام حذف). در لیست با annotate می‌آید؛
        # وگرنه از related_name='services' اپ service شمرده می‌شود (اگر آن اپ نصب نباشد، ۰)
        n = getattr(obj, 'service_count', None)
        if n is not None:
            return n
        services = getattr(obj, 'services', None)
        return services.count() if services is not None else 0

    def get_total_price_service(self, obj):
        total = getattr(obj, 'total_price_service', None)
        if total is not None:
            return total
        return obj.services.aggregate(
            total=Coalesce(
                Sum('price'),
                Value(0),
            )
        )['total'] or 0

    def validate_name(self, value):
        return clean_name(
            value, Car.objects.filter(user=self.context['request'].user), self.instance,
            'نام ماشین را وارد کنید.', 'ماشینی با این نام قبلاً ثبت کرده‌اید.',
        )


# ---------------- کارت سوخت ----------------
class CardSerializer(FuelTotalsMixin, serializers.ModelSerializer):
    # هر کارت سوخت به یک ماشین (از ماشین‌های خود کاربر) متصل است
    car = OwnCarField(error_messages={'required': 'ماشین را انتخاب کنید.', 'null': 'ماشین را انتخاب کنید.'})
    car_name = serializers.SerializerMethodField()
    fuel_count = serializers.SerializerMethodField()
    total_litres = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()

    class Meta:
        model = Card
        fields = ['id', 'name', 'car', 'car_name', 'fuel_count', 'total_litres', 'total_price', 'created_at']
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

    def get_car_name(self, obj):
        return obj.car.name if obj.car_id else None

    def validate_name(self, value):
        return clean_name(
            value, Card.objects.filter(user=self.context['request'].user), self.instance,
            'نام کارت سوخت را وارد کنید.', 'کارت سوختی با این نام قبلاً ثبت کرده‌اید.',
        )


# ---------------- سوخت‌گیری ----------------
class FuelEntrySerializer(serializers.ModelSerializer):
    price_per_litre = serializers.ChoiceField(choices=[1500, 3000, 5000, 10000])
    fuel_date = serializers.DateField(required=False)
    car = OwnCarField(required=False, allow_null=True)    # اختیاری
    card = OwnCardField(required=False, allow_null=True)  # اختیاری
    # کارت سوخت مستقل از ماشین است: برای هر ماشین می‌توان از کارت ماشین دیگر هم استفاده کرد.
    car_name = serializers.SerializerMethodField()
    card_name = serializers.SerializerMethodField()

    class Meta:
        model = Fuel
        fields = ['id', 'litre', 'odo', 'price', 'price_per_litre', 'fuel_date',
                  'car', 'car_name', 'card', 'card_name', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_car_name(self, obj):
        return obj.car.name if obj.car_id else None

    def get_card_name(self, obj):
        return obj.card.name if obj.card_id else None

    def create(self, validated_data):
        # فرم اگر تاریخ نفرستد، تاریخ امروز ثبت می‌شود
        validated_data.setdefault('fuel_date', timezone.localdate())
        return super().create(validated_data)