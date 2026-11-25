#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# F8 · Construye las CUATRO imágenes de la release (web, worker, mcp, monitor)
# con el registro de despliegue VIGENTE de `packages/shared/deployments/`.
#
# Por defecto **simula** (imprime los comandos y no llama a GCP).
#   bash infra/gcp/f8-build-images.sh                 # dry-run
#   bash infra/gcp/f8-build-images.sh --execute       # construye de verdad
#   GCP_IMAGE_TAG=f8 bash infra/gcp/f8-build-images.sh
#   bash infra/gcp/f8-build-images.sh --only=web,mcp --tag=v40 --execute
#
# Se ejecuta DESPUÉS del despliegue del contrato y de `pnpm sync`, para que el
# registro (dirección, bloque y faucet) ya sea el nuevo.
# ---------------------------------------------------------------------------
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=./gcp-env.sh
source "$HERE/gcp-env.sh"
REPO_ROOT="$(cd "$HERE/../.." && pwd)"

EXECUTE=0
TAG="${GCP_IMAGE_TAG:-f8}"
# Qué componentes construir. Permite reconstruir solo lo que cambió (H5: web y mcp), en lugar de
# gastar cuatro builds de Cloud Build en una release que solo toca dos aplicaciones.
ONLY="${GCP_BUILD_ONLY:-web,worker,mcp,monitor}"
for arg in "$@"; do
  case "$arg" in
    --execute) EXECUTE=1 ;;
    --dry-run) EXECUTE=0 ;;
    --tag=*) TAG="${arg#--tag=}" ;;
    --only=*) ONLY="${arg#--only=}" ;;
    -h|--help)
      sed -n '2,14p' "$0"
      exit 0
      ;;
    *) echo "Opción desconocida: $arg" >&2; exit 2 ;;
  esac
done

REGISTRY="${GCP_REGION}-docker.pkg.dev/${GCP_PROJECT_ID}/${GCP_AR_REPO}"
# Red del proyecto: Anvil global en GCP Cloud Run (chainId 31337). `GCP_ANVIL_*` se mantiene como alias heredado.
# El bundle del cliente necesita la URL PÚBLICA del servicio Anvil global (el navegador no está en la VPC);
# los servidores usan `GCP_CHAIN_RPC_URL` (misma URL, GCP Cloud Run).
CHAIN_ID="${GCP_CHAIN_ID:-${GCP_ANVIL_CHAIN_ID:-31337}}"
CHAIN_URL="${GCP_PUBLIC_RPC_URL:-${GCP_CHAIN_RPC_URL:-https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app}}"
DEP_FILE="$REPO_ROOT/packages/shared/deployments/${CHAIN_ID}.json"

if [[ ! -f "$DEP_FILE" ]]; then
  echo "ERROR: no existe el registro $DEP_FILE (¿contrato sin desplegar/sincronizar?)" >&2
  exit 1
fi

# Dirección, bloque y faucet del registro vigente.
read -r CONTRACT DEPLOY_BLOCK FAUCET <<<"$(
  node -e "const d=require('${DEP_FILE}');console.log([d.address,d.deploymentBlock,d.faucet ?? ''].join(' '))"
)"
# Subasta (C2 · RF-13): es OPCIONAL. `DeployAuction.s.sol` escribe `deployments/<chain>-auction.json`
# en la ventana de despliegue; si el fichero no existe, la web arranca sin subasta configurada y
# `/subastas` lo dice en vez de apuntar a un contrato que no existe.
AUCTION_FILE="$REPO_ROOT/packages/contracts/deployments/${CHAIN_ID}-auction.json"
AUCTION=""
AUCTION_BLOCK="0"
if [[ -f "$AUCTION_FILE" ]]; then
  read -r AUCTION AUCTION_BLOCK <<<"$(
    node -e "const a=require('${AUCTION_FILE}');console.log([a.address,a.deploymentBlock ?? 0].join(' '))"
  )"
fi

echo "==> Registro $CHAIN_ID: contrato $CONTRACT · bloque $DEPLOY_BLOCK · faucet ${FAUCET:-—}"
echo "==> Subasta: ${AUCTION:-sin desplegar (la vista lo dira)}"
if [[ -z "${WALLETCONNECT_PROJECT_ID:-}" ]]; then
  echo "==> WalletConnect: DESACTIVADO (define WALLETCONNECT_PROJECT_ID para ofrecer WalletConnect v2)"
else
  echo "==> WalletConnect: activado con el projectId del entorno"
fi
echo "==> Tag de release: $TAG"

WEB_SUBS="_NEXT_PUBLIC_SITE_URL=${GCP_WEB_URL},_NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=${WALLETCONNECT_PROJECT_ID:-},_NEXT_PUBLIC_RPC_URL=${CHAIN_URL},_NEXT_PUBLIC_CHAIN_ID=${CHAIN_ID},_NEXT_PUBLIC_CONTRACT_ADDRESS=${CONTRACT},_NEXT_PUBLIC_DEPLOYMENT_BLOCK=${DEPLOY_BLOCK},_NEXT_PUBLIC_FAUCET_ADDRESS=${FAUCET},_NEXT_PUBLIC_NETWORK=${GCP_NETWORK_LABEL:-},_NEXT_PUBLIC_AUCTION_ADDRESS=${AUCTION},_NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK=${AUCTION_BLOCK}"

# Identidad del artefacto (2026-11-20): la navbar de todas las suites muestra la versión y la fecha
# del build. La etiqueta es el TAG de la imagen (la misma que identifica el artefacto en Artifact
# Registry) y la fecha se fija AL CONSTRUIR, para que la etiqueta diga qué build está en servicio y
# no el momento en que se mira la pantalla. Formato DD/MM/AAAA.
BUILD_DATE="$(date +%d/%m/%Y)"
echo "==> Versión embebida en la web: ${TAG} · ${BUILD_DATE}"
WEB_SUBS="${WEB_SUBS},_NEXT_PUBLIC_APP_VERSION=${TAG},_NEXT_PUBLIC_BUILD_DATE=${BUILD_DATE}"

build() {
  local app="$1" extra="$2"
  local image="${REGISTRY}/${app}:${TAG}"
  local substitutions="_APP=${app},_IMAGE=${image}${extra}"
  if [[ "$EXECUTE" != "1" ]]; then
    echo "  [dry-run] gcloud builds submit --project=${GCP_PROJECT_ID} \\"
    echo "              --config=infra/docker/cloudbuild.yaml \\"
    echo "              --substitutions=${substitutions} ."
    return
  fi
  echo "==> Construyendo ${app} -> ${image}"
  gcloud builds submit --project="$GCP_PROJECT_ID" --config=infra/docker/cloudbuild.yaml \
    --substitutions="$substitutions" .
}

cd "$REPO_ROOT"
should() { [[ ",${ONLY}," == *",$1,"* ]]; }
echo "==> Componentes: ${ONLY}"

if should web; then build web ",${WEB_SUBS}"; fi
if should worker; then build worker ""; fi
if should mcp; then build mcp ""; fi
if should monitor; then build monitor ""; fi

if [[ "$EXECUTE" != "1" ]]; then
  echo
  echo "SIMULACIÓN: no se ha llamado a GCP. Añade --execute para construir las 4 imágenes."
fi
