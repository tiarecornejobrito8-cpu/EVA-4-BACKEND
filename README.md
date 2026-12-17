 # eva 4 backend
super usuario 
Username: admin
Email address: admin@rutasur.cl
Password: admin2026


# RutaSur API - Evaluacion 4 (EA_DA)

API REST desarrollada con Django y Django REST Framework con autenticacion JWT y base de datos MySQL en rutasur_db para la gestion de clientes, categorias de servicio, vehiculos y ordenes de trabajo del taller mecanico RutaSur.

## Estructura del repositorio

rutaSurAPI: proyecto Django y aplicacion taller con models.py, serializers.py, views.py, urls.py, admin.py, tests.py, migrations, templates, static y manage.py.
.env.example: plantilla de variables de entorno sin credenciales reales.
.gitignore: excluye entornos virtuales (venv), archivos compilados (**pycache**, *.pyc) y el archivo .env.
requirements.txt: dependencias del proyecto (Django==6.1.4, djangorestframework==3.18.3, djangorestframework_simplejwt==5.5.1, mysqlclient==2.3.2, PyMySQL==1.2.4, python-dotenv==1.2.4, entre otras).
README.md: documentacion de instalacion, configuracion, endpoints y pruebas.
Respaldo SQL de rutasur_db: exportacion en formato .sql desde MySQL Workbench con estructura y datos precargados (1, 2, 3).

## Requisitos previos

Python 3.x con entorno virtual (venv)
MySQL Server y MySQL Workbench
Thunder Client (extension de VS Code) u otro cliente HTTP

## Instalacion y puesta en marcha

1. Activar el entorno virtual:
En Windows: venv\Scripts\activate
En Linux/macOS: source venv/bin/activate
2. Instalar las dependencias:
pip install -r requirements.txt
3. Configurar las variables de entorno:
Copia .env.example a .env y completa los valores locales.
En Windows: copy .env.example .env
En Linux/macOS: cp .env.example .env

Variables utilizadas:
SECRET_KEY
DEBUG
DB_NAME (rutasur_db)
DB_USER
DB_PASSWORD
DB_HOST (127.0.0.1)
DB_PORT (3306)

4. Preparar la base de datos rutasur_db:
Restaura el respaldo .sql exportado desde MySQL Workbench (que incluye estructura y datos precargados) o ejecuta las migraciones de Django:
python rutaSurAPI/manage.py migrate
5. Ejecutar el servidor de desarrollo:
python rutaSurAPI/manage.py runserver

## Endpoints principales

Autenticacion JWT (/api/token/ y /api/token/refresh/, segun configuracion en urls.py)
/api/clientes/
/api/categorias/
/api/vehiculos/
/api/ordenes/

## Reglas de negocio y pruebas con Thunder Client

Validaciones y reglas de negocio: formato y unicidad de RUT y correos, patentes validas, rango de anos (1960 a 2027), costo_total mayor a 0, uso de categorias activas y exigencia de diagnostico de al menos 15 caracteres al cerrar una orden en estado FINALIZADA.
Integridad referencial: relaciones configuradas con CASCADE y PROTECT segun corresponda entre entidades.
Pruebas: coleccion configurada en Thunder Client sobre [http://127.0.0.1:8000/api/](https://www.google.com/search?q=http://127.0.0.1:8000/api/)... utilizando los datos precargados (1, 2, 3) y cubriendo flujos exitosos (200, 201, 204) y casos de error o validacion (400, 404, etc.).

