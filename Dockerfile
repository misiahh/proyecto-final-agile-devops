# syntax=docker/dockerfile:1

# Imagen de la API de notas en varias etapas:
#   base    -> Node 24 sobre Alpine y los ficheros de dependencias
#   test    -> instala todo y ejecuta los tests (docker build --target test .)
#   deps    -> solo las dependencias de producción
#   runtime -> imagen final: sin npm, sin tests y con un usuario sin privilegios

ARG NODE_VERSION=24

# ---------- base ----------
FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./

# ---------- test ----------
FROM base AS test
RUN npm ci
COPY jest.config.js ./
COPY src ./src
COPY tests ./tests
RUN npm test

# ---------- deps ----------
FROM base AS deps
# Sin dependencias de producción npm no crea node_modules; se crea igualmente
# para que el COPY de la etapa runtime funcione hoy y cuando las haya.
RUN npm ci --omit=dev && mkdir -p node_modules

# ---------- runtime ----------
FROM node:${NODE_VERSION}-alpine AS runtime

ARG VERSION=dev
ARG REVISION=unknown
ARG CREATED=unknown
LABEL org.opencontainers.image.title="api-notas" \
      org.opencontainers.image.description="API de notas de la práctica CESA7000" \
      org.opencontainers.image.source="https://github.com/misiahh/proyecto-final-agile-devops" \
      org.opencontainers.image.licenses="ISC" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}" \
      org.opencontainers.image.created="${CREATED}"

ENV NODE_ENV=production \
    PORT=3000

# La API se ejecuta con node directamente: npm, yarn y corepack no se necesitan
# en producción y quitarlos reduce la superficie de ataque y los paquetes que
# Trivy tiene que analizar. (No reduce el tamaño: siguen en las capas de la base.)
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
           /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-*

WORKDIR /app

# Los ficheros pertenecen a root y el proceso corre como "node":
# la aplicación puede leer su código, pero no modificarlo.
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "src/index.js"]
