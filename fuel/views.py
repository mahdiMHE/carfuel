from rest_framework import generics
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count
from rest_framework import generics
from django.db.models import IntegerField,FloatField, Sum, Value
from django.db.models.functions import Coalesce

from .models import Car, Card, fuel
from .serializers import CarSerializer, CardSerializer, FuelEntrySerializer

class FuelEntryListCreate(generics.ListCreateAPIView):
    serializer_class = FuelEntrySerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # هر کاربر فقط رکوردهای خودش؛ select_related برای نمایش نام ماشین بدون کوئری اضافه
        return fuel.objects.filter(user=self.request.user).select_related('car')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class FuelEntryDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FuelEntrySerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    http_method_names = ['patch', 'delete', 'options']

    def get_queryset(self):
        return fuel.objects.filter(user=self.request.user).select_related('car')


    serializer_class = FuelEntrySerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    http_method_names = ['patch', 'delete', 'options']   # فقط ویرایش و حذف

    def get_queryset(self):
        # فقط رکوردهای خود کاربر؛ شناسه‌ی رکورد دیگران ۴۰۴ می‌دهد
        return fuel.objects.filter(user=self.request.user)

# ---- مدیریت ماشین‌ها (جدید) ----
class CarListCreate(generics.ListCreateAPIView):
    serializer_class = CarSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Car.objects.filter(user=self.request.user)
            .annotate(
                fuel_count=Count('fuel_entries'),
                total_litres=Coalesce(Sum('fuel_entries__litre'), Value(0.0), output_field=FloatField()),
                total_price=Coalesce(Sum('fuel_entries__price'), Value(0), output_field=IntegerField()),
                )
        )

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


# ---- مدیریت کارت سوخت (جدید) ----
class CardListCreate(generics.ListCreateAPIView):
    serializer_class = CardSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Card.objects.filter(user=self.request.user)
            .annotate(
                fuel_count=Count('fuel_entries'),
                )
        )

    def perform_create(self, serializer):
        serializer.save(car=self.request.car)
    
    
class CardDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CardSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    http_method_names = ['patch', 'delete', 'options']

    def get_queryset(self):
        # ماشین دیگران ۴۰۴ می‌دهد
        return Card.objects.filter(user=self.request.user)
