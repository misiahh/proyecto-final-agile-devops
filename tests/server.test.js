// Tests de integración: arrancan el servidor HTTP real en un puerto libre
// y le hacen peticiones con fetch, como lo haría un cliente de la API.
const server = require('../src/server');

let baseUrl;

beforeAll((done) => {
  server.listen(0, () => {
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    done();
  });
});

afterAll((done) => {
  server.close(done);
});

async function pedir(ruta, opciones) {
  const respuesta = await fetch(baseUrl + ruta, opciones);
  return {
    estado: respuesta.status,
    tipo: respuesta.headers.get('content-type'),
    cuerpo: await respuesta.json(),
  };
}

describe('GET /', () => {
  test('responde con el mensaje de bienvenida en JSON', async () => {
    const { estado, tipo, cuerpo } = await pedir('/');
    expect(estado).toBe(200);
    expect(tipo).toBe('application/json');
    expect(cuerpo).toEqual({ mensaje: 'API de notas CESA7000' });
  });
});

describe('GET /media', () => {
  test.each([
    ['5,7,9', { media: 7, aprobado: true }],
    ['3,4', { media: 3.5, aprobado: false }],
    ['6.5,7.25', { media: 6.88, aprobado: true }],
    ['0,10', { media: 5, aprobado: true }],
    [' 8 , 9 ', { media: 8.5, aprobado: true }],
  ])('notas=%p devuelve %p', async (notas, esperado) => {
    const { estado, cuerpo } = await pedir(`/media?notas=${encodeURIComponent(notas)}`);
    expect(estado).toBe(200);
    expect(cuerpo).toEqual(esperado);
  });

  // En /media la coma separa notas: "6,5" son dos notas (6 y 5), no un 6,5.
  test('la coma separa notas, no es un separador decimal', async () => {
    const { estado, cuerpo } = await pedir('/media?notas=6,5');
    expect(estado).toBe(200);
    expect(cuerpo).toEqual({ media: 5.5, aprobado: true });
  });

  test.each([
    ['', 'Hace falta al menos una nota'],
    ['?notas=', 'Hace falta al menos una nota'],
    ['?notas=5,abc', 'La nota debe ser un número entre 0 y 10'],
    ['?notas=5,11', 'La nota debe ser un número entre 0 y 10'],
    ['?notas=5,-1', 'La nota debe ser un número entre 0 y 10'],
    ['?notas=5,,7', 'La nota debe ser un número entre 0 y 10'],
  ])('/media%s responde 400', async (consulta, mensaje) => {
    const { estado, cuerpo } = await pedir(`/media${consulta}`);
    expect(estado).toBe(400);
    expect(cuerpo).toEqual({ error: mensaje });
  });
});

describe('GET /calificacion', () => {
  test.each([
    ['7.5', 7.5, 'Notable'],
    ['0', 0, 'Suspenso'],
    ['5', 5, 'Aprobado'],
    ['10', 10, 'Sobresaliente'],
    [' 6 ', 6, 'Bien'],
  ])('nota=%p es %p (%s)', async (texto, nota, calificacion) => {
    const { estado, cuerpo } = await pedir(`/calificacion?nota=${encodeURIComponent(texto)}`);
    expect(estado).toBe(200);
    expect(cuerpo).toEqual({ nota, calificacion });
  });

  test.each(['', '?nota=', '?nota=abc', '?nota=10.5', '?nota=-3', '?nota=6,5', '?nota=1e1'])(
    '/calificacion%s responde 400',
    async (consulta) => {
      const { estado, cuerpo } = await pedir(`/calificacion${consulta}`);
      expect(estado).toBe(400);
      expect(cuerpo).toEqual({ error: 'La nota debe ser un número entre 0 y 10' });
    },
  );
});

describe('rutas y métodos no admitidos', () => {
  test('una ruta que no existe responde 404', async () => {
    const { estado, cuerpo } = await pedir('/no-existe');
    expect(estado).toBe(404);
    expect(cuerpo).toEqual({ error: 'Ruta no encontrada' });
  });

  test.each(['POST', 'PUT', 'DELETE', 'PATCH'])('%s responde 405', async (metodo) => {
    const { estado, cuerpo } = await pedir('/media?notas=5', { method: metodo });
    expect(estado).toBe(405);
    expect(cuerpo).toEqual({ error: 'Método no permitido' });
  });
});
