import sql from 'mssql';
import { env } from '../../config/env';

const config: sql.config = {
  server: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  options: {
    encrypt: env.db.encrypt,
    trustServerCertificate: env.db.trustServerCertificate,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30_000,
  },
};

let pool: sql.ConnectionPool | null = null;
let connecting: Promise<sql.ConnectionPool> | null = null;

/**
 * Devuelve el pool compartido, abriéndolo la primera vez que se solicita.
 * Si dos peticiones llegan a la vez, ambas esperan la misma conexión.
 */
export async function getPool(): Promise<sql.ConnectionPool> {
  if (pool?.connected) return pool;
  if (connecting) return connecting;

  connecting = new sql.ConnectionPool(config)
    .connect()
    .then((connectedPool) => {
      pool = connectedPool;
      connectedPool.on('error', (error) => {
        console.error('Error en el pool de SQL Server:', error);
      });
      return connectedPool;
    })
    .finally(() => {
      connecting = null;
    });

  return connecting;
}

/** Ejecuta una consulta parametrizada con el pool compartido. */
export async function query<T = unknown>(
  text: string,
  params: Record<string, unknown> = {},
): Promise<sql.IResult<T>> {
  const request = (await getPool()).request();

  for (const [name, value] of Object.entries(params)) {
    request.input(name, value);
  }

  return request.query<T>(text);
}

/** Abre la conexión y ejecuta una consulta mínima para validarla. */
export async function connectDatabase(): Promise<void> {
  await query('SELECT 1 AS ok');
  console.log(
    `Conexión a SQL Server establecida (${env.db.host}:${env.db.port}/${env.db.database})`,
  );
}

/** Comprueba que la base responde. Lanza si la conexión falla. */
export async function checkDatabase(): Promise<void> {
  await query('SELECT 1 AS ok');
}

/** Cierra el pool. Se usa al apagar el servidor. */
export async function closeDatabase(): Promise<void> {
  if (!pool) return;

  const current = pool;
  pool = null;
  await current.close();
}
