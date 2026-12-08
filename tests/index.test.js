// Tests del arranque y del apagado ordenado del proceso (src/index.js)
const { arrancar } = require('../src/index');

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test.each(['SIGTERM', 'SIGINT'])('arranca, responde y con %s cierra el servidor y sale con 0', async (senal) => {
  const salir = jest.fn();
  const server = await arrancar(0, salir);
  const { port } = server.address();

  expect(console.log).toHaveBeenCalledWith(`Escuchando en el puerto ${port}`);
  const respuesta = await fetch(`http://127.0.0.1:${port}/`);
  expect(respuesta.status).toBe(200);

  // process.emit ejecuta los manejadores sin enviar una señal real al proceso de Jest
  process.emit(senal, senal);
  await new Promise((resolve) => server.once('close', resolve));

  expect(console.log).toHaveBeenCalledWith(`${senal} recibida, cerrando el servidor`);
  expect(salir).toHaveBeenCalledWith(0);
  expect(server.listening).toBe(false);
  expect(process.listenerCount('SIGTERM')).toBe(0);
});
