from django.contrib import admin
from .models import Cliente, CategoriaServicio, Vehiculo, OrdenTrabajo

# Register your models here.
admin.site.register(Cliente)
admin.site.register(CategoriaServicio)
admin.site.register(Vehiculo)
admin.site.register(OrdenTrabajo)