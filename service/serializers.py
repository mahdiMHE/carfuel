from rest_framework import serializers

from fuel.serializers import OwnCarField  # فقط ماشین‌های خود کاربر قابل انتخاب‌اند

from .models import Service


class ServiceSerializer(serializers.ModelSerializer):
    # ماشین الزامی است و فقط از ماشین‌های خود کاربر
    car = OwnCarField(error_messages={'required': 'ماشین را انتخاب کنید.', 'null': 'ماشین را انتخاب کنید.'})
    car_name = serializers.SerializerMethodField()
    service_type = serializers.ChoiceField(choices=Service.TYPE_CHOICES, default=Service.OIL_CHANGE)
    service_type_label = serializers.SerializerMethodField()
    service_date = serializers.DateField(required=False)
    oil_name = serializers.CharField(
        required=False, allow_blank=True, max_length=100,
        error_messages={'max_length': 'نام روغن حداکثر ۱۰۰ کاراکتر باشد.'},
    )
    oil_filter_changed = serializers.BooleanField(required=False)
    air_filter_changed = serializers.BooleanField(required=False)
    cabin_filter_changed = serializers.BooleanField(required=False)

    class Meta:
        model = Service
        fields = [
            'id', 'service_type', 'service_type_label', 'car', 'car_name', 'service_date', 'odo',
            'oil_name', 'oil_filter_changed', 'air_filter_changed', 'cabin_filter_changed',
            'price', 'next_oil_change_odo', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']
        extra_kwargs = {
            'odo': {
                'error_messages': {
                    'required': 'کیلومتر را وارد کنید.',
                    'null': 'کیلومتر را وارد کنید.',
                    'invalid': 'کیلومتر باید عدد باشد.',
                    'min_value': 'کیلومتر نمی‌تواند منفی باشد.',
                },
            },
            'price': {
                'error_messages': {
                    'invalid': 'هزینه باید عدد باشد.',
                    'min_value': 'هزینه نمی‌تواند منفی باشد.',
                },
            },
            'next_oil_change_odo': {
                'error_messages': {
                    'invalid': 'کیلومتر تعویض بعدی باید عدد باشد.',
                    'min_value': 'کیلومتر تعویض بعدی نمی‌تواند منفی باشد.',
                },
            },
        }

    def get_car_name(self, obj):
        return obj.car.name

    def get_service_type_label(self, obj):
        return obj.get_service_type_display()

    def validate_oil_name(self, value):
        return ' '.join(value.split())

    def validate(self, attrs):
        # کیلومتر تعویض بعدی (اگر داده شده) باید از کیلومتر فعلی بیشتر باشد
        instance = self.instance
        odo = attrs['odo'] if 'odo' in attrs else (instance.odo if instance else None)
        nxt = (
            attrs['next_oil_change_odo']
            if 'next_oil_change_odo' in attrs
            else (instance.next_oil_change_odo if instance else None)
        )
        if nxt is not None and odo is not None and nxt <= odo:
            raise serializers.ValidationError(
                {'next_oil_change_odo': 'کیلومتر تعویض بعدی باید از کیلومتر فعلی بیشتر باشد.'}
            )
        return attrs