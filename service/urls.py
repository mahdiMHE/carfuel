from django.urls import path

from .views import (
    ServiceDetail, ServiceItemList, ServiceListCreate, ServiceSummary,
    ServiceVisitDetail, ServiceVisitListCreate,
)

# main/urls.py:  path('api/services/', include('service.urls'))
urlpatterns = [
    # تعویض روغن
    path('', ServiceListCreate.as_view()),
    path('<int:pk>/', ServiceDetail.as_view()),
    # سرویس‌های دیگر
    path('items/', ServiceItemList.as_view()),
    path('visits/', ServiceVisitListCreate.as_view()),
    path('visits/<int:pk>/', ServiceVisitDetail.as_view()),
    # خلاصه‌ی هر ماشین (صفحه‌ی ماشین‌ها)
    path('summary/', ServiceSummary.as_view()),
]
