Registro de Desarrollo con IA - RutaSur Fleet & Service API

Proposito del registro
Este documento resume como se utilizo inteligencia artificial como apoyo durante el desarrollo de RutaSur API (Evaluacion 4 de Programacion Back End), manteniendo la revision tecnica, pruebas y control de calidad bajo responsabilidad del desarrollador.

Areas de apoyo con IA
Diseno y estructura del proyecto: organizacion del proyecto rutaSurAPI y la aplicacion taller (models.py, serializers.py, views.py, urls.py) con relaciones ForeignKey, CASCADE y PROTECT, y conexion a MySQL en la base de datos rutasur_db.
Validaciones y reglas de negocio: apoyo en validaciones a nivel de campo y objeto en Django REST Framework (formato y normalizacion de RUT y patente, rango de anio entre 1960 y 2027, costo_total mayor a 0, bloqueo de categorias inactivas y exigencia de diagnostico de al menos 15 caracteres al cerrar una orden en estado FINALIZADA).
Autenticacion y respuestas JSON: configuracion de autenticacion JWT, manejo de codigos HTTP semanticos (200, 201, 400, 404) y salida JSON legible con datos relacionales.
Documentacion y pruebas: apoyo para estructurar documentacion tecnica y casos de prueba para validar endpoints y reglas de negocio.

Verificacion y ajustes realizados
Se reviso y probo cada endpoint en ejecucion local con el servidor de Django conectado a MySQL.
Se verificaron casos exitosos y casos de error (400 y 404) para confirmar que las reglas de negocio funcionaran como se esperaba.
Se comprobaron las migraciones y el respaldo de la base de datos.

Seguridad y buenas practicas aplicadas
No se publicaron claves secretas (SECRET_KEY), contrasenas de base de datos ni archivos .env en el repositorio; se utilizo .env.example como plantilla.
Todo el codigo generado o sugerido con IA fue leido, adaptado y validado manualmente antes de integrarlo al proyecto.