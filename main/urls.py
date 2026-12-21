"""
URL configuration for main project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from homepage.views import index_python
from homepage.views import index_fuel
from fuel import auth_views
from fuel import views as fuel_views
from fuel import profile_views
from fuel.spa_views import fuel_app, service_worker

urlpatterns = [
    path('', index_python, name='index_python'),
    path('index_fuel', index_fuel, name='index_fuel'),
    path('admin/', admin.site.urls),
    path('api/auth/me/', auth_views.me),
    path('api/auth/username-available/', auth_views.username_available),
    path('api/auth/register/', auth_views.register),
    path('api/auth/login/', auth_views.login_view),
    path('api/auth/logout/', auth_views.logout_view),
    path('api/fuel/', include('fuel.urls')),
    path('api/services/', include('service.urls')),
    path('api/cars/', fuel_views.CarListCreate.as_view()),
    path('api/cars/<int:pk>/', fuel_views.CarDetail.as_view()),
    path('api/cards/', fuel_views.CardListCreate.as_view()),
    path('api/cards/<int:pk>/', fuel_views.CardDetail.as_view()),
    path('api/auth/profile/', profile_views.profile),
    path('api/auth/password/', profile_views.change_password),
    path('fuel/sw.js', service_worker),

]
