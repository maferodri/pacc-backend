# PACC-backend

API REST (backend) del Plan Anual de Compras y Contrataciones (PACC)
Stack: Node.js + Express + TypeScript.

## Descripción de los directorios y archivos

1. **src/config/**: Parámetros globales de la aplicación (variables de entorno y CORS).
2. **src/modules/**: Un subdirectorio por funcionalidad. Cada módulo agrupa sus propias carpetas (`controllers/`, `routes/`, `services/`, `types/`).
3. **src/shared/**: Código reutilizable por todos los módulos (middlewares, tipos, utilidades).
4. **src/app.ts**: Configuración de Express (middlewares y rutas).
5. **src/index.ts**: Punto de entrada. Levanta el servidor.
6. **docs/**: Documentación del proyecto.
7. **.env.example**: Plantilla de variables de entorno. Copiarla a `.env` y completar los valores.
8. **db/init.sql**: Script idempotente que crea la base de datos y las tablas en SQL Server.
9. **docker-compose.yml** y **Dockerfile**: Infraestructura para levantar SQL Server, inicializar la base y ejecutar el backend con Docker.
10. **.github/workflows/ci.yml**: Workflow de integración continua (lint, build y build de la imagen Docker).

## Requisitos previos

- [Node.js](https://nodejs.org/) 22 (ver `.nvmrc`). Con `nvm`: `nvm install 22 && nvm use`.
- npm (viene con Node.js).
- TypeScript 5.8.3 (se instala con `npm install`). La versión está fijada porque `typescript-eslint` todavía no soporta TypeScript 7. No actualizar sin revisar compatibilidad.
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) con Docker Compose v2 (para la opción con contenedores).

## Cómo levantar el proyecto

### Opción A: Docker Compose (recomendada para el equipo)

1. Configurar las variables de entorno:

   ```bash
   cp .env.example .env
   ```

   Editar `.env` y cambiar `SA_PASSWORD` por una contraseña local que cumpla la política de SQL Server: 8+ caracteres, mayúscula, minúscula, número y símbolo.

2. Levantar SQL Server, ejecutar `db/init.sql` y arrancar el backend:

   ```bash
   docker compose up --build -d
   ```

   La primera vez descarga la imagen de SQL Server y puede tardar varios minutos.

3. Verificar que la base se inicializó:

   ```bash
   docker compose logs --tail=100 db-init
   ```

   Debe terminar con `init.sql ejecutado correctamente` y el contenedor `db-init` debe quedar en `Exited (0)`.

4. Verificar el backend:

   ```bash
   curl http://localhost:3000/health
   curl http://localhost:3000/health/db
   ```

   Respuestas esperadas: `{"status":"ok"}` y `{"status":"ok","db":"connected"}`.

5. Conectarse a la base desde la máquina:

   - Host: `localhost`
   - Puerto: `1433`
   - Usuario: `sa`
   - Contraseña: la de `.env`
   - Base de datos: `DB_PACC_BACKEND`
   - En DBeaver/SSMS: activar `Trust Server Certificate`.

6. Detener los contenedores:

   ```bash
   docker compose down
   ```

   Para borrar también la base de datos y reiniciar desde cero:

   ```bash
   docker compose down -v
   docker compose up --build -d
   ```

> Nota: el backend abre un pool de conexión a SQL Server al arrancar y falla si no puede conectarse. En Docker Compose la base se inicializa antes de arrancar el backend, así que no requiere pasos extra.

### Atajos con el script

El script `scripts/dev.sh` agrupa los comandos de Docker para no escribirlos a mano.

Darle permisos de ejecución una vez:

```bash
chmod +x scripts/dev.sh
```

Comandos disponibles:

| Comando | Descripción |
|---|---|
| `./scripts/dev.sh up` | Levanta todo con build |
| `./scripts/dev.sh down` | Detiene los contenedores y conserva la base |
| `./scripts/dev.sh reset` | Borra la base y levanta desde cero |
| `./scripts/dev.sh restart` | Reinicia sin borrar la base |
| `./scripts/dev.sh logs` | Muestra logs en vivo de todos los servicios |
| `./scripts/dev.sh logs backend` | Muestra logs de un servicio concreto |
| `./scripts/dev.sh status` | Muestra el estado de los contenedores |
| `./scripts/dev.sh init` | Re-ejecuta `db/init.sql` para probar idempotencia |
| `./scripts/dev.sh tables` | Lista las tablas de la base |
| `./scripts/dev.sh count` | Cuenta las tablas |
| `./scripts/dev.sh sql` | Abre `sqlcmd` interactivo |
| `./scripts/dev.sh health` | Consulta `/health` del backend |

El script lee `SA_PASSWORD` y `DB_NAME` desde `.env`; no contiene credenciales.

### Opción B: local con Node.js

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/maferodri/pacc-backend.git
   cd pacc-backend
   ```

2. Instalar dependencias:

   ```bash
   npm install
   ```

3. Configurar las variables de entorno:

   ```bash
   cp .env.example .env
   ```

4. Ejecutar en desarrollo (con recarga automática):

   ```bash
   npm run dev
   ```

   Requiere un SQL Server accesible con las variables `DB_*` de `.env`. Si solo
   quieres la base, puedes levantarla con `docker compose up -d db db-init`.

   Verificar en `http://localhost:3000/health`. Debe responder `{"status":"ok"}`.
   Para comprobar la base: `http://localhost:3000/health/db` debe responder
   `{"status":"ok","db":"connected"}`.

5. Compilar y ejecutar:

   ```bash
   npm run build
   npm run start
   ```

## Variables de entorno

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `PORT` | Puerto del servidor | `3000` |
| `NODE_ENV` | Entorno de ejecución | `development` |
| `FRONTEND_URL` | Origen permitido por CORS (URL del frontend) | `http://localhost:5173` |
| `SA_PASSWORD` | Contraseña del usuario `sa` para Docker Compose | `CambiaEstaClave_2025!` (placeholder) |
| `DB_NAME` | Nombre de la base creada por `db/init.sql` | `DB_PACC_BACKEND` |
| `DB_HOST` | Host de SQL Server | `localhost` |
| `DB_PORT` | Puerto de SQL Server | `1433` |
| `DB_USER` | Usuario de SQL Server | `sa` |
| `DB_PASSWORD` | Contraseña de la base (si falta, usa `SA_PASSWORD`) | valor de `SA_PASSWORD` |
| `DB_ENCRYPT` | Cifrar la conexión con TLS | `false` |
| `DB_TRUST_SERVER_CERTIFICATE` | Confiar en el certificado self-signed (desarrollo) | `true` |

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Desarrollo con recarga automática |
| `npm run build` | Compila a `dist/` |
| `npm run start` | Corre `dist/index.js` (requiere `npm run build` antes) |
| `npm run lint` | Revisa el código con ESLint |
| `npm run format` | Formatea el código con Prettier |
