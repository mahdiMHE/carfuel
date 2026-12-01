from django.apps import apps
from django.db.models import Count, FloatField, IntegerField, OuterRef, Subquery, Sum, Value
from django.db.models.functions import Coalesce
from rest_framework import generics
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import IsAuthenticated

from .models import Car, Card, fuel
from .serializers import CarSerializer, CardSerializer, FuelEntrySerializer


def totals():
    """مجموع لیتر و مبلغ سوخت‌گیری‌ها (صفر اگر سوخت‌گیری ندارد) — برای ماشین و کارت سوخت."""
    return {
        'fuel_count': Count('fuel_entries'),
        'total_litres': Coalesce(Sum('fuel_entries__litre'), Value(0.0), output_field=FloatField()),
        'total_price': Coalesce(Sum('fuel_entries__price'), Value(0.0), output_field=FloatField()),
    }


def service_count():
    """تعداد سرویس‌های ماشین (اپ service). با Subquery حساب می‌شود، نه با Count('services')،
    چون join دوم روی همان کوئری، مجموع لیتر و مبلغ سوخت‌گیری را چند برابر می‌کرد.
    مدل با apps.get_model گرفته می‌شود تا fuel مستقیماً service را import نکند."""
    try:
        Service = apps.get_model('service', 'Service')
    except LookupError:  # اپ service نصب نیست
        return Value(0, output_field=IntegerField())
    return Coalesce(
        Subquery(
            Service.objects.filter(car=OuterRef('pk')).order_by().values('car')
            .annotate(n=Count('pk')).values('n')[:1],
            output_field=IntegerField(),
        ),
        Value(0),
        output_field=IntegerField(),
    )
def total_price_service():
    try:
        Service = apps.get_model('service', 'Service')
    except LookupError:
        return Value(0, output_field=IntegerField())

    subquery = (
        Service.objects
        .filter(car_id=OuterRef('pk'))
        .order_by()
        .values('car_id')
        .annotate(total=Sum('price'))
        .values('total')
    )

    return Coalesce(
        Subquery(subquery, output_field=IntegerField()),
        Value(0, output_field=IntegerField()),
        output_field=IntegerField(),
    )


# ---------------- سوخت‌گیری ----------------
class FuelEntryListCreate(generics.ListCreateAPIView):
    serializer_class = FuelEntrySerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # هر کاربر فقط رکوردهای خودش؛ select_related برای نمایش نام ماشین و کارت بدون کوئری اضافه
        return fuel.objects.filter(user=self.request.user).select_related('car', 'card')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class FuelEntryDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FuelEntrySerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    http_method_names = ['patch', 'delete', 'options']   # فقط ویرایش و حذف

    def get_queryset(self):
        # فقط رکوردهای خود کاربر؛ شناسه‌ی رکورد دیگران ۴۰۴ می‌دهد
        return fuel.objects.filter(user=self.request.user).select_related('car', 'card')


# ---------------- ماشین‌ها ----------------
class CarListCreate(generics.ListCreateAPIView):
    serializer_class = CarSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Car.objects.filter(user=self.request.user).annotate(**totals(), service_count=service_count(), total_price_service=total_price_service())

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class CarDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CarSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    http_method_names = ['patch', 'delete', 'options']

    def get_queryset(self):
        # ماشین دیگران ۴۰۴ می‌دهد
        return Car.objects.filter(user=self.request.user)


# ---------------- کارت‌های سوخت ----------------
class CardListCreate(generics.ListCreateAPIView):
    serializer_class = CardSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Card.objects.filter(user=self.request.user)
            .select_related('car')
            .annotate(**totals())
        )

    def perform_create(self, serializer):
        # مالک را همیشه خود view تعیین می‌کند. ماشین از بدنه‌ی درخواست می‌آید و
        # serializer بررسی می‌کند که ماشین خود کاربر باشد (request.car وجود ندارد).
        serializer.save(user=self.request.user)


class CardDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CardSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    http_method_names = ['patch', 'delete', 'options']

    def get_queryset(self):
        # کارت سوخت دیگران ۴۰۴ می‌دهد
        return Card.objects.filter(user=self.request.user).select_related('car')