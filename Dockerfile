# syntax=docker/dockerfile:1

# Imagen base común: Node 22 (misma versión mayor que CI) y pnpm fijado.
# Revisar estas versiones periódicamente; la imagen no es segura por sí sola.
FROM node:22.16.0-slim AS base
RUN npm install --global pnpm@12.3.4
WORKDIR /app

# --- Etapa de compilación: dependencias completas (incluye dev) + nest build ---
FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN pnpm build

# --- Dependencias de producción solamente (sin dev) ---
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod

# --- Etapa final: solo lo necesario para arrancar la API ---
FROM node:22.16.0-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

# package.json es necesario en ejecución ("type": "module").
COPY --chown=node:node package.json ./
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist

# Sin privilegios de root dentro del contenedor.
USER node

EXPOSE 3000

# Ruta pública de salud: GET / responde 200 si la API está en línea.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/main"]
