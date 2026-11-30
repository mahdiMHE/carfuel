from django.shortcuts import render

# Create your views here.
from rest_framework import generics
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import IsAuthenticated

from .models import Service
from .serializers import ServiceSerializer


class ServiceListCreate(generics.ListCreateAPIView):
    serializer_class = ServiceSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # مالکیت از طریق ماشین؛ فقط سرویس‌های ماشین‌های خود کاربر
        return Service.objects.filter(car__user=self.request.user).select_related('car')
    # perform_create لازم نیست: ماشین از بدنه می‌آید و OwnCarField بررسی می‌کند که ماشین خود کاربر باشد.


class ServiceDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ServiceSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'patch', 'delete', 'options']   # get برای صفحه‌ی ویرایش

    def get_queryset(self):
        # سرویس ماشین دیگران ۴۰۴ می‌دهد
        return Service.objects.filter(car__user=self.request.user).select_related('car')