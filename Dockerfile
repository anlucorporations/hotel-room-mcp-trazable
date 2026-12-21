# ---------------------------------------------------------------------------
# Imagen única del monorepo hotelMCP.
#
# El componente se selecciona con --build-arg APP=<web|worker|mcp|monitor>.
# Las variables NEXT_PUBLIC_* se inyectan en tiempo de build porque Next las
# incrusta en el bundle del cliente.
# ---------------------------------------------------------------------------
FROM node:24-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8

ENV COREPACK_HOME=/opt/corepack
RUN corepack enable \
 && corepack prepare pnpm@10.32.1 --activate \
 && apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates openssl curl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /repo

# 1) Metadatos del workspace + dependencias (capa cacheable)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/web/package.json apps/web/
COPY apps/worker/package.json apps/worker/
COPY apps/mcp/package.json apps/mcp/
COPY apps/monitor/package.json apps/monitor/
COPY packages/config/package.json packages/config/
COPY packages/contracts/package.json packages/contracts/
COPY packages/shared/package.json packages/shared/
# El lockfile se sincronizó con pnpm 10.32.1 (incremento v2), así que la imagen ya
# puede instalar en modo congelado; así un `package.json` sin lockfile rompe el build
# en lugar de resolver versiones nuevas en silencio.
RUN pnpm install --frozen-lockfile

# 2) Código fuente (lo excluido está en .dockerignore). Los ficheros
# quedan propiedad de `node` para que el runtime no root pueda servir y subir medios.
COPY --chown=node:node . .

# 3) Variables públicas de la web (inyectadas por Next en build)
ARG APP
ARG NEXT_PUBLIC_RPC_URL=""
ARG NEXT_PUBLIC_CHAIN_ID=""
ARG NEXT_PUBLIC_CONTRACT_ADDRESS=""
ARG NEXT_PUBLIC_DEPLOYMENT_BLOCK="0"
ARG NEXT_PUBLIC_FAUCET_ADDRESS=""
ARG NEXT_PUBLIC_NETWORK=""
ARG NEXT_PUBLIC_AUCTION_ADDRESS=""
ARG NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK="0"
ARG NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=""
# URL pública del sitio: la usan la metadata Open Graph/Twitter y los enlaces absolutos.
ARG NEXT_PUBLIC_SITE_URL=""
ARG NEXT_PUBLIC_BASE_PATH=""
# Identidad del artefacto (2026-11-20): etiqueta de release y fecha del build. Next las incrusta
# en el bundle del cliente, así que la navbar de todas las suites puede mostrar qué versión está
# en servicio sin depender de la consola de GCP.
ARG NEXT_PUBLIC_APP_VERSION=""
ARG NEXT_PUBLIC_BUILD_DATE=""
ENV NEXT_PUBLIC_RPC_URL=$NEXT_PUBLIC_RPC_URL \
    NEXT_PUBLIC_CHAIN_ID=$NEXT_PUBLIC_CHAIN_ID \
    NEXT_PUBLIC_CONTRACT_ADDRESS=$NEXT_PUBLIC_CONTRACT_ADDRESS \
    NEXT_PUBLIC_DEPLOYMENT_BLOCK=$NEXT_PUBLIC_DEPLOYMENT_BLOCK \
    NEXT_PUBLIC_FAUCET_ADDRESS=$NEXT_PUBLIC_FAUCET_ADDRESS \
    NEXT_PUBLIC_NETWORK=$NEXT_PUBLIC_NETWORK \
    NEXT_PUBLIC_AUCTION_ADDRESS=$NEXT_PUBLIC_AUCTION_ADDRESS \
    NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK=$NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK \
    NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=$NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH \
    NEXT_PUBLIC_APP_VERSION=$NEXT_PUBLIC_APP_VERSION \
    NEXT_PUBLIC_BUILD_DATE=$NEXT_PUBLIC_BUILD_DATE

# 4) Compilación de shared y del componente elegido
#
# Los placeholders de entorno valen SOLO para este RUN: Next recolecta datos de
# las rutas y varios módulos de servidor leen secretos obligatorios al cargarse.
# No son NEXT_PUBLIC_*, así que no se incrustan en el bundle: en runtime Cloud
# Run inyecta los valores reales desde Secret Manager. Nunca se persisten con ENV.
RUN export DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build" \
    REDIS_URL="redis://127.0.0.1:6379" \
    SESSION_SECRET="build-only" \
    JWT_SECRET="build-only" \
    TICKET_SIGNING_SECRET="build-only" \
    CHECKIN_SECRET_KEY="0000000000000000000000000000000000000000000000000000000000000000" \
    AES_SECRET_KEY="0000000000000000000000000000000000000000000000000000000000000000" \
    VAPID_PUBLIC_KEY="build-only" \
    VAPID_PRIVATE_KEY="build-only" \
    VAPID_SUBJECT="mailto:build@example.com" \
    CONTRACT_ADDRESS="0x0000000000000000000000000000000000000000" \
 && pnpm --filter @hotel/shared build \
 && pnpm --filter @hotel/${APP} build \
 && CI=true pnpm prune --prod \
 && CI=true pnpm install --offline --prod --frozen-lockfile \
 && rm -rf /root/.cache "$(pnpm store path)" \
 && if [ -d /repo/apps/web/.next ]; then chown -R node:node /repo/apps/web/.next; fi

ENV NODE_ENV=production \
    PORT=8080 \
    APP=${APP}

# El contenedor no se ejecuta como root (requisito 3.10). El usuario node existe en la
# imagen base y ya es propietario del código; solo la caché de Next necesita permiso de
# escritura en runtime (se ajusta en el paso de compilación, sin duplicar todo el árbol).
USER node
EXPOSE 8080

CMD ["sh", "-c", "pnpm --filter @hotel/${APP} start"]
