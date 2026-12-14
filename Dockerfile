# =========================================================
# Imagen del backend PACC (Node.js 22 + TypeScript)
# Build multi-etapa: compila en una etapa y deja solo lo necesario.
# =========================================================

# ---------- Etapa 1: build ----------
FROM node:22-alpine AS builder

# Directorio de trabajo dentro de la imagen.
WORKDIR /app

# Copiamos primero los manifiestos para aprovechar la caché:
# si no cambian las dependencias, no se reinstalan en cada build.
COPY package.json package-lock.json ./

# npm ci instala exactamente lo del package-lock.json.
# Incluye devDependencies porque TypeScript se necesita para compilar.
RUN npm ci

# Copiamos la configuración de TypeScript, el schema de Prisma y el código fuente.
COPY tsconfig.json ./
COPY prisma7.config.ts ./
COPY prisma ./prisma
COPY src ./src

# Compila src/*.ts a dist/*.js (outDir=dist, rootDir=src).
# El script build ejecuta `prisma generate` antes de tsc.
RUN npm run build

# ---------- Etapa 2: runtime ----------
FROM node:22-alpine AS runner

WORKDIR /app

# Entorno de producción y sin dependencias de desarrollo.
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Solo copiamos el resultado compilado de la etapa anterior.
COPY --from=builder /app/dist ./dist

# Ejecutamos como usuario no root (la imagen node ya lo trae).
USER node

# Puerto que usa Express.
EXPOSE 3000

# Arranca el archivo compilado (equivale a npm start).
CMD ["node", "dist/index.js"]
