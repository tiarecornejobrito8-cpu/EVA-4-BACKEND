import re
from rest_framework import serializers
from taller.models import Cliente, CategoriaServicio, Vehiculo, OrdenTrabajo


class ClienteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cliente
        fields = '__all__'

    def validate_rut(self, value):
        rut = value.strip()
        if ' ' in rut:
            raise serializers.ValidationError('El RUT no debe contener espacios.')
        if '-' not in rut:
            raise serializers.ValidationError(
                'El RUT debe incluir guion y dígito verificador (ej: 12345678-9).'
            )

        rut_normalizado = rut.replace('.', '').upper()
        if not re.fullmatch(r'\d{7,8}-[\dK]', rut_normalizado):
            raise serializers.ValidationError(
                'Formato de RUT inválido. Use el formato 12345678-9 o 12345678-K.'
            )
        return rut_normalizado


class CategoriaServicioSerializer(serializers.ModelSerializer):
    class Meta:
        model = CategoriaServicio
        fields = '__all__'


class VehiculoSerializer(serializers.ModelSerializer):
    propietario_nombre = serializers.CharField(source='propietario.nombre', read_only=True)

    class Meta:
        model = Vehiculo
        fields = '__all__'

    def validate_patente(self, value):
        patente_limpia = value.strip().upper()
        alfanumericos = [c for c in patente_limpia if c.isalnum()]
        if len(alfanumericos) < 5:
            raise serializers.ValidationError(
                'La patente debe contener al menos 6 caracteres alfanuméricos.'
            )
        return patente_limpia

    def validate_anio(self, value):
        if value < 1960 or value > 2027:
            raise serializers.ValidationError(
                'El año del vehículo debe estar entre 1960 y 2027.'
            )
        return value


class OrdenTrabajoSerializer(serializers.ModelSerializer):
    vehiculo_patente = serializers.CharField(source='vehiculo.patente', read_only=True)
    categoria_nombre = serializers.CharField(source='categoria.nombre', read_only=True)

    class Meta:
        model = OrdenTrabajo
        fields = '__all__'

    def validate_costo_total(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                'El costo total debe ser estrictamente mayor a 0.'
            )
        return value

    def validate(self, attrs):
        categoria = attrs.get('categoria', getattr(self.instance, 'categoria', None))
        if categoria is not None and not categoria.activa:
            raise serializers.ValidationError(
                {'categoria': 'No se permite crear ni actualizar una orden con una categoría inactiva.'}
            )

        estado = attrs.get('estado', getattr(self.instance, 'estado', None))
        diagnostico = attrs.get('diagnostico', getattr(self.instance, 'diagnostico', ''))
        if estado == 'FINALIZADA' and len(diagnostico.strip()) < 15:
            raise serializers.ValidationError(
                {'diagnostico': 'No se puede finalizar la orden si el diagnóstico tiene menos de 15 caracteres.'}
            )

        return attrs