#from django.shortcuts import render
#from django.http import HttpResponse

# Create your views here.
#def fuel_index(request):
#    return render(request, 'fuel_form.html')

#def fuel_save(request):
#    return HttpResponse(f'you Madein! {request}')

from rest_framework import generics
from .models import fuel
from .serializers import FuelEntrySerializer
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import IsAuthenticated

class FuelEntryListCreate(generics.ListCreateAPIView):
    queryset = fuel.objects.order_by("-fuel_date")
    serializer_class = FuelEntrySerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        # هر کاربر فقط رکوردهای خودش را ببیند
        return fuel.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        # کاربر فعلی به رکورد وصل می‌شود
        serializer.save(user=self.request.user)

class FuelEntryDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FuelEntrySerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    http_method_names = ['patch', 'delete', 'options']   # فقط ویرایش و حذف

    def get_queryset(self):
        # فقط رکوردهای خود کاربر؛ شناسه‌ی رکورد دیگران ۴۰۴ می‌دهد
        return fuel.objects.filter(user=self.request.user)