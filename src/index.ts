import app from './app';
import { env } from './config/env';
import { closeDatabase, connectDatabase } from './shared/db';

async function main(): Promise<void> {
  await connectDatabase();

  const server = app.listen(env.port, () => {
    console.log(`Servidor corriendo en el puerto ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} recibido, cerrando servidor...`);
    server.close(() => {
      closeDatabase()
        .catch((error) => console.error('Error al cerrar la conexión a SQL Server:', error))
        .finally(() => process.exit(0));
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error) => {
  console.error(
    `No se pudo iniciar el servidor. Verifica que SQL Server esté disponible en ${env.db.host}:${env.db.port} y las variables DB_* de .env.`,
  );
  console.error(error);
  process.exit(1);
});
