#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# 70 — Despliegue de las aplicaciones en Cloud Run
#
# Servicios: worker, mcp, web (en este orden, porque la web necesita las URLs
# del worker y del MCP). El monitor se trata aparte (no expone HTTP).
#
# Servicios globales consumidos:
#   - Red:      **Anvil global en GCP Cloud Run**, chainId 31337; RPC
#               https://vm-blockchain.tailb951ba.ts.net (servidor y navegador,
#               sin proxy en vm-blockchain).
#   - Postgres: Cloud SQL hotel-mcp-pg (IP privada)
#   - Redis:    VM hotel-mcp-redis (10.10.0.10)
# ---------------------------------------------------------------------------
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=./gcp-env.sh
source "$HERE/gcp-env.sh"
REPO_ROOT="$(cd "$HERE/../.." && pwd)"

# Qué servicios desplegar (H5: solo web y mcp cambian) y si se hace como canario.
ONLY="${GCP_DEPLOY_ONLY:-worker,mcp,web}"
CANARY="${GCP_CANARY:-0}"
for arg in "$@"; do
  case "$arg" in
    --only=*) ONLY="${arg#--only=}" ;;
    --canary) CANARY=1 ;;
    --no-canary) CANARY=0 ;;
    *) echo "Opción desconocida: $arg" >&2; exit 2 ;;
  esac
done
# Canario: la revisión nueva se publica con etiqueta y SIN tráfico, para poder verificarla por su
# URL propia antes de darle el 100 %. El tráfico se mueve después (o se revierte al instante).
CANARY_FLAGS=""
if [[ "$CANARY" == "1" ]]; then CANARY_FLAGS="--no-traffic --tag=canary"; fi

should() { [[ ",${ONLY}," == *",$1,"* ]]; }

# Red del proyecto: Anvil global en GCP Cloud Run (chainId 31337). `GCP_ANVIL_*` se mantiene como alias heredado.
CHAIN_URL="${GCP_CHAIN_RPC_URL:-${GCP_ANVIL_URL:-https://vm-blockchain.tailb951ba.ts.net}}"
CHAIN_ID="${GCP_CHAIN_ID:-${GCP_ANVIL_CHAIN_ID:-31337}}"
IMAGE_TAG="${GCP_IMAGE_TAG:-v1}"
REGISTRY="${GCP_REGION}-docker.pkg.dev/${GCP_PROJECT_ID}/hotel-mcp"
NETWORK="hotel-mcp-vpc"
SUBNET="hotel-mcp-euw1"

DEP_FILE="$REPO_ROOT/packages/shared/deployments/${CHAIN_ID}.json"
CONTRACT="$(node -e "console.log(require('${DEP_FILE}').address)")"
FAUCET="$(node -e "console.log(require('${DEP_FILE}').faucet ?? '')")"
DEPLOY_BLOCK="$(node -e "console.log(require('${DEP_FILE}').deploymentBlock)")"
echo "==> Contrato $CONTRACT en bloque $DEPLOY_BLOCK (chainId $CHAIN_ID)"

# Secreto compartido web -> MCP (el cliente lo envía como Bearer).
if ! gcloud secrets describe hotel-mcp-shared-secret --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
  openssl rand -base64 32 | tr -d '\n' | gcloud secrets create hotel-mcp-shared-secret \
    --project="$GCP_PROJECT_ID" --replication-policy=automatic \
    --labels=app=hotel-mcp --data-file=-
  echo "==> hotel-mcp-shared-secret creado"
fi

COMMON_ENV="RPC_URL=${CHAIN_URL},CHAIN_ID=${CHAIN_ID},CONTRACT_ADDRESS=${CONTRACT},DEPLOYMENT_BLOCK=${DEPLOY_BLOCK}"
COMMON_SECRETS="DATABASE_URL=hotel-database-url:latest,REDIS_URL=hotel-redis-url:latest"
# Claves de cifrado del worker (hallazgo v9-txblv · igual que en el entorno hotel-mcp):
# el listener cifra el secreto de check-in al consolidar cada `Sale` (auth/crypto.ts) y falla en
# cerrado sin ellas: cada `NFTSold` abortaba ANTES de escribir y el índice quedaba `CONFIRMING`
# con `sale_events` vacío. Sin esto, CADA redespliegue del worker perdía la consolidación de ventas.
if gcloud secrets describe hotel-checkin-secret-key --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
  COMMON_SECRETS="${COMMON_SECRETS},CHECKIN_SECRET_KEY=hotel-checkin-secret-key:latest"
  echo "==> CHECKIN_SECRET_KEY cableado al worker"
else
  echo "AVISO: falta el secreto hotel-checkin-secret-key; el listener NO podrá consolidar ventas"
fi
if gcloud secrets describe hotel-aes-secret-key --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
  COMMON_SECRETS="${COMMON_SECRETS},AES_SECRET_KEY=hotel-aes-secret-key:latest"
  echo "==> AES_SECRET_KEY cableado al worker"
else
  echo "AVISO: falta el secreto hotel-aes-secret-key"
fi
# ── Minter relayer (worker): publicación con minteo on-chain (room_mint_jobs) ──────────────────
# Sin él el worker arranca pero deja de procesar los jobs de minteo (aviso en log, main.ts:395).
if gcloud secrets describe hotel-minter-relayer-private-key --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
  MINTER_RELAYER_SECRET="MINTER_RELAYER_PRIVATE_KEY=hotel-minter-relayer-private-key:latest"
  echo "==> Minter relayer ACTIVO (hotel-minter-relayer-private-key)"
else
  MINTER_RELAYER_SECRET=""
  echo "AVISO: falta hotel-minter-relayer-private-key; room_mint_jobs no se procesarán."
fi
# ── Correo saliente (avisos de venta, CU-10) ────────────────────────────────────────────────────
# Dos modos, elegidos con GCP_SMTP_MODE:
#   · `sandbox` (por defecto) — Mailtrap **sandbox**: captura los correos (no los entrega) y los deja
#     visibles en el inbox; acepta cualquier destinatario y el 100 % de los correos del worker.
#     Credenciales del inbox en Secret Manager: `hotel-smtp-sandbox-password`.
#   · `live` — Mailtrap **Sending**: `live.smtp.mailtrap.io`, usuario `api`, token en
#     `hotel-smtp-password`. OJO: el dominio `demomailtrap.co` (demo) SOLO entrega al correo dueño de
#     la cuenta; para entrega real hay que verificar el dominio del hotel (p. ej. anlucorporations.org)
#     en Mailtrap y ajustar SMTP_FROM/ADMIN_EMAIL.
#   `send.api.mailtrap.io` (host antiguo) resuelve solo a IPv6 y no es alcanzable: no usar.
# Variables: GCP_SMTP_MODE, GCP_SMTP_PORT, GCP_SMTP_USER, GCP_SMTP_FROM, GCP_ADMIN_EMAIL.
# El ritmo de envío lo limita el worker (EMAIL_MIN_INTERVAL_MS, 11 s por defecto) porque el plan
# gratuito de Mailtrap rechaza ráfagas con «Too many emails per second».
SMTP_MODE="${GCP_SMTP_MODE:-sandbox}"
SMTP_PORT_VALUE="${GCP_SMTP_PORT:-587}"
SMTP_FROM_VALUE="${GCP_SMTP_FROM:-Hotel Marina del Sol <reservas@hotelmarinadelsol.es>}"
SMTP_SECRETS=""
if [[ "$SMTP_MODE" == "live" ]]; then
  SMTP_HOST_VALUE="${GCP_SMTP_HOST:-live.smtp.mailtrap.io}"
  SMTP_USER_VALUE="${GCP_SMTP_USER:-api}"
  if gcloud secrets describe hotel-smtp-password --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
    SMTP_SECRETS="SMTP_PASS=hotel-smtp-password:latest"
    echo "==> Correo saliente ACTIVADO en modo LIVE (${SMTP_HOST_VALUE}:${SMTP_PORT_VALUE})"
  else
    echo "AVISO: modo live sin secreto hotel-smtp-password; los avisos de venta fallarán"
  fi
else
  SMTP_HOST_VALUE="${GCP_SMTP_HOST:-sandbox.smtp.mailtrap.io}"
  SMTP_USER_VALUE="${GCP_SMTP_USER:-${GCP_MAILTRAP_SANDBOX_USER:-}}"
  if gcloud secrets describe hotel-smtp-sandbox-password --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
    SMTP_SECRETS="SMTP_PASS=hotel-smtp-sandbox-password:latest"
    echo "==> Correo saliente ACTIVADO en modo SANDBOX (${SMTP_HOST_VALUE}:${SMTP_PORT_VALUE})"
  else
    echo "AVISO: modo sandbox sin secreto hotel-smtp-sandbox-password; los avisos de venta fallarán"
  fi
  if [[ -z "$SMTP_USER_VALUE" ]]; then
    echo "AVISO: define GCP_SMTP_USER con el usuario del inbox de Mailtrap (p. ej. 29925a2f7a6cc2)"
  fi
fi
ADMIN_EMAIL_VALUE="${GCP_ADMIN_EMAIL:-admin@example.com}"
SMTP_ENV="SMTP_HOST=${SMTP_HOST_VALUE},SMTP_PORT=${SMTP_PORT_VALUE},SMTP_USER=${SMTP_USER_VALUE},SMTP_FROM=${SMTP_FROM_VALUE}"

# Une solo los fragmentos NO vacíos: `--set-env-vars` con un `,,` (por un bloque opcional vacío)
# falla en gcloud, y eso convertiría una función desactivada en un despliegue roto.
join_nonempty() {
  local out="" p
  for p in "$@"; do
    [[ -z "$p" ]] && continue
    out="${out:+$out,}$p"
  done
  printf '%s' "$out"
}

# ── Quema de noches caducadas (US-09 + CU-13) ────────────────────────────────────────────────────
# Auditoría V6 (H-03): este script es la vía documentada de redespliegue y no llevaba NINGUNA
# variable de quema, así que cada despliegue normal apagaba el planificador y el relayer del panel
# sin que nadie se enterara (el worker desplegado lleva desde entonces sin BURNER_* y la web sin
# RELAYER_*, comprobado en vivo el 2026-10-10). Ahora:
#   · las variables están en el script y se pasan SOLO con activación explícita;
#   · sin activación, el despliegue AVISA por stdout (además de que /health publica
#     burn.scheduler=disabled, hallazgo H-04) — ya no es silencioso;
#   · los secretos viven en Secret Manager: `hotel-burner-private-key` (planificador) y
#     `hotel-relayer-private-key` (botón «Quemar» del panel).
#   ENABLE_BURN_SCHEDULER=1 -> worker firma la quema diaria a las BURN_HOUR_LOCAL del hotel
#   ENABLE_RELAYER_BURN=1   -> web puede firmar la quema manual del panel
BURN_ENV=""
BURN_SECRETS=""
if [[ "${ENABLE_BURN_SCHEDULER:-0}" == "1" ]]; then
  if ! gcloud secrets describe hotel-burner-private-key --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
    echo "ERROR: ENABLE_BURN_SCHEDULER=1 pero falta el secreto hotel-burner-private-key." >&2
    echo "       Créalo con:  printf '%s' '<CLAVE>' | gcloud secrets create hotel-burner-private-key --project=$GCP_PROJECT_ID --data-file=-" >&2
    exit 1
  fi
  BURN_ENV="BURN_HOUR_LOCAL=${BURN_HOUR_LOCAL:-12},BURN_TIMEZONE=${BURN_TIMEZONE:-Europe/Madrid},BURNER_MIN_BALANCE_NATIVE=${BURNER_MIN_BALANCE_NATIVE:-1},DEVOPS_ALERT_EMAIL=${DEVOPS_ALERT_EMAIL:-admin@example.com}"
  BURN_SECRETS="BURNER_WALLET_PRIVATE_KEY=hotel-burner-private-key:latest"
  echo "==> Quema programada ACTIVADA (${BURN_HOUR_LOCAL:-12}:00 ${BURN_TIMEZONE:-Europe/Madrid})"
else
  echo "AVISO: la quema programada quedará DESACTIVADA en el worker"
  echo "       (define ENABLE_BURN_SCHEDULER=1 y el secreto hotel-burner-private-key para activarla)."
fi

# ── Check-in: hot-wallet de recepción ───────────────────────────────────────────────────────────
# El check-in por resguardo firma `markCheckedIn` con esta clave. Si falta, la web arranca y responde
# 503 ANCLAJE_NO_CONFIGURADO (cerrado en falso), pero el flujo queda inservible. Se documenta aquí
# para que un redespliegue no vuelva a dejarlo sin configurar (hallazgo del pool E2E 2026-10-24).
RECEPTION_SECRETS=""
if gcloud secrets describe hotel-reception-private-key --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
  RECEPTION_SECRETS="RECEPTION_WALLET_PRIVATE_KEY=hotel-reception-private-key:latest"
  echo "==> Check-in ACTIVADO (hot-wallet hotel-reception-private-key)"
else
  echo "AVISO: falta el secreto hotel-reception-private-key; el check-in por API responderá 503 ANCLAJE_NO_CONFIGURADO"
fi

RELAYER_ENV=""
RELAYER_SECRETS=""
if [[ "${ENABLE_RELAYER_BURN:-0}" == "1" ]]; then
  if ! gcloud secrets describe hotel-relayer-private-key --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
    echo "ERROR: ENABLE_RELAYER_BURN=1 pero falta el secreto hotel-relayer-private-key." >&2
    echo "       Créalo con:  printf '%s' '<CLAVE>' | gcloud secrets create hotel-relayer-private-key --project=$GCP_PROJECT_ID --data-file=-" >&2
    exit 1
  fi
  RELAYER_ENV="RELAYER_MIN_BALANCE_NATIVE=${RELAYER_MIN_BALANCE_NATIVE:-1}"
  RELAYER_SECRETS="RELAYER_WALLET_PRIVATE_KEY=hotel-relayer-private-key:latest"
  echo "==> Quema manual del panel ACTIVADA (relayer hotel-relayer-private-key)"
else
  echo "AVISO: el botón «Quemar» del panel responderá 503 RELAYER_NOT_CONFIGURED"
  echo "       (define ENABLE_RELAYER_BURN=1 y el secreto hotel-relayer-private-key para activarlo)."
fi

# Asistente IA (H1-H5). El proveedor se elige con GCP_ASSISTANT_PROVIDER:
#   · `vertex` (por defecto): se autentica con la cuenta de servicio del servicio (por eso necesita
#     roles/aiplatform.user) y NO usa ningún secreto. GOOGLE_CLOUD_PROJECT es obligatorio: sin
#     proyecto el asistente falla EN CERRADO (503). VERTEX_THINKING_BUDGET=0 desactiva el
#     razonamiento de Gemini 2.5 (latencia/truncado, medido en H4).
#   · `opencode`: gateway LLM OpenCode de la plataforma (vm-dsh-dev, 10.140.0.3:4090, alcanzable por
#     el peering peer-plataforma). Requiere el secreto `opcode-gateway-api-key` montado en
#     LLM_GATEWAY_API_KEY (la SA de Cloud Run debe tener secretAccessor sobre él) y que la URL del
#     gateway sea la INTERNA de la VPC (no la IP Tailscale). El protocolo de herramientas viaja en
#     el prompt (opencode-client.ts): todas las funciones del MCP quedan operativas.
#   ASSISTANT_BUDGET_MODE=hard (decisión A3): con el coste medido el techo de 5 USD solo salta por
#   abuso o fallo descontrolado; en ese caso es preferible que el asistente pare (503).
ASSISTANT_PROVIDER_VALUE="${GCP_ASSISTANT_PROVIDER:-vertex}"
if [[ "$ASSISTANT_PROVIDER_VALUE" == "opencode" ]]; then
  if ! gcloud secrets describe opcode-gateway-api-key --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
    echo "ERROR: GCP_ASSISTANT_PROVIDER=opencode pero falta el secreto opcode-gateway-api-key." >&2
    exit 1
  fi
  ASSISTANT_ENV="ASSISTANT_PROVIDER=opencode,LLM_GATEWAY_URL=${GCP_LLM_GATEWAY_URL:-http://10.140.0.3:4090},LLM_GATEWAY_USER=${GCP_LLM_GATEWAY_USER:-opencode},LLM_MODEL_PROVIDER=${GCP_LLM_MODEL_PROVIDER:-opencode-go},LLM_MODEL_ID=${GCP_LLM_MODEL_ID:-claude-haiku-5-5},OPENCODE_TIMEOUT_MS=60000,ASSISTANT_MAX_INPUT_TOKENS=6000,ASSISTANT_MAX_TURNS=12,ASSISTANT_MONTHLY_BUDGET_USD=5,ASSISTANT_BUDGET_MODE=hard"
  ASSISTANT_SECRETS="LLM_GATEWAY_API_KEY=opcode-gateway-api-key:latest"
  echo "==> Asistente ACTIVADO con el motor del gateway OpenCode (${GCP_LLM_MODEL_ID:-claude-haiku-5-5})"
else
  # Modelo y ubicación son parámetros: no todos los proyectos tienen gemini-2.5-flash-lite en su
  # región (en `plataforma-txbarlovento`, a 2026-11-20, solo responde `gemini-3-flash-preview` en `global`;
  # `gemini-2.5-*` devuelve 404 en todas las regiones probadas).
  VERTEX_MODEL_VALUE="${GCP_VERTEX_MODEL:-gemini-3-flash-preview}"
  VERTEX_LOCATION_VALUE="${GCP_VERTEX_LOCATION:-global}"
  ASSISTANT_ENV="ASSISTANT_PROVIDER=vertex,GOOGLE_CLOUD_PROJECT=${GCP_PROJECT_ID},VERTEX_MODEL=${VERTEX_MODEL_VALUE},VERTEX_LOCATION=${VERTEX_LOCATION_VALUE},VERTEX_MAX_OUTPUT_TOKENS=512,VERTEX_THINKING_BUDGET=0,ASSISTANT_MAX_INPUT_TOKENS=6000,ASSISTANT_MAX_TURNS=12,ASSISTANT_MONTHLY_BUDGET_USD=5,ASSISTANT_BUDGET_MODE=hard"
  ASSISTANT_SECRETS=""
  echo "==> Asistente con Vertex AI (${VERTEX_MODEL_VALUE} en ${VERTEX_LOCATION_VALUE})"
fi

# Web Push (RF-37): la pública es pública (el navegador la necesita para suscribirse);
# la privada vive SOLO en Secret Manager. Sin ella el push falla en cerrado (no se envía).
VAPID_PUBLIC_KEY="${GCP_VAPID_PUBLIC_KEY:-BFyl-lGLbqXJkTrSwW3EECx-Gk7Suhg0JU02P5CqJYihOFAkcuSSME9sU0bKCXAxG4LM9tFisNIjp0-JEqniZ-M}"
VAPID_SUBJECT="${GCP_VAPID_SUBJECT:-mailto:soporte@hotelmarinadelsol.es}"
if ! gcloud secrets describe hotel-vapid-private-key --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
  echo "ERROR: falta el secreto hotel-vapid-private-key (Web Push)." >&2
  echo "       Créalo con:  printf '%s' '<VAPID_PRIVATE_KEY>' | gcloud secrets create hotel-vapid-private-key --project=$GCP_PROJECT_ID --data-file=-" >&2
  exit 1
fi
VAPID_ENV="VAPID_PUBLIC_KEY=${VAPID_PUBLIC_KEY},VAPID_SUBJECT=${VAPID_SUBJECT}"
VAPID_SECRETS="VAPID_PRIVATE_KEY=hotel-vapid-private-key:latest"

if should worker; then
echo "==> Desplegando worker"
# P-3 / SRS §deuda: la web NO implementa ID tokens de servicio a servicio y llama al worker
# por HTTP; por eso el worker se publica igual que el mcp. Cerrarlo exige que `lib/worker-api.ts`
# firme con el ID token de la SA de Cloud Run.
gcloud run deploy hotel-mcp-worker \
  --project="$GCP_PROJECT_ID" --region="$GCP_REGION" \
  --image="${REGISTRY}/worker:${IMAGE_TAG}" \
  --service-account="$GCP_RUN_SA" \
  --port=8080 --no-cpu-throttling --min-instances=1 --max-instances=1 \
  --allow-unauthenticated \
  --set-env-vars="$(join_nonempty "$COMMON_ENV" "WORKER_HOST=0.0.0.0" "WORKER_PORT=8080" "$SMTP_ENV" "$VAPID_ENV" "$BURN_ENV" "ADMIN_EMAIL=${ADMIN_EMAIL_VALUE}" "CARLOS_NOTIFICATION_EMAIL=${CARLOS_NOTIFICATION_EMAIL:-${ADMIN_EMAIL_VALUE}}")" \
  --set-secrets="$(join_nonempty "$COMMON_SECRETS" "$MINTER_RELAYER_SECRET" "$VAPID_SECRETS" "$SMTP_SECRETS" "$BURN_SECRETS")" \
  --network="$NETWORK" --subnet="$SUBNET" --vpc-egress=private-ranges-only \
  $CANARY_FLAGS \
  --quiet
fi
WORKER_URL="$(gcloud run services describe hotel-mcp-worker --project="$GCP_PROJECT_ID" \
  --region="$GCP_REGION" --format='value(status.url)')"
echo "    worker -> $WORKER_URL"

if should mcp; then
echo "==> Desplegando mcp"
gcloud run deploy hotel-mcp-mcp \
  --project="$GCP_PROJECT_ID" --region="$GCP_REGION" \
  --image="${REGISTRY}/mcp:${IMAGE_TAG}" \
  --service-account="$GCP_RUN_SA" \
  --port=8080 --allow-unauthenticated \
  --min-instances=0 --max-instances=2 \
  --set-env-vars="${COMMON_ENV},MCP_HOST=0.0.0.0,MCP_PORT=8080" \
  --set-secrets="${COMMON_SECRETS}" \
  --network="$NETWORK" --subnet="$SUBNET" --vpc-egress=private-ranges-only \
  $CANARY_FLAGS \
  --quiet
fi
MCP_URL="$(gcloud run services describe hotel-mcp-mcp --project="$GCP_PROJECT_ID" \
  --region="$GCP_REGION" --format='value(status.url)')"
echo "    mcp -> $MCP_URL"

if should web; then
echo "==> Desplegando web"
gcloud run deploy hotel-mcp-web \
  --project="$GCP_PROJECT_ID" --region="$GCP_REGION" \
  --image="${REGISTRY}/web:${IMAGE_TAG}" \
  --service-account="$GCP_RUN_SA" \
  --port=3000 --allow-unauthenticated \
  --min-instances=0 --max-instances=3 --cpu=1 --memory=1Gi \
  --set-env-vars="$(join_nonempty "$COMMON_ENV" "MCP_BASE_URL=${MCP_URL}/mcp" "WORKER_BASE_URL=${WORKER_URL}" "LOG_LEVEL=info" "APP_VERSION=${IMAGE_TAG}" "$VAPID_ENV" "$ASSISTANT_ENV" "$RELAYER_ENV" "MINT_ON_PUBLISH_ENABLED=${MINT_ON_PUBLISH_ENABLED:-true}")" \
  --set-secrets="$(join_nonempty "$COMMON_SECRETS" "$VAPID_SECRETS" "$RECEPTION_SECRETS" "$ASSISTANT_SECRETS" "SESSION_SECRET=hotel-session-secret:latest" "JWT_SECRET=hotel-jwt-secret:latest" "TICKET_SIGNING_SECRET=hotel-ticket-signing-secret:latest" "CHECKIN_SECRET_KEY=hotel-checkin-secret-key:latest" "AES_SECRET_KEY=hotel-aes-secret-key:latest" "MCP_SHARED_SECRET=hotel-mcp-shared-secret:latest" "$RELAYER_SECRETS")" \
  --network="$NETWORK" --subnet="$SUBNET" --vpc-egress=private-ranges-only \
  $CANARY_FLAGS \
  --quiet
fi
WEB_URL="$(gcloud run services describe hotel-mcp-web --project="$GCP_PROJECT_ID" \
  --region="$GCP_REGION" --format='value(status.url)')"
echo "    web -> $WEB_URL"

echo
echo "==> URLs"
echo "WEB_URL=$WEB_URL"
echo "MCP_URL=$MCP_URL"
echo "WORKER_URL=$WORKER_URL"
