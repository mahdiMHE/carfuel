from django.urls import path

from .views import ServiceDetail, ServiceListCreate

urlpatterns = [
    path('', ServiceListCreate.as_view()),
    path('<int:pk>/', ServiceDetail.as_view()),
]