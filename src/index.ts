import app from './app';
import { env } from './config/env';
import { connectDatabase, closeDatabase } from './shared/db';
import { prisma } from './config/prisma';

async function main(): Promise<void> {
  // Conecta el pool de mssql (usado por /health/db) y el cliente de Prisma
  // (usado por los módulos y el seed).
  await connectDatabase();
  await prisma.$connect();

  const server = app.listen(env.port, () => {
    console.log(`Servidor corriendo en el puerto ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} recibido, cerrando servidor...`);
    server.close(() => {
      Promise.allSettled([closeDatabase(), prisma.$disconnect()])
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
