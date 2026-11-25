#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Variables comunes de la infraestructura GCP de hotelMCP.
# Uso:  source infra/gcp/gcp-env.sh
# Todos los valores se pueden sobrescribir exportándolos antes del source.
# ---------------------------------------------------------------------------
export GCP_PROJECT_ID="${GCP_PROJECT_ID:-plataforma-txbarlovento}"
export GCP_PROJECT_NAME="${GCP_PROJECT_NAME:-plataforma-txbarlovento}"
export GCP_PROJECT_NUMBER="${GCP_PROJECT_NUMBER:-173076294289}"
# El proyecto no pertenece a organización ni carpeta (cuenta standalone de txbarlovento).
export GCP_ORG_ID="${GCP_ORG_ID:-}"
export GCP_FOLDER_ID="${GCP_FOLDER_ID:-}"
export GCP_BILLING_ACCOUNT="${GCP_BILLING_ACCOUNT:-01E9E1-5892F8-EC5643}"
export GCP_REGION="${GCP_REGION:-europe-west1}"

# Artifact Registry
export GCP_AR_REPO="${GCP_AR_REPO:-hotel-mcp}"
export GCP_AR_HOST="${GCP_REGION}-docker.pkg.dev"

# Cloud SQL
export GCP_SQL_INSTANCE="${GCP_SQL_INSTANCE:-hotel-mcp-pg}"
export GCP_SQL_DATABASE="${GCP_SQL_DATABASE:-hotel_nft}"
export GCP_SQL_USER="${GCP_SQL_USER:-hotel_admin}"

# Cuentas de servicio
export GCP_CI_SA="${GCP_CI_SA:-ci-deployer@${GCP_PROJECT_ID}.iam.gserviceaccount.com}"
export GCP_RUN_SA="${GCP_RUN_SA:-hotel-mcp-run@${GCP_PROJECT_ID}.iam.gserviceaccount.com}"

# Workload Identity Federation (sin claves JSON: la org las prohíbe)
export GCP_WIF_GITHUB_PROVIDER="projects/${GCP_PROJECT_NUMBER}/locations/global/workloadIdentityPools/github-pool/providers/github-provider"
export GCP_WIF_GITLAB_PROVIDER="projects/${GCP_PROJECT_NUMBER}/locations/global/workloadIdentityPools/gitlab-pool/providers/gitlab-provider"
export GCP_GITHUB_REPO="${GCP_GITHUB_REPO:-anlucorporations/hotel-room-mcp-trazable}"
export GCP_GITLAB_PROJECT_PATH="${GCP_GITLAB_PROJECT_PATH:-anlucorporations/hotel-room-mcp-trazable}"
export GCP_GITLAB_ISSUER="${GCP_GITLAB_ISSUER:-https://gitlab.codecrypto.academy}"

# Secret Manager
export GCP_SECRET_DB_PASSWORD="${GCP_SECRET_DB_PASSWORD:-hotel-db-password}"

# Ruta local (fuera del repositorio) con secretos generados
export GCP_LOCAL_SECRETS_DIR="${GCP_LOCAL_SECRETS_DIR:-$HOME/.config/hotel-mcp}"

# ---------------------------------------------------------------------------
# Red del proyecto: **Anvil global en GCP Cloud Run** (chainId 31337)
# ---------------------------------------------------------------------------
# El proyecto usa el servicio Anvil global desplegado en GCP Cloud Run
# (https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app) en lugar de un proxy sobre la VM
# `vm-blockchain`. Tanto los servidores de Cloud Run (VPC) como el navegador del cliente
# apuntan directamente a ese servicio; no hay proxy TCP en `vm-blockchain` ni Tailscale Funnel.
# Elegir la cadena es cambiar estas variables.
export GCP_CHAIN_RPC_URL="${GCP_CHAIN_RPC_URL:-https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app}"  # servidor (VPC)
export GCP_PUBLIC_RPC_URL="${GCP_PUBLIC_RPC_URL:-https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app}"  # navegador (build web)
# URL pública de la web (metadata Open Graph/Twitter). Se inyecta en el BUILD de la imagen.
export GCP_WEB_URL="${GCP_WEB_URL:-https://hotel-mcp-web-173076294289.europe-west1.run.app}"

# WalletConnect Cloud (RF-11 · ADR-29 · B-4). El **projectId es público** (viaja en el bundle del
# cliente), no es un secreto; se inyecta en el BUILD de la web y lo consume `f8-build-images.sh`.
# Valor por defecto: projectId del piloto (el que ya usa producción). Sobrescribible por entorno.
export WALLETCONNECT_PROJECT_ID="${WALLETCONNECT_PROJECT_ID:-de053d144ca84cbf4eab76fad97f200a}"

export GCP_CHAIN_ID="${GCP_CHAIN_ID:-31337}"
# Compatibilidad: los scripts/runbooks antiguos leían `GCP_ANVIL_*`; ahora apuntan al RPC interno
# salvo que se fijen explícitamente (p. ej. para un ensayo contra un Anvil local).
export GCP_ANVIL_URL="${GCP_ANVIL_URL:-$GCP_CHAIN_RPC_URL}"
export GCP_ANVIL_CHAIN_ID="${GCP_ANVIL_CHAIN_ID:-$GCP_CHAIN_ID}"

# Redis global: VM privada en la VPC dedicada (sin IP pública).
export GCP_REDIS_HOST="${GCP_REDIS_HOST:-10.10.0.10}"
# Worker pool del monitor (no expone HTTP; se actualiza por REST v2: deploy-monitor.sh)
export GCP_MONITOR_POOL="${GCP_MONITOR_POOL:-hotel-mcp-monitor}"

export GCP_REDIS_VM="${GCP_REDIS_VM:-hotel-mcp-redis}"

# Registro de despliegue de contratos (lo consume 70-deploy-apps.sh)
export GCP_DEPLOYMENT_FILE="${GCP_DEPLOYMENT_FILE:-$PWD/packages/shared/deployments/${GCP_ANVIL_CHAIN_ID}.json}"
