from django.db.models import ProtectedError
from django.http import Http404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from taller.models import Cliente, CategoriaServicio, Vehiculo, OrdenTrabajo
from taller.serializers import (ClienteSerializer,CategoriaServicioSerializer,VehiculoSerializer,OrdenTrabajoSerializer)


# --- CLIENTE ---

class ClienteApi(APIView):

    def get(self, request):
        clientes = Cliente.objects.all()
        serializer = ClienteSerializer(clientes, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ClienteSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ClienteDetalleApi(APIView):

    def get_object(self, pk):
        try:
            return Cliente.objects.get(pk=pk)
        except Cliente.DoesNotExist:
            raise Http404

    def get(self, request, pk):
        cliente = self.get_object(pk)
        serializer = ClienteSerializer(cliente)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        cliente = self.get_object(pk)
        serializer = ClienteSerializer(cliente, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        cliente = self.get_object(pk)
        serializer = ClienteSerializer(cliente, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        cliente = self.get_object(pk)
        try:
            cliente.delete()
        except ProtectedError:
            return Response(
                {'error': 'No se puede eliminar este cliente porque tiene vehículos con órdenes asociadas.'},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


# --- CATEGORIA DE SERVICIO ---

class CategoriaServicioApi(APIView):

    def get(self, request):
        categorias = CategoriaServicio.objects.all()
        activa = request.query_params.get('activa')
        if activa is not None:
            valor = activa.strip().lower()
            if valor in ('true', '1'):
                categorias = categorias.filter(activa=True)
            elif valor in ('false', '0'):
                categorias = categorias.filter(activa=False)
            else:
                return Response(
                    {'activa': 'Use true o false para filtrar por estado activo.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        serializer = CategoriaServicioSerializer(categorias, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = CategoriaServicioSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CategoriaServicioDetalleApi(APIView):

    def get_object(self, pk):
        try:
            return CategoriaServicio.objects.get(pk=pk)
        except CategoriaServicio.DoesNotExist:
            raise Http404

    def get(self, request, pk):
        categoria = self.get_object(pk)
        serializer = CategoriaServicioSerializer(categoria)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        categoria = self.get_object(pk)
        serializer = CategoriaServicioSerializer(categoria, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        categoria = self.get_object(pk)
        serializer = CategoriaServicioSerializer(categoria, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        categoria = self.get_object(pk)
        try:
            categoria.delete()
        except ProtectedError:
            return Response(
                {'error': 'No se puede eliminar esta categoría porque tiene órdenes asociadas.'},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


# --- VEHICULO ---

class VehiculoApi(APIView):

    def get(self, request):
        vehiculos = Vehiculo.objects.select_related('propietario').all()
        serializer = VehiculoSerializer(vehiculos, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = VehiculoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VehiculoDetalleApi(APIView):

    def get_object(self, pk):
        try:
            return Vehiculo.objects.select_related('propietario').get(pk=pk)
        except Vehiculo.DoesNotExist:
            raise Http404

    def get(self, request, pk):
        vehiculo = self.get_object(pk)
        serializer = VehiculoSerializer(vehiculo)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        vehiculo = self.get_object(pk)
        serializer = VehiculoSerializer(vehiculo, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        vehiculo = self.get_object(pk)
        serializer = VehiculoSerializer(vehiculo, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        vehiculo = self.get_object(pk)
        try:
            vehiculo.delete()
        except ProtectedError:
            return Response(
                {'error': 'No se puede eliminar este vehículo porque tiene órdenes asociadas.'},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


# --- ORDEN DE TRABAJO ---

class OrdenTrabajoApi(APIView):

    def get(self, request):
        ordenes = OrdenTrabajo.objects.select_related('vehiculo', 'categoria').all()
        serializer = OrdenTrabajoSerializer(ordenes, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = OrdenTrabajoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class OrdenTrabajoDetalleApi(APIView):

    def get_object(self, pk):
        try:
            return OrdenTrabajo.objects.select_related('vehiculo', 'categoria').get(pk=pk)
        except OrdenTrabajo.DoesNotExist:
            raise Http404

    def get(self, request, pk):
        orden = self.get_object(pk)
        serializer = OrdenTrabajoSerializer(orden)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        orden = self.get_object(pk)
        serializer = OrdenTrabajoSerializer(orden, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        orden = self.get_object(pk)
        serializer = OrdenTrabajoSerializer(orden, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        orden = self.get_object(pk)
        orden.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)