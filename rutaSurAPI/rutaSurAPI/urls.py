"""
URL configuration for rutaSurAPI project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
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
from django.views.generic import TemplateView
from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from taller.views import *

urlpatterns = [
    path("", TemplateView.as_view(template_name="taller/index.html"), name="inicio"),  

    path('admin/', admin.site.urls),

    path('api/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    path('api/clientes/', ClienteApi.as_view(), name='cliente_class'),
    path('api/clientes/<int:pk>/', ClienteDetalleApi.as_view(), name='cliente_detalle'),

    path('api/categorias/', CategoriaServicioApi.as_view(), name='categoria_class'),
    path('api/categorias/<int:pk>/', CategoriaServicioDetalleApi.as_view(), name='categoria_detalle'),

    path('api/vehiculos/', VehiculoApi.as_view(), name='vehiculo_class'),
    path('api/vehiculos/<int:pk>/', VehiculoDetalleApi.as_view(), name='vehiculo_detalle'),

    path('api/ordenes/', OrdenTrabajoApi.as_view(), name='orden_class'),
    path('api/ordenes/<int:pk>/', OrdenTrabajoDetalleApi.as_view(), name='orden_detalle'),
]