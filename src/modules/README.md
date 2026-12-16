# PACC-backend

API REST del Plan Anual de Compras y Contrataciones (PACC).
Stack: Node.js 22 + Express + TypeScript + Prisma (SQL Server).

## Estructura del proyecto

- `src/config/`: configuración global (variables de entorno, CORS, Prisma).
- `src/modules/`: verticales de negocio (`auth`, `organizacion`, `catalogos-gasto`, `pacc`, `seguridad`, etc.).
- `src/shared/`: código reutilizable (pool de SQL Server, middlewares, tipos).
- `src/app.ts`: composición de Express (middlewares y rutas).
- `src/index.ts`: punto de entrada del servidor.
- `prisma/schema.prisma`: modelos de Prisma.
- `prisma/migrations/`: migraciones SQL versionadas (fuente de verdad del esquema).
- `prisma/seed/`: datos demo para desarrollo.
- `prisma7.config.ts`: configuración de Prisma CLI (carga `DATABASE_URL`).
- `docs/`: documentación del proyecto.
- `.env.example`: plantilla de variables de entorno.
- `Dockerfile`: imagen de producción usada por CI.
- `.github/workflows/ci.yml`: CI (lint, build y build de imagen Docker).

El entorno completo de Docker se maneja localmente fuera de este repositorio.

## Requisitos previos

- Node.js 22 (ver `.nvmrc`).
- npm.
- TypeScript 5.8.3 (fijado por compatibilidad con `typescript-eslint`).
- Un SQL Server accesible con la base `PACC` creada.

## Cómo levantar el proyecto

1. Instalar dependencias:

   ```bash
   npm ci
   ```

2. Crear `.env` a partir de `.env.example` y completar las variables:

   ```env
   DB_HOST=localhost
   DB_PORT=1433
   DB_NAME=PACC
   DB_USER=sa
   DB_PASSWORD=tu_password
   DATABASE_URL="sqlserver://localhost:1433;database=PACC;user=sa;password=tu_password;encrypt=true;trustServerCertificate=true;"
   ```

3. Generar el cliente Prisma y aplicar las migraciones:

   ```bash
   npm run db:generate
   npm run db:deploy
   ```

4. Cargar los datos demo (opcional):

   ```bash
   npm run db:seed
   ```

5. Ejecutar en desarrollo:

   ```bash
   npm run dev
   ```

   Verificar en:

   ```bash
   curl http://localhost:3000/health
   curl http://localhost:3000/health/db
   curl http://localhost:3000/auth/usuarios
   ```

   Esperado: `{"status":"ok"}`, `{"status":"ok","db":"connected"}` y la lista de usuarios.

6. Compilar y ejecutar:

   ```bash
   npm run build
   npm start
   ```

## Variables de entorno

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `NODE_ENV` | Entorno de ejecución | `development` |
| `PORT` | Puerto del servidor | `3000` |
| `FRONTEND_URL` | Origen permitido por CORS | `http://localhost:5173` |
| `DB_HOST` | Host de SQL Server | `localhost` |
| `DB_PORT` | Puerto de SQL Server | `1433` |
| `DB_NAME` | Nombre de la base | `PACC` |
| `DB_USER` | Usuario de SQL Server | `sa` |
| `DB_PASSWORD` | Contraseña de SQL Server | — |
| `DB_ENCRYPT` | Cifrar conexión TLS | `false` |
| `DB_TRUST_SERVER_CERTIFICATE` | Confiar en certificado self-signed | `true` |
| `DATABASE_URL` | Cadena de conexión usada por Prisma | — |

## Base de datos y Prisma

- El esquema se versiona en `prisma/schema.prisma` y `prisma/migrations/`.
- Las migraciones se aplican con `npm run db:deploy`.
- Para crear una migración nueva:

  ```bash
  npm run db:migrate -- --name nombre_de_la_migracion
  ```

- `npm run db:seed` es un seed de demo que limpia y vuelve a cargar los datos.
- `prisma7.config.ts` es el archivo de configuración de Prisma CLI en este
  proyecto (Prisma 7.10.1 lo carga automáticamente).

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Desarrollo con recarga automática |
| `npm run build` | Genera Prisma y compila a `dist/` |
| `npm start` | Ejecuta `dist/index.js` |
| `npm run lint` | Revisa el código con ESLint |
| `npm run format` | Formatea con Prettier |
| `npm run db:generate` | Genera el cliente Prisma |
| `npm run db:migrate` | Crea/aplica migraciones en desarrollo |
| `npm run db:deploy` | Aplica migraciones pendientes |
| `npm run db:pull` | Sincroniza el schema desde la base |
| `npm run db:studio` | Abre Prisma Studio |
| `npm run db:seed` | Ejecuta el seed demo |
