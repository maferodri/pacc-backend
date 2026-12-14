import 'dotenv/config';

function toBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT) || 3000,
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT) || 1433,
    user: process.env.DB_USER ?? 'sa',
    // En local se reutiliza SA_PASSWORD para no duplicar el secreto en .env.
    password: process.env.DB_PASSWORD ?? process.env.SA_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'DB_PACC_BACKEND',
    encrypt: toBoolean(process.env.DB_ENCRYPT, false),
    trustServerCertificate: toBoolean(process.env.DB_TRUST_SERVER_CERTIFICATE, true),
  },
};
