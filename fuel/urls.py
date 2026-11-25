from django.urls import path
from .views import *

urlpatterns = [
    path("", FuelEntryListCreate.as_view()),
    path('<int:pk>/', FuelEntryDetail.as_view()),
    ]
