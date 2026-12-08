// Punto de entrada: arranca el servidor HTTP y lo apaga de forma ordenada.
const server = require('./server');

const PORT = Number(process.env.PORT) || 3000;

// En un contenedor node es el proceso PID 1 y no termina con SIGTERM por defecto:
// sin estos manejadores, "docker stop" espera 10 s y acaba matándolo con SIGKILL.
function arrancar(puerto = PORT, salir = process.exit) {
  const apagar = (senal) => {
    console.log(`${senal} recibida, cerrando el servidor`);
    process.removeListener('SIGTERM', apagar);
    process.removeListener('SIGINT', apagar);
    server.close(() => salir(0));
    server.closeIdleConnections();
  };
  process.on('SIGTERM', apagar);
  process.on('SIGINT', apagar);

  return new Promise((resolve) => {
    server.listen(puerto, () => {
      console.log(`Escuchando en el puerto ${server.address().port}`);
      resolve(server);
    });
  });
}

if (require.main === module) {
  arrancar();
}

module.exports = { arrancar };
