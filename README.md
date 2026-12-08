# API de notas

Aplicación de ejemplo para el trabajo de CESA7000. Es un pequeño servidor HTTP en Node.js, sin dependencias, que hace cálculos sobre notas de 0 a 10.

## Requisitos

Node.js 24.

## Cómo arrancarla

```
npm start
```

El servidor escucha en http://localhost:3000. El puerto se puede cambiar con la variable de entorno `PORT`.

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
tests/            tests unitarios (notas.test.js) y de integración (server.test.js)
jest.config.js    configuración de Jest, cobertura e informe JUnit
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

`npm test` mide la cobertura y falla si baja del 80 %. Además genera estos informes, que usan los pipelines:

| Fichero | Formato | Lo usa |
| --- | --- | --- |
| `coverage/lcov.info` | LCOV | SonarQube |
| `coverage/cobertura-coverage.xml` | Cobertura | Jenkins |
| `reports/junit.xml` | JUnit | Jenkins y GitHub Actions |
| `coverage/lcov-report/index.html` | HTML | Consulta manual |
