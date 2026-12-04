from django.db.models import Count, Sum
from rest_framework import generics
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from fuel.models import Car

from .models import Service, ServiceItem, ServiceVisit, ServiceVisitItem
from .serializers import ServiceItemSerializer, ServiceSerializer, ServiceVisitSerializer


# ---------------- تعویض روغن (بدون تغییر) ----------------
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


# ---------------- سرویس‌های دیگر ----------------
class ServiceItemList(generics.ListAPIView):
    """فهرست سرویس‌های فعال (تسمه تایم، صافی بنزین، ...). فقط خواندنی؛ مدیریت از ادمین."""
    serializer_class = ServiceItemSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    pagination_class = None
    queryset = ServiceItem.objects.filter(is_active=True)


class ServiceVisitListCreate(generics.ListCreateAPIView):
    serializer_class = ServiceVisitSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            ServiceVisit.objects.filter(car__user=self.request.user)
            .select_related('car')
            .prefetch_related('items__item')
        )


class ServiceVisitDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ServiceVisitSerializer
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'patch', 'delete', 'options']

    def get_queryset(self):
        # ثبت ماشین دیگران ۴۰۴ می‌دهد
        return (
            ServiceVisit.objects.filter(car__user=self.request.user)
            .select_related('car')
            .prefetch_related('items__item')
        )


class ServiceSummary(APIView):
    """
    خلاصه‌ی سرویس‌های هر ماشین برای صفحه‌ی ماشین‌ها: عنوان سرویس‌های انجام‌شده،
    تعداد ثبت‌ها و هزینه‌ی کل (تعویض روغن + سرویس‌های دیگر).
    چند کوئری ساده‌ی جدا (نه یک join بزرگ) تا مجموع‌ها چند برابر نشوند.
    """
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        oil = {
            r['car']: r
            for r in Service.objects.filter(car__user=user).values('car')
            .annotate(n=Count('id'), total=Sum('price'))
        }
        visits = {
            r['car']: r
            for r in ServiceVisit.objects.filter(car__user=user).values('car')
            .annotate(n=Count('id'), total=Sum('price'))
        }
        titles = {}
        done = (
            ServiceVisitItem.objects.filter(visit__car__user=user)
            .order_by('item__sort_order', 'item_id')
            .values_list('visit__car', 'item__title')
            .distinct()
        )
        for car_id, title in done:
            titles.setdefault(car_id, []).append(title)

        oil_label = dict(Service.TYPE_CHOICES)[Service.OIL_CHANGE]
        rows = []
        for car in Car.objects.filter(user=user):
            o, v = oil.get(car.id), visits.get(car.id)
            rows.append({
                'car': car.id,
                'car_name': car.name,
                'titles': ([oil_label] if o else []) + titles.get(car.id, []),
                'service_count': (o['n'] if o else 0) + (v['n'] if v else 0),
                'total_price': ((o['total'] or 0) if o else 0) + ((v['total'] or 0) if v else 0),
            })
        return Response(rows)
