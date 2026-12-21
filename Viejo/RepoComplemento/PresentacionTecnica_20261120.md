---
marp: true
theme: default
paginate: true
title: "Presentación técnica · Hotel Marina del Sol"
description: "Arquitectura, seguridad y operación del sistema real (release v4-txblv-11)"
---

# 1 · Arquitectura general y stack real

> **Paquete documental:** `@informeFinal` · **Serial:** `20261120` · **Release:** `v4-txblv-11` · **Fecha:** 2026-11-20

> Release vigente **`v4-txblv-11`** · commit **`aa0be7c`** (+ cambios de despliegue sin confirmar) · GCP **`plataforma-txbarlovento`** (nº `173076294289`) · **`europe-west1`**

```mermaid
flowchart TB
  subgraph GCP["GCP plataforma-txbarlovento · europe-west1"]
    AR["Artifact Registry<br/>europe-west1-docker.pkg.dev"]
    SM["Secret Manager<br/>prefijo hotel-*"]
    WEB["Cloud Run<br/>hotel-mcp-web"]
    MCP["Cloud Run<br/>hotel-mcp-mcp"]
    WRK["Cloud Run<br/>hotel-mcp-worker"]
    MON["Cloud Run worker pool<br/>hotel-mcp-monitor"]
    VPC["VPC hotel-mcp-vpc<br/>subred hotel-mcp-euw1"]
    RD["VM hotel-mcp-redis<br/>10.10.0.10:6379"]
  end
  EXT["plataforma-vpc · peering peer-plataforma"]
  PG["PostgreSQL 18 Docker<br/>10.140.0.2:5433"]
  ANV["proxy TCP 10.140.0.4:8546<br/>→ Anvil chainId 31337"]
  AR --> WEB & MCP & WRK & MON
  SM -.-> WEB & WRK
  WEB & MCP & WRK & MON --> VPC
  VPC --> RD & EXT
  EXT --> PG & ANV
```

| Capa | Lo que hay de verdad en el repositorio |
|---|---|
| Monorepo y servicios | pnpm `10.32.1`, Turborepo `^2.3.3`, Node `>=24`; `web`, `worker`, `mcp`, `monitor` (worker pool) y MCP SDK `^1.29.0` |
| Web | Next.js `^14.2.20`, React 18, wagmi `^2.14.6`, viem `^2.21.55`; 117 rutas en `apps/web/src/app/api` |
| Contratos | Solidity `0.8.24`, `evm_version = "cancun"`, Foundry (`packages/contracts/foundry.toml`); OpenZeppelin `ERC721URIStorage`/`ERC2981`/`AccessControl` |
| Datos | PostgreSQL 18 en contenedor `hotel-postgres`; Redis 7.0.15 con `requirepass` |
| IA | Proveedor conmutable `vertex` / `anthropic` / `opencode` (`apps/web/src/lib/assistant/llm-provider.ts`) |

---

# 2 · Flujo de datos y ciclo de vida de una operación

`tokenId = room * 100_000_000 + AAAAMMDD` (UTC) — `packages/contracts/src/HotelNights.sol:88-89`

```mermaid
stateDiagram-v2
  [*] --> INVENTARIO: mint() a tesorería
  INVENTARIO --> VENDIDA: buy() primaria
  VENDIDA --> LISTADA: list() con suelo de precio
  LISTADA --> VENDIDA: buyResale() + royalty ERC-2981
  VENDIDA --> CONSUMIDA: markCheckedIn()
  INVENTARIO --> EXPIRADA: fecha UTC menor que hoy
  EXPIRADA --> [*]: burnExpired() del worker
  CONSUMIDA --> [*]
```

| Etapa | On-chain | Off-chain |
|---|---|---|
| Publicar | `registerRoom` → `publishRoom` → `mint` (relayer del worker) | `room_mint_jobs` → `room_publications` + `nfts.tx_hash_mint` |
| Comprar | `buy` / `buyResale` (emit `Sale`) | worker indexa `sale_events` y `worker_sale_history`; correo en cola |
| Check-in | `markCheckedIn` (`RECEPTION_ROLE`) | resguardo JWS de un solo uso + `nfts.checked_in_at` |
| Expirar | `_isExpired` por umbral UTC | quema diaria 12:00 `Europe/Madrid` deja `nfts.burned_at` |

```solidity
// packages/contracts/src/HotelNights.sol:174-204 (extracto)
function buy(uint256 tokenId) external payable override nonReentrant whenNotPaused {
    address seller = _ownerOf(tokenId);
    if (seller == address(0) || _soldOnce[tokenId]) revert NightNotAvailable(tokenId);
    if (_checkedIn[tokenId]) revert NightNotAvailable(tokenId);
    if (_isExpired(tokenId)) revert NightExpired(tokenId);

    uint256 price = _price[tokenId];
    if (msg.value != price) revert IncorrectPayment(price, msg.value);

    // Effects (CEI): marcar vendida antes de cualquier interacción.
    _soldOnce[tokenId] = true;
    delete _listings[tokenId];
    emit Sale(tokenId, seller, msg.sender, price, SaleType.PRIMARY);

    // Interaction 1: transferir el NFT (autorizado por el guard transient).
    _unlockTransfer();
    _safeTransfer(seller, msg.sender, tokenId, "");

    // Interaction 2: 100 % del importe a tesorería (la primaria no paga royalty).
    (bool ok,) = payable(treasury).call{value: price}("");
    if (!ok) revert EthTransferFailed();
}
```

---

# 3 · Modelo de datos, contratos y endpoints clave

61 tablas en el esquema que aplica `runMigrations` (`packages/shared/src/db/migrator.ts`). `nfts` es **espejo**; la verdad de negocio está en la cadena.

```sql
-- packages/shared/src/db/migrator.ts:7-19
CREATE TABLE IF NOT EXISTS nfts (
    token_id VARCHAR(66) PRIMARY KEY,
    room_number INT NOT NULL,
    room_type VARCHAR(10) NOT NULL,
    check_in_date DATE NOT NULL,
    base_price_wei NUMERIC(78, 0) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    current_owner VARCHAR(42) NOT NULL,
    check_in_secret_enc TEXT NULL,
    minted_at TIMESTAMP NOT NULL DEFAULT NOW(),
    checked_in_at TIMESTAMP NULL,
    burned_at TIMESTAMP NULL,
    tx_hash_mint VARCHAR(66) NOT NULL
);
```

| Tabla | Papel |
|---|---|
| `nfts`, `listings`, `sale_events` | índice de noches, reventa activa, ventas con royalty |
| `worker_checkpoints`, `worker_processed_logs` | cursor del indexador e idempotencia por `log_key` |
| `worker_aggregate_counters`, `worker_sale_history` | agregados (fila única `id = 0`) y ventas con marca temporal de bloque |
| `admin_users`, `admin_sessions`, `mfa_recovery_codes` | bcrypt + TOTP cifrado + refresh con rotación |
| `room_publications`, `room_mint_jobs` | publicación y outbox de minteo (ADR-32) |

| Contrato | Funciones y guardia real |
|---|---|
| `HotelNights` | `mint`/`burnExpired` (`MINTER_ROLE`/`BURNER_ROLE`, lote máx. 50); `markCheckedIn` (`RECEPTION_ROLE`); `list`/`buyResale` (solo dueño, no consumida, ≥ `minListingPrice`) |
| `NightAuction` | `bid` (incremento 5 %, anti-sniping), `settle` con `AUCTION_ROLE` que `HotelNights` concede **al contrato** |

| Endpoint real | Efecto observable |
|---|---|
| `POST /api/admin/rooms/[id]/publish` | `202 PENDING_ONCHAIN`: encola job, no publica aún |
| `POST /api/reception/checkin` | 409/502/503 por `CheckInErrorCode`; nunca 200 sin ancla |
| `GET /api/nfts`, `GET /api/public/rooms` | catálogo desde el índice, no de la cadena por request |
| `POST /api/assistant` | 503 `ASSISTANT_UNAVAILABLE` / `ASSISTANT_BUDGET_EXCEEDED` |
| `POST /mcp` · `GET /health/ready` | Streamable HTTP del SDK (7 herramientas, ninguna firma) · 200 `READY` / 503 con postgres, redis y RPC |

---

# 4 · Decisiones de diseño, manejo de errores y seguridad

| ADR | Decisión vigente | Dónde se ve |
|---|---|---|
| ADR-07 | Guard de transferencias con *transient storage* (EIP-1153); `transferFrom` directo bloqueado | `HotelNights._update` |
| ADR-11 | Nunca se firma una tx no verificada: calldata, `value` y destino canónico | `verifiedTxRequest` |
| ADR-15 · ADR-16 | Cobros por *pull* (`claim`) y una sola venta primaria por noche (`soldOnce`) | `claim`, `buy` |
| ADR-24 | Minimización de PII; traza de sesión con HMAC, no IP en claro | `hashSessionTrace` |
| ADR-32 | Publicar = mintear; si falla el minteo, la publicación revierte | `room_mint_jobs` |
| ADR-34 | Un solo indexador: el listener alimenta índice y agregados | `listener-runtime.ts` |

```solidity
// packages/contracts/src/HotelNights.sol:553-563
function _update(address to, uint256 tokenId, address auth)
    internal
    override(ERC721)
    returns (address)
{
    address from = _ownerOf(tokenId);
    if (from != address(0) && to != address(0)) {
        if (!_isTransferUnlocked()) revert DirectTransferDisabled();
        _consumeTransferUnlock();
    }
    return super._update(to, tokenId, auth);
}
```

```ts
// packages/shared/src/env/index.ts:71-77 — fail-fast sin valor por defecto
export function requireSecret(variable: string, source: EnvSource = process.env): string {
  const value = source[variable];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new MissingSecretError(variable);
  }
  return value;
}
```

- **RS-2 (secretos):** solo se versionan *nombres*; los valores viven en Secret Manager con prefijo `hotel-` y los crea `infra/gcp/50-secrets.sh` (idempotente: si existe, **no rota**).
- **CSP y sanitización:** `apps/web/src/middleware.ts` deriva `connect-src` del RPC real del despliegue, aplica CSP/HSTS/X-Frame-Options `DENY` y limita a 30 req/min por IP en `/api/admin` y `/api/reception`; la PII se enmascara en el punto de salida al LLM (`pii-sanitizer.ts`) y el presupuesto mensual corta en `hard` con 503 (`api/assistant/route.ts:156-159`).

---

# 5 · Requisitos de despliegue e infraestructura

```mermaid
flowchart LR
  DEV["Repositorio<br/>monorepo pnpm"] --> CB["Cloud Build<br/>infra/docker/cloudbuild.yaml"] --> AR["Artifact Registry<br/>hotel-mcp/{web,worker,mcp,monitor}:v4-txblv-11"] --> CR["Cloud Run<br/>revisión canaria sin tráfico"]
  SM["Secret Manager"] --> CR
  CR -->|"doble update-traffic"| LIVE["100 % de tráfico"]
  LIVE --> PG[("hotel_nft · 10.140.0.2:5433")]
  LIVE --> RD[("Redis · 10.10.0.10:6379")]
  LIVE --> LLM["Gateway LLM<br/>100.125.94.21:4090"]
```

```bash
# infra/gcp/70-deploy-apps.sh:40-45 (red y cadena del proyecto)
CHAIN_URL="${GCP_CHAIN_RPC_URL:-${GCP_ANVIL_URL:-http://10.140.0.4:8546}}"
CHAIN_ID="${GCP_CHAIN_ID:-${GCP_ANVIL_CHAIN_ID:-31337}}"
IMAGE_TAG="${GCP_IMAGE_TAG:-v1}"
REGISTRY="${GCP_REGION}-docker.pkg.dev/${GCP_PROJECT_ID}/hotel-mcp"
NETWORK="hotel-mcp-vpc"
SUBNET="hotel-mcp-euw1"
```

```bash
# infra/gcp/f8-build-images.sh:78 — las NEXT_PUBLIC_* se inyectan en el BUILD, no en runtime
WEB_SUBS="_NEXT_PUBLIC_SITE_URL=${GCP_WEB_URL},_NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=${WALLETCONNECT_PROJECT_ID:-},_NEXT_PUBLIC_RPC_URL=${CHAIN_URL},_NEXT_PUBLIC_CHAIN_ID=${CHAIN_ID},_NEXT_PUBLIC_CONTRACT_ADDRESS=${CONTRACT},_NEXT_PUBLIC_DEPLOYMENT_BLOCK=${DEPLOY_BLOCK},_NEXT_PUBLIC_FAUCET_ADDRESS=${FAUCET},_NEXT_PUBLIC_NETWORK=${GCP_NETWORK_LABEL:-},_NEXT_PUBLIC_AUCTION_ADDRESS=${AUCTION},_NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK=${AUCTION_BLOCK}"
```

| Requisito verificado | Valor vigente |
|---|---|
| Servicios Cloud Run | web `https://hotel-mcp-web-173076294289.europe-west1.run.app` · worker `…-worker-…/health` · mcp `…-mcp-…/health`; monitor = worker pool sin HTTP |
| RPC | navegador `https://vm-blockchain.tailb951ba.ts.net` (Tailscale Funnel, `eth_chainId` = `0x7a69` = 31337); servidores `http://10.140.0.4:8546` |
| Contratos | `HotelNights 0x3829e9ca6a17E3530233FF376F5DF3B1261373FC` (bloque 6803) · `NightAuction 0x27f82c0a31FA30c827bd31d978c65e22B82D2f02` |
| Datos | `hotel_nft` en `10.140.0.2:5433` (contenedor `hotel-postgres`, PG 18; Cloud SQL retirado el 2026-11-16) |
| Secretos e IAM | `hotel-*` en Secret Manager; SA `hotel-mcp-run` + WIF; egress Direct VPC `--vpc-egress=private-ranges-only` |

---

# 6 · Worker: indexador, outbox y checkpoint

El worker es el único que escribe el índice desde la cadena (ADR-34) y el único que firma publicaciones y quemas.

```ts
// packages/shared/scripts/reset-all.ts:141-148 — orden real de ejecución
const head = await chainHead();
await pinCheckpoints(head);
console.log(`checkpoints fijados en el bloque ${head}`);

// Margen mínimo para que el worker observe los checkpoints nuevos antes de vaciar.
await new Promise((resolve) => setTimeout(resolve, 2000));

await wipeOperational(head);
```

```ts
// apps/worker/src/checkpoint-store.ts:32-38 — cursor persistido, una fila por contrato
await this.pool.query(
  `INSERT INTO worker_checkpoints (contract_address, last_block, updated_at)
   VALUES ($1, $2, NOW())
   ON CONFLICT (contract_address)
   DO UPDATE SET last_block = EXCLUDED.last_block, updated_at = NOW()`,
  [normalize(contractAddress), block],
);
```

- En el despliegue inicial, `worker_checkpoints` se fijó a la cabeza (bloque 6822) para no reindexar el pasado; `reset-all.ts --apply` repite el patrón en dos transacciones (TX1 fija checkpoints, TX2 borra en orden probado) y `worker_aggregate_counters` vuelve a 0 con `last_block = cabeza` (fila semilla `id = 0`).
- **Outbox de publicación:** `apps/worker/src/mint-publish-relayer.ts` ejecuta `registerRoom → publishRoom → mint` con una hot wallet con `DEFAULT_ADMIN_ROLE` + `MINTER_ROLE` (clave en `hotel-minter-relayer-private-key`); la web nunca firma (ADR-32).

---

# 7 · Monitor y observabilidad de salud

```ts
// apps/monitor/src/monitor-core.ts:142-151 — umbral y dedupe de la alerta
    const reachedThreshold = state.consecutiveFailures >= this.config.FAILURE_THRESHOLD;
    if (reachedThreshold && !state.alerted) {
      state.alerted = true;
      this.logger.error(
        { target: target.name, reason: failure.reason },
        "umbral de fallos alcanzado · enviando alerta",
      );
      await this.notifyAlert(target, failure);
    }
  }
```

`FetchHealthProbe` traduce red rota o timeout a `{ ok: false, httpStatus: 0, report: null }` (`apps/monitor/src/probe.ts:25-40`), de modo que una caída del sondeo no tumba el bucle.

| Parámetro | Valor por defecto | Fuente |
|---|---|---|
| Ciclo y umbral de fallos | `POLL_INTERVAL_MS = 15000`; `HEALTH_FAILURE_THRESHOLD = 3` | `config.ts:58`, `constants.ts:85` |
| Umbral de lag | `LAG_THRESHOLD = 50` bloques | `apps/monitor/src/config.ts:60` |
| Motivos de alerta | `COMPONENT_DOWN`, `LAG`, `ANCHOR_PENDING`, `ANCHOR_RETRY` + aviso de recuperación | `monitor-core.ts` |
| Despliegue del pool | REST v2 `workerPools/…:patch` con `updateMask=template.containers` | `infra/gcp/deploy-monitor.sh` |

---

# 8 · Asistente IA con gateway LLM

```ts
// apps/web/src/lib/assistant/llm-provider.ts:28-33
export const DEFAULT_VERTEX_MODEL = "gemini-2.5-flash-lite";
export const DEFAULT_VERTEX_LOCATION = "europe-west1";
export const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-4-6";
/** Proveedor y modelo por defecto del gateway OpenCode (decisión del dueño, MANUAL_ASISTENTES_V2). */
export const DEFAULT_OPENCODE_PROVIDER = "opencode-go";
export const DEFAULT_OPENCODE_MODEL = "claude-haiku-5-5";
```

> **Configuración vigente en `plataforma-txbarlovento` (2026-11-20):** el asistente corre con
> `ASSISTANT_PROVIDER=opencode`, `LLM_MODEL_PROVIDER=nvidia` y
> `LLM_MODEL_ID=nvidia/minimax-m3.1-flash` (motor definitivo por decisión del responsable), servido por el
> servidor OpenCode de
> `vm-dsh-dev:4090`; la clave del proveedor vive en el secreto `nvidia-api-key` y se inyecta por
> entorno (`{env:NVIDIA_API_KEY}`). Alternativa conmutable y más predecible: `vertex` con
> `gemini-3-flash-preview` en `global` (~2,6–3,8 s frente a ~21–25 s del motor actual).

```ts
// apps/web/src/app/api/assistant/route.ts:156-159 — presupuesto mensual en modo hard
if (budgetSettings.mode === "hard" && monthlyBudget.spent() >= budgetSettings.budgetUsd) {
  console.error("[assistant] presupuesto mensual agotado:", monthlyBudget.spent());
  return NextResponse.json({ error: "ASSISTANT_BUDGET_EXCEEDED" }, { status: 503 });
}
```

| Pieza | Configuración vigente |
|---|---|
| Gateway | `LLM_GATEWAY_URL=http://100.125.94.21:4090`, modelo `claude-haiku-5-5`, clave en secreto `opcode-gateway-api-key` |
| Presupuesto | 5 USD/mes; `ASSISTANT_BUDGET_MODE=hard` en el despliegue, `soft` por defecto en `.env.example` |
| Ventana | `ASSISTANT_MAX_INPUT_TOKENS=6000`, `ASSISTANT_MAX_TURNS=12` (`token-budget.ts`); cambiar de proveedor no toca el orquestador |
| Antifugas | `prompt-leak-filter.ts` responde texto neutro si el modelo revela el sistema; `rate-limit.ts` acota por IP y wallet |
| PII | `pii-sanitizer.ts` enmascara correo, teléfono, documento, cuenta y presentaciones explícitas de nombre **antes** de salir |
| Fallo cerrado | Sin URL o clave → 503 `ASSISTANT_UNAVAILABLE` sin gastar tokens; ni el MCP ni el LLM firman |

---

# 9 · Wallet, pago y check-in verificable

```ts
// apps/web/src/components/buy/verifiedTxRequest.ts:35-51
export function verifiedTxRequest(
  tx: PurchaseTxData,
  expectedContract: Address,
): VerifiedTxRequest {
  // 1. Guardián de forma: el firmante solo acepta compras verificables.
  decodePurchaseTx(tx.data);

  // 2. Guardián de destino: el único contrato canónico (el calldata NO distingue generaciones).
  if (getAddress(tx.to) !== getAddress(expectedContract)) {
    throw new Error(
      `El destino de la compra (${tx.to}) no es el contrato canónico (${expectedContract}).`,
    );
  }

  // 3. Guardián de importe: `BigInt` lanza si el valor no es un entero en wei.
  return { to: tx.to, data: tx.data, value: BigInt(tx.value) };
}
```

```ts
// packages/shared/src/passes/jws.ts:58-65 — el resguardo es de un solo uso por `jti`
export async function verifyTicketJWS(token: string): Promise<TicketPayload> {
  const { payload } = await jwtVerify(token, ticketSigningSecret());
  if (payload.type !== "checkin_ticket") {
    throw new Error("Tipo de ticket JWS inválido");
  }
  if (typeof payload.jti !== "string" || payload.jti.length === 0) {
    throw new Error("Ticket JWS sin identificador único (jti): no se puede garantizar el uso único");
  }
```

| Control | Implementación |
|---|---|
| Firma | Único punto de firma `verifiedTxRequest`; el asistente re-verifica y el usuario confirma (ADR-11) |
| Resguardo | JWS `HS256` con `TICKET_SIGNING_SECRET`; `jti` consumido en Redis antes del ancla |
| Check-in | `markCheckedIn` con `RECEPTION_ROLE`; sin hot wallet 503 `ANCLAJE_NO_CONFIGURADO`. Errores por código, no por texto: `TICKET_YA_USADO` 409, `TITULARIDAD_NO_VERIFICABLE` 503, `ANCLAJE_FALLIDO` 502 |

---

# 10 · Publicación con minteo on-chain y subastas

```solidity
// packages/contracts/src/NightAuction.sol:80-92 — la subasta solo admite inventario del hotel
uint64 nowTs = uint64(block.timestamp);
if (startTime < nowTs) revert InvalidStartTime(startTime);
if (endTime < startTime + MIN_DURATION || endTime > startTime + MAX_DURATION) {
    revert InvalidDuration(startTime, endTime);
}

// B4: la subasta es una venta **primaria** del hotel ⇒ la noche debe seguir siendo suya,
// futura, no vendida y sin consumir.
address seller = hotel.treasury();
if (hotel.ownerOf(tokenId) != seller) revert NightNotHotelInventory(tokenId);
if (hotel.soldOnce(tokenId) || hotel.isCheckedIn(tokenId) || hotel.isExpired(tokenId)) {
    revert NightNotSellable(tokenId);
}
```

- **Puja** (`NightAuction.bid`, `:134-163`): incremento mínimo 5 % con suelo `0.001 ether`, anti-sniping de 5 minutos y *pull payments* (la puja superada queda pendiente de retirada, nunca se reembolsa en el mismo `bid`).
- **Liquidación**: `settle` llama a `HotelNights.settleAuction`, que marca `soldOnce` y entrega con `_transfer` (no `_safeTransfer`). La cola de publicación es la tabla `room_mint_jobs` con `FOR UPDATE SKIP LOCKED`, no Redis; el relayer expone `registerRoom`/`publishRoom`/`mint` (`mint-publish-relayer.ts:48-58`).

---

# 11 · Entrega, release y operación verificable

```ts
// apps/web/src/app/health/ready/route.ts:6-10 — la web solo sirve si sus tres dependencias responden
export async function GET(): Promise<NextResponse> {
  const result = await checkReadiness();
  const statusCode = result.status === "READY" ? 200 : 503;
  return NextResponse.json(result, { status: statusCode });
}
```

```bash
# infra/gcp/70-deploy-apps.sh:34-35 — la revisión nace sin tráfico, con etiqueta
CANARY_FLAGS=""
if [[ "$CANARY" == "1" ]]; then CANARY_FLAGS="--no-traffic --tag=canary"; fi

# Promoción (patrón de 09-entorno-txbarlovento.md §2.3.1): DOBLE update-traffic
gcloud run services update-traffic hotel-mcp-web --region=europe-west1 --to-latest
gcloud run services update-traffic hotel-mcp-web --region=europe-west1 --to-latest
```

| Verificación | Comando / URL | Esperado |
|---|---|---|
| Revisión publicada | `gcloud run services describe hotel-mcp-web --region=europe-west1` | imagen `web:v4-txblv-11` al 100 % |
| Web sana | `GET …/health/ready` | `READY` con postgres, redis y `polygonRPC` UP |
| Worker al día | `GET …-worker-…/health` | `ok`, `lag 0`, `emailDegraded=false`, `burn.scheduler=enabled` |
| Cadena y contratos | `cast chain-id --rpc-url https://vm-blockchain.tailb951ba.ts.net` | `31337` (`eth_chainId` = `0x7a69`); `HotelNights` bloque 6803, `NightAuction` 6812 |
| Rollback | `update-traffic --to-revisions=<anterior>=100` | vuelve la revisión anterior |

---

# 12 · Deuda técnica y mejoras futuras

| Deuda declarada | Evidencia | Impacto |
|---|---|---|
| Cron de dumps de BD a bucket sin confirmar | `09-entorno-txbarlovento.md` §1.4.1 | Sin backup gestionado tras salir de Cloud SQL |
| `db/schema.sql` legado de 6 tablas frente a 61 del migrador | `architecture-guardian.test.ts:152-163` | Divergencia documental (paridad vigilada por test) |
| Dos filas de checkpoint por capitalización | `DESPLIEGUE_INICIAL.md` §5.3 | Limpieza pendiente, sin efecto funcional |
| Endpoint de quema sin TOTP ni auditoría nominal | `api/admin/expired/burn/route.ts` | Sin traza de quién ordena una quema |
| JWT `HS256` mientras el SRS describe `RS256` | `ADR-04`, `.env.example` | Deuda declarada, no rompe el sistema |
| Rate limit y presupuesto del asistente en memoria | `api/assistant/route.ts:31-44` | Solo válido en instancia única |
| Ventas y reventa de prueba a 0 | `DESPLIEGUE_INICIAL.md` §6 | Flujo secundario sin evidencia E2E en producción |
| Subastas sin manual y sin datos sembrados | `09-entorno-txbarlovento.md` §3.6.1 | CU-48 operativo pero no documentado |

```mermaid
flowchart LR
  A["Corto plazo<br/>cron de dumps + limpieza de checkpoints"] --> B["Medio plazo<br/>RS256, auditoría de quema,<br/>rate limit en Redis"]
  B --> C["Largo plazo<br/>failover multi-RPC,<br/>cadena productiva y backups gestionados"]
```

- **Custodia:** cuatro claves on-chain (admin, burner, reception, minter-relayer); rotarlas y vigilar saldo es operación recurrente, no un cierre.
- **Cadena:** 31337 es un piloto declarado; como el código solo conoce `anvilChain`, migrar de red es configuración + redespliegue (ADR-22), no refactor.

## Anexo · Pendientes detectados

1. **Backup automático de `hotel_nft`**: cron de dumps a bucket sin confirmar (`09-entorno-txbarlovento.md` §1.4.1); periodicidad y bucket `[PENDIENTE DE DEFINIR EN REPOSITORIO]`.
2. **Ventas y reventa de prueba**: 0 registradas; faltan cuentas de huésped con clave propia en `inject-data.ts` (`DESPLIEGUE_INICIAL.md` §6).
3. **Manual de subastas**: `/admin/subastas` (CU-48) sin manual ni datos sembrados.
4. **Auditoría de quemas**: no hay tabla de auditoría ni segundo factor en `POST /api/admin/expired/burn` (`INFORME_OPTIMIZACION_V6.md`).
5. **Secretos en claro**: `DESPLIEGUE_INICIAL.md` contiene credenciales y debe rotarse tras la entrega (decisión del responsable).
6. **SMTP**: `reservas@demomailtrap.co` solo entrega al buzón dueño de Mailtrap hasta verificar el dominio del hotel.
7. **Asistente**: rate limit y presupuesto en memoria; en multi-instancia exigen almacén compartido (Redis/Upstash).
8. **Monitor**: `[PENDIENTE DE DEFINIR EN REPOSITORIO]` la URL pública del worker pool (no expone HTTP) y su panel de métricas.
9. **Datos no fijados**: `[PENDIENTE DE DEFINIR EN REPOSITORIO]` la versión exacta de OpenZeppelin (no consta en los manifiestos leídos) y el coste real del gateway LLM (los 5 USD/mes son estimación en memoria; manda la facturación de GCP).
