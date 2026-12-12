# API de notas

[![CI/CD](https://github.com/misiahh/proyecto-final-agile-devops/actions/workflows/ci.yml/badge.svg)](https://github.com/misiahh/proyecto-final-agile-devops/actions/workflows/ci.yml)

Aplicación de ejemplo para el trabajo de CESA7000. Es un pequeño servidor HTTP en Node.js, sin dependencias, que hace cálculos sobre notas de 0 a 10.

## Requisitos

Node.js 24.

## Cómo arrancarla

```
npm start
```

El servidor escucha en http://localhost:3000. El puerto se puede cambiar con la variable de entorno `PORT`. Con `SIGTERM` o `SIGINT` (Ctrl+C) cierra el servidor de forma ordenada y termina con código 0.

## Docker

La imagen se construye con un `Dockerfile` en varias etapas sobre `node:24-alpine`:

| Etapa | Para qué sirve |
| --- | --- |
| `base` | Node 24 y los ficheros de dependencias |
| `test` | Instala todo y ejecuta `npm test` |
| `deps` | Solo las dependencias de producción |
| `runtime` | Imagen final: solo `src` y `package.json`, sin npm, yarn ni corepack, con el usuario sin privilegios `node` y un `HEALTHCHECK` |

```
docker build --target test -t api-notas:test .   # ejecuta los tests dentro de Docker
docker build -t api-notas .                      # imagen final
docker run -d --name api-notas -p 3000:3000 api-notas
docker ps                                        # debe aparecer como (healthy)
docker stop api-notas                            # se detiene al momento y con código 0
```

Se pueden añadir a la imagen la versión, el commit y la fecha de build como etiquetas OCI:

```
docker build -t api-notas \
  --build-arg VERSION=1.0.0 \
  --build-arg REVISION=$(git rev-parse --short HEAD) \
  --build-arg CREATED=$(date -u +%Y-%m-%dT%H:%M:%SZ) .
```

## Rutas

| Ruta | Ejemplo | Respuesta |
| --- | --- | --- |
| `/` | `/` | `{"mensaje":"API de notas CESA7000"}` |
| `/media` | `/media?notas=5,7,9` | `{"media":7,"aprobado":true}` |
| `/calificacion` | `/calificacion?nota=7.5` | `{"nota":7.5,"calificacion":"Notable"}` |

Las notas se escriben con punto para los decimales (6.5) y, en `/media`, separadas por comas.

Si los datos no son válidos (falta la nota, lista vacía, una nota fuera de 0 a 10, texto en lugar de números), responde con el código 400 y un mensaje de error. Una ruta que no existe devuelve 404, y cualquier método que no sea GET, 405.

## Estructura

```
src/notas.js      funciones de cálculo: media, aprobado y calificación
src/server.js     servidor HTTP que publica las funciones
src/index.js      punto de entrada: arranque y apagado ordenado del servidor
tests/            tests unitarios (notas.test.js), de integración (server.test.js)
                  y del arranque y apagado (index.test.js)
jest.config.js    configuración de Jest, cobertura e informe JUnit
Dockerfile        imagen Docker en varias etapas
Jenkinsfile       pipeline CI/CD de Jenkins
.github/workflows/ci.yml  pipeline CI/CD de GitHub Actions
sonar-project.properties  configuración del análisis de SonarQube
.dockerignore     ficheros que no entran en el contexto de build
infra/            infraestructura de CI como código (Jenkins y SonarQube)
```

La escala de calificaciones es la habitual: Suspenso (menos de 5), Aprobado (de 5 a menos de 6), Bien (de 6 a menos de 7), Notable (de 7 a menos de 9) y Sobresaliente (9 o más).

## Tests

Los tests usan [Jest](https://jestjs.io/):

```
npm install
npm test
```

- `tests/notas.test.js`: tests unitarios de las funciones de cálculo, con los límites de cada tramo de la escala y las entradas no válidas.
- `tests/server.test.js`: tests de integración que arrancan el servidor en un puerto libre y comprueban todas las rutas (respuestas 200, 400, 404 y 405).
- `tests/index.test.js`: tests del arranque y del apagado ordenado con `SIGTERM` y `SIGINT`.

`npm test` mide la cobertura y falla si baja del 80 %. Además genera estos informes, que usan los pipelines:

| Fichero | Formato | Lo usa |
| --- | --- | --- |
| `coverage/lcov.info` | LCOV | SonarQube |
| `coverage/cobertura-coverage.xml` | Cobertura | Jenkins |
| `reports/junit.xml` | JUnit | Jenkins y GitHub Actions |
| `coverage/lcov-report/index.html` | HTML | Consulta manual |

## Infraestructura de CI como código

La carpeta `infra/` levanta con un solo comando el entorno de integración continua, sin ningún paso manual:

```
cd infra
cp .env.example .env      # rellenar contraseñas, token de DockerHub y DOCKER_GID
docker compose up -d --build --wait
```

| Servicio | URL | Qué hace |
| --- | --- | --- |
| `jenkins` | http://localhost:8080 | Servidor de CI (usuario y contraseña de `.env`) |
| `sonarqube` | http://localhost:9000 | Análisis de calidad (usuario `admin`, contraseña de `.env`) |
| `sonar-db` | — | PostgreSQL de SonarQube |
| `sonar-init` | — | Configura SonarQube al arrancar y termina |

```
infra/
├── docker-compose.yml        servicios, volúmenes persistentes y healthchecks
├── .env.example              variables necesarias (el .env real no se sube)
├── jenkins/
│   ├── Dockerfile            Jenkins LTS + cliente de Docker y buildx
│   ├── plugins.txt           plugins con versión fijada
│   └── casc/jenkins.yaml     configuración de Jenkins como código (JCasC)
└── sonarqube/init.sh         configuración inicial de SonarQube
```

**Jenkins** arranca ya configurado mediante [Configuration as Code](https://plugins.jenkins.io/configuration-as-code/), sin asistente inicial:

- Usuario administrador y acceso solo para usuarios autenticados.
- Credenciales `dockerhub` y `sonarqube-token`, que se leen de variables de entorno y de `/run/secrets`; nunca están en el repositorio.
- Herramientas `node-24` (Node.js 24.23.0) y `sonar-scanner`, que se instalan automáticamente la primera vez que se usan.
- Servidor SonarQube `sonarqube`.
- Job multibranch `api-notas` creado con Job DSL: genera un pipeline por cada rama que tenga `Jenkinsfile` y revisa el repositorio cada 5 minutos, porque GitHub no puede enviar webhooks a un Jenkins local.
- Construye las imágenes con el Docker del host a través del socket montado (*Docker outside of Docker*).

**SonarQube** lo configura el servicio `sonar-init` (`sonarqube/init.sh`) en cada arranque, y se puede repetir sin efectos secundarios:

1. Cambia la contraseña inicial `admin/admin`.
2. Crea el proyecto `api-notas`.
3. Crea el webhook a Jenkins que necesita el Quality Gate y permite los webhooks solo hacia la IP fija de Jenkins (172.30.10.10): SonarQube bloquea por defecto los envíos a redes privadas como protección contra SSRF.
4. Genera un token de análisis nuevo y lo deja en un volumen compartido, de donde lo lee JCasC al arrancar Jenkins.

Para pararlo: `docker compose down` conserva los datos; `docker compose down -v` los borra.

## Pipeline de Jenkins

El `Jenkinsfile` define un pipeline declarativo que el job multibranch `api-notas` ejecuta en cada rama:

| Etapa | Qué hace | Si falla |
| --- | --- | --- |
| Checkout | Clona la rama y calcula la etiqueta de la imagen (`<versión>-<commit>`) | — |
| Instalar dependencias | `npm ci` con Node 24 (herramienta `node-24`) | Se para |
| Tests | `npm test`; publica los resultados JUnit, la cobertura y el informe HTML | Se para (también si la cobertura baja del 80 %) |
| Análisis SonarQube | `sonar-scanner` con la configuración de `sonar-project.properties` | Se para |
| Quality Gate | Espera el resultado que SonarQube envía por webhook | Se para si el Quality Gate no se supera |
| Build imagen Docker | `docker build` con las etiquetas OCI de versión, commit y fecha | Se para |
| Análisis Trivy | Informe HTML de vulnerabilidades y puerta de seguridad | Se para si hay vulnerabilidades HIGH o CRITICAL con parche |
| Push a DockerHub | Sube `<versión>-<commit>` y `latest` con la credencial `dockerhub` | Solo en `main` |

Al terminar, borra las imágenes locales y el workspace. Cada ejecución deja en Jenkins los informes de tests, cobertura y Trivy.

Imagen publicada: [`misiahh/api-notas`](https://hub.docker.com/r/misiahh/api-notas).

## Pipeline de GitHub Actions

El workflow `.github/workflows/ci.yml` hace el mismo recorrido que Jenkins en los runners de GitHub. Se ejecuta en cada pull request a `main`, en cada push a `main` y a mano (*Run workflow*).

| Job | Pasos | Si falla |
| --- | --- | --- |
| Tests | `npm ci` y `npm test` con Node 24; publica el informe de tests, la tabla de cobertura y los informes como artefacto | Se para |
| Imagen Docker | Build con Buildx y caché, Trivy (informe, resultado en la pestaña *Security* y umbral), prueba de humo del contenedor y push a DockerHub | Se para si hay vulnerabilidades HIGH o CRITICAL con parche o el contenedor no arranca; el push solo se hace en `main` |

Los dos jobs son comprobaciones obligatorias de la protección de `main`: una PR no se puede fusionar si fallan. Las credenciales de DockerHub están en los secrets `DOCKERHUB_USER` y `DOCKERHUB_TOKEN` del repositorio, y las acciones de terceros están fijadas por commit.

| | Jenkins | GitHub Actions |
| --- | --- | --- |
| Dónde corre | Local, en Docker Compose | Runners de GitHub |
| Cuándo | Revisa el repositorio cada 5 minutos, todas las ramas | Al momento, en PR y push a `main` |
| SonarQube | Sí, con Quality Gate | No: SonarQube solo existe en local |
| Trivy | Sí, informe HTML | Sí, informe en el resumen y en *Security* |
| Prueba de humo | No | Sí |
| Push a DockerHub | Solo `main` | Solo `main` |
