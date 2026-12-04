from django.db import transaction
from rest_framework import serializers

from fuel.serializers import OwnCarField  # فقط ماشین‌های خود کاربر قابل انتخاب‌اند

from .models import Service, ServiceItem, ServiceVisit, ServiceVisitItem


# ---------------- تعویض روغن ----------------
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


# ---------------- سرویس‌های دیگر ----------------
class ServiceItemSerializer(serializers.ModelSerializer):
    """فهرست عنوان سرویس‌ها (فقط خواندنی؛ مدیریت از ادمین)."""

    class Meta:
        model = ServiceItem
        fields = ['id', 'title', 'interval_km', 'allows_inspection']


class VisitItemSerializer(serializers.ModelSerializer):
    item = serializers.PrimaryKeyRelatedField(
        queryset=ServiceItem.objects.all(),
        error_messages={
            'required': 'سرویس را مشخص کنید.',
            'null': 'سرویس را مشخص کنید.',
            'does_not_exist': 'این سرویس پیدا نشد.',
            'incorrect_type': 'شناسه‌ی سرویس نامعتبر است.',
        },
    )
    item_title = serializers.CharField(source='item.title', read_only=True)
    interval_km = serializers.IntegerField(source='item.interval_km', read_only=True)
    action = serializers.ChoiceField(
        choices=ServiceVisitItem.ACTION_CHOICES,
        default=ServiceVisitItem.REPLACE,
        error_messages={'invalid_choice': 'عمل باید «تعویض» یا «بازدید» باشد.'},
    )

    class Meta:
        model = ServiceVisitItem
        fields = ['id', 'item', 'item_title', 'interval_km', 'action', 'next_due_odo']
        read_only_fields = ['id', 'next_due_odo']


class ServiceVisitSerializer(serializers.ModelSerializer):
    car = OwnCarField(error_messages={'required': 'ماشین را انتخاب کنید.', 'null': 'ماشین را انتخاب کنید.'})
    car_name = serializers.SerializerMethodField()
    service_date = serializers.DateField(required=False)
    items = VisitItemSerializer(many=True)

    class Meta:
        model = ServiceVisit
        fields = ['id', 'car', 'car_name', 'service_date', 'odo', 'price', 'items', 'created_at']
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
        }

    def get_car_name(self, obj):
        return obj.car.name

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError('حداقل یک سرویس را انتخاب کنید.')

        # سرویس‌های غیرفعال فقط اگر از قبل در همین ثبت بوده‌اند قابل نگه‌داشتن‌اند
        existing = set()
        if self.instance is not None:
            existing = set(self.instance.items.values_list('item_id', flat=True))

        seen = set()
        for entry in items:
            item = entry.get('item')
            if item is None:
                raise serializers.ValidationError('سرویس را مشخص کنید.')
            if item.pk in seen:
                raise serializers.ValidationError('یک سرویس را نمی‌توان دو بار ثبت کرد.')
            seen.add(item.pk)
            if not item.is_active and item.pk not in existing:
                raise serializers.ValidationError(f'سرویس «{item.title}» دیگر فعال نیست.')
            if entry.get('action') == ServiceVisitItem.INSPECT and not item.allows_inspection:
                raise serializers.ValidationError(f'«{item.title}» فقط تعویض می‌شود و بازدید ندارد.')
        return items

    @staticmethod
    def _replace_items(visit, items):
        visit.items.all().delete()
        ServiceVisitItem.objects.bulk_create([
            ServiceVisitItem(
                visit=visit,
                item=entry['item'],
                action=entry.get('action', ServiceVisitItem.REPLACE),
                next_due_odo=visit.odo + entry['item'].interval_km,
            )
            for entry in items
        ])

    @staticmethod
    def _recompute_next_due(visit):
        rows = list(visit.items.select_related('item'))
        for row in rows:
            row.next_due_odo = visit.odo + row.item.interval_km
        ServiceVisitItem.objects.bulk_update(rows, ['next_due_odo'])

    @transaction.atomic
    def create(self, validated_data):
        items = validated_data.pop('items')
        visit = ServiceVisit.objects.create(**validated_data)
        self._replace_items(visit, items)
        return visit

    @transaction.atomic
    def update(self, instance, validated_data):
        items = validated_data.pop('items', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if items is not None:
            self._replace_items(instance, items)
        else:
            self._recompute_next_due(instance)  # ممکن است فقط کیلومتر عوض شده باشد
        return instance
