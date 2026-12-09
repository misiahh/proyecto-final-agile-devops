// Punto de entrada: arranca el servidor HTTP y lo apaga de forma ordenada.
const server = require('./server');

const PORT = Number(process.env.PORT) || 3000;

// Arranca el servidor. La promesa se resuelve cuando escucha y se rechaza si no puede
// (por ejemplo, puerto ocupado): listen informa de los errores con el evento 'error'.
function arrancar(puerto = PORT, salir = process.exit) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(puerto, () => {
      server.removeListener('error', reject);
      escucharSenales(salir);
      console.log(`Escuchando en el puerto ${server.address().port}`);
      resolve(server);
    });
  });
}

// En un contenedor node es el proceso PID 1 y no termina con SIGTERM por defecto:
// sin estos manejadores, "docker stop" espera 10 s y acaba matándolo con SIGKILL.
function escucharSenales(salir) {
  const apagar = (senal) => {
    console.log(`${senal} recibida, cerrando el servidor`);
    process.removeListener('SIGTERM', apagar);
    process.removeListener('SIGINT', apagar);
    server.close(() => salir(0));
    server.closeIdleConnections();
  };
  process.on('SIGTERM', apagar);
  process.on('SIGINT', apagar);
}

if (require.main === module) {
  arrancar().catch((error) => {
    console.error(`No se pudo arrancar el servidor: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { arrancar };
