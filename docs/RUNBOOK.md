# Runbook de operación — Hotel Marina del Sol (RNF-21)

> Guía operativa por componente: despliegue, arranque, observabilidad, incidencias y rotación de
> secretos. Complementa `DISENO-TECNICO.md` (arquitectura/ADRs) y `PLAN-DE-PRUEBAS.md` (aceptación).
> Audiencia: operador/responsable de release. Todo comando asume la raíz del monorepo salvo nota.

## 0. Mapa de componentes

| Componente | Paquete | Responsabilidad | Estado healthy |
| --- | --- | --- | --- |
| Contrato | `packages/contracts` (`HotelNights`, `Faucet`) | Verdad on-chain: mint/venta/reventa/royalty/roles | Desplegado, `owner()` aceptado, no `paused` |
| Web | `apps/web` (Next.js) | Catálogo, compra, «Mis noches», back-office, asistente | `next start` responde; catálogo renderiza |
| Worker | `apps/worker` (Node+SQLite) | Email de venta idempotente + agregados/histórico desde eventos | `/health` 200, `aggregateLag` bajo |
| MCP | `apps/mcp` | Tools de solo lectura + `buildPurchaseTx` para el asistente | `/health` 200 (sondea RPC) |
| Monitor | `apps/monitor` | Sondea `/health` del worker, alerta down/lag | proceso vivo, sin alertas activas |

La **fuente única** de ABI/direcciones/bloque de despliegue es `packages/shared` (`deployments/<chainId>.json`);
toda app lo consume. Nunca codifiques direcciones a mano fuera de ese registro / de las `NEXT_PUBLIC_*`.

---

## 1. Despliegue del contrato (ADR-06, despliegue en 2 pasos)

### 1.1 Variables requeridas (vía secret manager / CI, nunca en git)
- `DEPLOYER_PRIVATE_KEY` — EOA que despliega (se revoca al final).
- `ADMIN_ADDRESS` — admin definitivo (Safe/multisig en producción) que recibe los 6 roles.
- `TREASURY_ADDRESS` — receptora de ingresos/royalties. **Debe poder recibir ETH** (la primaria hace push a treasury).
- `ROYALTY_BPS` — opcional, por defecto `1000` (10 %).
- Faucet (dev/test, ADR-13): `DEPLOY_FAUCET` (default `true`; **en producción `false`**), `FAUCET_AMOUNT`
  (0.5 ETH), `FAUCET_COOLDOWN` (0), `FAUCET_LOW_THRESHOLD` (`amount*10`), `FAUCET_FUNDING` (100 ETH).

### 1.2 Procedimiento
```bash
cd packages/contracts
forge script script/Deploy.s.sol:Deploy --rpc-url "$RPC_URL" --broadcast
# Sincroniza dirección + abiHash + bloque + faucet al registro compartido:
pnpm tsx scripts/sync-deployment.ts   # escribe packages/shared/deployments/<chainId>.json
```

### 1.3 Paso 2 OBLIGATORIO — aceptar la ownership (Ownable2Step)
El deploy **no queda completo** hasta que el admin/Safe llame `acceptOwnership()`. Hasta entonces
`owner()` sigue siendo el EOA (ya **sin** `DEFAULT_ADMIN_ROLE`: no gobierna la lógica de negocio,
que va por roles). Desde el Safe:
```
HotelNights.acceptOwnership()   # owner() pasa a ser ADMIN_ADDRESS → despliegue completo
```
**Verificación post-deploy:**
- `owner()` == `ADMIN_ADDRESS`.
- `hasRole(DEFAULT_ADMIN_ROLE, deployer)` == `false`; los 6 roles en `ADMIN_ADDRESS`.
- `paused()` == `false`; `royaltyInfo` devuelve `TREASURY`/bps esperados.
- `TREASURY_ADDRESS` confirmada como receptora capaz de recibir ETH (ver §5, incidencia treasury hostil).

### 1.4 Separación de poderes (Decisión 20)
Los fondos se retiran con **`TREASURER_ROLE`** (`withdraw()`), distinto de `DEFAULT_ADMIN_ROLE`
(gestión de roles). Asigna `TREASURER_ROLE` a la cuenta/Safe de tesorería, no al admin de roles.

### 1.5 Despliegue y aceptación en Besu (FASE 5, T5.1)
Red de aceptación: **Besu 81234** — RPC vigente **`https://besu.alumnos.codecrypto.academy`**
(anteriores: `besu1`/`besu2.proyectos.codecrypto.academy`). Moneda **CC** (18 decimales).
Particularidades frente a Anvil:
- **Gas:** `baseFeePerGas = 0`, `eth_gasPrice = 1000 wei` (mín. > 0). Despliega con `forge script
  … --broadcast --slow --legacy` (legacy usa el `gasPrice` de la red; coste despreciable).
- **Firma:** Besu **no soporta `eth_sendTransaction`** (sin cuentas desbloqueadas). Toda escritura
  es una tx **firmada en cliente** + `eth_sendRawTransaction` (forge/viem/MetaMask lo hacen ya).
  → El E2E `e2e-wallet-buy.mjs` soporta este modo con `BUYER_PK` (firma local viem + raw tx, el
  mismo flujo que MetaMask): **TC-ACC-001 automatizado en Besu por la UI completa** (PASS
  2026-06-11, tx `0x24aea781…c994cf80`: conectar→revisar→firmar→recibo→`ownerOf`). Sin `BUYER_PK`
  conserva el modo Anvil (cuenta desbloqueada).
  → **TC-ACC-002 PASS (2026-06-11, manual):** MetaMask real **añadió la red 81234** vía el
  onboarding de la web (flujo 4902) y **firmó la compra** (tx `0x8ced18fa…73c9ac`, tipo 2 con
  `maxFeePerGas=1000 wei` — MetaMask propone comisión válida en `baseFee=0` sin ajuste manual;
  `status=1`, `ownerOf`→comprador). Herramienta del operador:
  `node apps/web/scripts/launch-metamask.mjs` (Chromium + extensión MetaMask descargada en
  `/tmp/metamask/ext`, perfil persistente).
- **Aceptación medida** (`packages/contracts/scripts/measure-besu.mjs`, RNF-22):
  `TC-ACC-010` bloque P50/P95 = 2 s (≤3/≤6) · `TC-ACC-011` RPC P95 ≈ 44 ms (≤400) ·
  `TC-ACC-012` 0 eventos perdidos.
- **Cuentas:** la red usa la **mnemónica estándar de Anvil/Hardhat** ya financiada (deployer/admin/
  treasury/compradores con saldo). El despliegue funciona con las mismas claves que en local.
- **Procedimiento:** idéntico a §1.2–§1.4 con `RPC_URL` de Besu + `--legacy`; `acceptOwnership()`
  desde el admin; `sync` escribe `deployments/81234.json`. Apps a Besu vía env `NEXT_PUBLIC_NETWORK=besu`
  (web) y `RPC_URL`/`CONTRACT_ADDRESS`/`DEPLOYMENT_BLOCK`/`CHAIN_ID=81234` (worker/mcp).

#### 1.5.1 Ejecución vigente (C3 · 2026-10-13)

| Elemento | Valor |
|---|---|
| RPC | `https://besu.alumnos.codecrypto.academy` · cliente `besu/v24.12.0` |
| `HotelNights` | **`0x676F5F71DAE1C83Dc31775E4c61212bC9e799d9C`** (bloque 5496805, redeploy C1 2026-10-13) · anterior D-06: `0xea2e…6eb73` (bloque 5491483) |
| `HotelOperations` | `0x222d74f33b0d07687a769a44399e2272a4cb9ffe` (bloque 5491513) |
| Owner / treasury | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` (roles verificados on-chain) |
| Faucet | **el de Codecrypto** (no se despliega `Faucet.sol`) |
| Aceptación | `TC-ACC-010` P50/P95 = 2 s · `TC-ACC-011` RPC P95 = 10,5 ms · `TC-ACC-012` 3/3 eventos, 0 perdidos · `TC-ACC-001` compra firmada `status=1`, `ownerOf`→comprador, `Sale(PRIMARY)` — **todo PASS** |
| Evidencia | `RepoTecnico/evidencias/aceptacion-besu-81234-2026-10-13.json` |

**Incidencia del nodo — `BESU-ESTIMATE-PASTDATE`.** `eth_estimateGas` de `mint()` revierte `PastDate`
aunque `eth_call` (bloque `latest`) y la transacción minada funcionan con la misma fecha futura: el
estimador evalúa con un reloj/estado distinto del último bloque. **Acción:** enviar con `--gas-limit`
explícito (se usó `400000`); todas las txs se minaron con `status 1`. No afecta a la web (estima el
navegador). **Pendiente:** reportar a Codecrypto.

**Un solo registro por `chainId`.** Anvil local y Besu comparten `81234`, así que
`packages/shared/deployments/81234.json` es único: tras desplegar en Besu apunta a Besu. Para volver al
contrato local hay que re-desplegar en Anvil y re-sincronizar. Producción (GCP, `31337`) no se ve
afectada.

#### 1.5.2 Redespliegue de C1 — royalty configurable (ventana acordada)

El contrato es **inmutable** (ADR-22): el royalty configurable (RF-08 · C1, ADR-27) exige desplegar una
dirección nueva y **re-sembrar**. Procedimiento de la ventana:

```bash
export PATH=$HOME/.foundry/bin:$PATH
export DEPLOYER_PRIVATE_KEY=<owner>
export ROYALTY_ADMIN_ADDRESS=<owner|wallet-dedicada>   # por defecto, el admin

# 1) Contrato nuevo + bootstrap de los 7 roles (incluye ROYALTY_ADMIN_ROLE)
forge script script/Deploy.s.sol:Deploy --rpc-url "$RPC_URL" --broadcast --slow --legacy --with-gas-price 1000
pnpm --filter @hotel/contracts sync

# 2) Re-minteo del catálogo y registro de habitaciones (el estado anterior NO migra)
#    → reactivar el panel /admin/mint o el script de siembra del entorno

# 3) Regenerar ABI y redesplegar web + MCP con la dirección nueva
pnpm --filter @hotel/contracts gen:abi
pnpm --filter @hotel/shared build
# web/mcp: actualizar CONTRACT_ADDRESS / NEXT_PUBLIC_CONTRACT_ADDRESS y desplegar
```

Comprobaciones tras la ventana:

| Comprobación | Cómo |
|---|---|
| Los 7 roles están concedidos | `cast call <nuevo> "hasRole(bytes32,address)(bool)" $(cast keccak ROYALTY_ADMIN_ROLE) <admin>` |
| Valores iniciales | `cast call <nuevo> "royaltyBpsOf(string)(uint96)" suite` → `1000` |
| El setter exige el rol | Llamada desde una cuenta sin rol → `AccessControlUnauthorizedAccount` |
| Tope 0–2000 | `setRoyaltyBps("suite", 2001)` → `InvalidRoyaltyBps` |
| El panel ya edita | `/admin/royalty` muestra el formulario (antes: aviso de contrato antiguo) |
| Nadie perdió firmas | La web y el MCP apuntan a la dirección nueva; el asistente sigue operativo |

#### 1.5.3 Despliegue de la subasta (C2 · RF-13)

La subasta es un contrato **nuevo** (`NightAuction`) más un **gancho** en el contrato de noches
(`AUCTION_ROLE` + `settleAuction`, ADR-28). Es decir: **la ventana incluye las dos cosas** — se
despliega `HotelNights` (con el gancho) y `NightAuction`, y se concede el rol al contrato de subastas.

**Paso 0 — preflight (solo lectura).** Antes de tocar nada:

```bash
bash infra/gcp/preflight-auction-window.sh
```

Comprueba la red y el `chainId`, si el `HotelNights` desplegado **ya** tiene `AUCTION_ROLE`
(ventana «solo subasta») o si hay que desplegar uno nuevo, si existe registro de subasta y qué
revisiones de Cloud Run sirven hoy (rollback). No firma ni modifica nada.


```bash
export PATH=$HOME/.foundry/bin:$PATH
export DEPLOYER_PRIVATE_KEY=<owner-con-DEFAULT_ADMIN>
export RPC_URL=<rpc>            # Besu: --legacy --with-gas-price 1000

# 1) Contrato de noches con el gancho (si no se hizo ya en esta ventana)
forge script script/Deploy.s.sol:Deploy --rpc-url "$RPC_URL" --broadcast --slow --legacy --with-gas-price 1000
export CONTRACT_ADDRESS=$(node -e "console.log(require('./deployments/latest.json').address)")

# 2) Subasta + AUCTION_ROLE al contrato + registro crudo
AUCTION_ADMIN_ADDRESS=<owner|multisig> \
  forge script script/DeployAuction.s.sol:DeployAuction --rpc-url "$RPC_URL" --broadcast --slow --legacy --with-gas-price 1000
pnpm --filter @hotel/contracts sync

# 3) La web recibe las dos direcciones desde el build: `f8-build-images.sh` lee
#    `deployments/<chain>-auction.json` (lo escribe `DeployAuction`) y lo inyecta como
#    NEXT_PUBLIC_AUCTION_ADDRESS / NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK. Sin ese fichero la web
#    arranca SIN subasta configurada y `/subastas` lo dice (no apunta a un contrato inexistente).
```

Comprobaciones tras la ventana:

| Comprobación | Cómo |
|---|---|
| `AUCTION_ROLE` es del **contrato** | `cast call <noches> "hasRole(bytes32,address)(bool)" $(cast keccak AUCTION_ROLE) <subasta>` → `true` |
| El rol no está en wallets | La misma llamada con el owner → `false` |
| La subasta apunta a las noches | `cast call <subasta> "hotel()(address)"` → dirección de `HotelNights` |
| Constantes de la mecánica | `MIN_DURATION` 3600 · `MAX_DURATION` 1209600 · `ANTI_SNIPE_WINDOW` 300 · `MIN_BID_INCREMENT_BPS` 500 |
| Alta de una noche del hotel | `createAuction(<token suite futura>, reserva, inicio, cierre)` con una cuenta con `AUCTION_ADMIN_ROLE` |
| La venta se cierra como primaria | Tras `settle`, `soldOnce(tokenId)` = `true` y el ganador **puede** `list` y `markCheckedIn` |
| La vista pública la ve | `/subastas` muestra la tarjeta con cuenta atrás y puja mínima |
| Nadie perdió firmas | Compra, reventa y back-office siguen contra `contractAddress` (la subasta no es un segundo destino de compra) |

---

## 2. Despliegue de las apps (por entorno, vía `NEXT_PUBLIC_*` / env)

| Variable | Componente | Nota |
| --- | --- | --- |
| `NEXT_PUBLIC_CHAIN_ID`, `NEXT_PUBLIC_RPC_URL` | web | cadena activa |
| `NEXT_PUBLIC_CONTRACT_ADDRESS`, `NEXT_PUBLIC_DEPLOYMENT_BLOCK` | web | del registro `deployments/<chainId>.json` |
| `NEXT_PUBLIC_FAUCET_ADDRESS` | web | **solo dev/test**; sin ella, toda la UI de faucet queda oculta |
| `NEXT_PUBLIC_BLOCK_EXPLORER_URL`/`_NAME` | web | opcional; sin él, el recibo degrada a hash+copiar |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | web (**build**) | opcional; sin él, WalletConnect no se ofrece (ADR-29). Se pasa al build como `WALLETCONNECT_PROJECT_ID` |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `MCP_BASE_URL` | web (server) | **solo servidor**; nunca expuesta al cliente |
| `MCP_SHARED_SECRET` | web↔mcp | secreto compartido del gateway |
| `RPC_URL`, `CONTRACT_ADDRESS`, `DEPLOYMENT_BLOCK`, SMTP/secret email | worker | checkpoint en SQLite |
| `MCP_HOST` (default `127.0.0.1`), allowlist anti DNS-rebinding | mcp | no abrir a `0.0.0.0` sin allowlist |

Orden recomendado: contrato → sync deployment → worker (que ya indexa desde el bloque) → mcp → web → monitor.

### 2.0 WalletConnect v2 (RF-11 · C0, ADR-29)

WalletConnect **solo existe en el bundle si el build recibe el `projectId`**. Sin él, la app ofrece
solo billeteras inyectadas (EIP-6963) y Coinbase: no es un fallo, es la degradación prevista.

1. Crear el proyecto en <https://cloud.reown.com> y registrar el **dominio del sitio** (el mismo de
   `NEXT_PUBLIC_SITE_URL`).
2. Construir el web con el identificador del entorno (no es un secreto; **no** se versiona):

```bash
WALLETCONNECT_PROJECT_ID=<projectId> GCP_IMAGE_TAG=<tag> \
  bash infra/gcp/f8-build-images.sh --only=web --execute
GCP_IMAGE_TAG=<tag> bash infra/gcp/70-deploy-apps.sh --only=web --canary
```

3. Verificar en el canario: el selector de cartera muestra **WalletConnect**, el modal pinta el **QR**
   y un móvil puede emparejar. El móvil debe aceptar la red **81234** (la app ofrece añadirla, TC-E2E-060).
4. Promocionar el canario. **Rollback**: reconstruir sin `WALLETCONNECT_PROJECT_ID` (o con el build
   anterior) y desplegar; el conector desaparece.

> El `projectId` es una variable **de build**, no de runtime: cambiarlo o rotarlo exige recompilar la
> imagen de la web. No afecta a los demás servicios.

**Estado:** el 2026-10-17 se construyó `web:v64` con el `projectId` del proyecto de WalletConnect Cloud
(revisión `hotel-mcp-web-00122-lal`), así que producción **ya ofrece WalletConnect**. Falta la
aceptación en móvil real (TC-ACC-003).

### 2.1 Imágenes en IPFS (ADR-12, Decisión 13)
Los 3 CIDs de `IMAGE_CIDS` (`packages/shared/src/domain/ipfs.ts`) están **pineados** (2026-06-11)
en un nodo **Kubo** del host del demo (`brew services start ipfs`; pins en `~/.ipfs`) y su
resolución por gateway está verificada (`https://ipfs.io/ipfs/<cid>` → 200, sha256 == SVG del
repo). Re-pinear desde el repo (los CIDs son deterministas, no cambian):
```
cd apps/web/public/images && for f in simple doble suite; do
  ipfs add --raw-leaves --cid-version=1 "$f.svg"; done
```
**Pendiente de ops:** pinning **gestionado con redundancia** (Pinata) cuando haya credenciales —
`PINATA_JWT=… pnpm --filter @hotel/contracts pin:images <simple> <doble> <suite>` sube los mismos
bytes sin alterar los CIDs. Mientras tanto el único provider es el nodo local: si se apaga, los
gateways solo sirven de su caché. La web NO depende de esto en runtime (sirve por host/CDN).

---

## 3. Faucet (dev/test, RF-21 / CU-PR-01 — NUNCA en producción)
- Se despliega y financia en el mismo broadcast (`Deploy.s.sol`, `DEPLOY_FAUCET=true`).
- Recarga manual: enviar ETH a la dirección del faucet o `faucet.fund{value: x}()`.
- Saldo bajo: `lowBalance()` == `true` cuando `balance < lowThreshold`; la web muestra «sin fondos» y
  el operador debe recargar. Drenar sobrante: `drain(address payable)` (solo owner = EOA desplegador).
- Cooldown por wallet: `availableAt(account)`; el revert `FaucetCooldownActive(account, availableAt)`
  se decodifica en la web a «disponible a las HH:MM».

---

## 4. Observabilidad y alertas

### 4.1 Worker `/health` (RF-10/RNF-17)
- 200 = healthy. Vigila `aggregateLag` (distancia entre el último bloque indexado y la cabeza):
  un lag creciente indica RPC lento/caído o el indexador parado.
- El checkpoint SQLite **solo avanza tras entregar el email** (idempotencia por `txHash:logIndex`):
  un email no entregado **no** salta la venta (se reintenta). No borres el SQLite sin entender el catch-up.

### 4.2 Monitor (TC-NF-020)
- Sondea `/health`, alerta `down`/`lag` con deduplicación. Si alerta: revisa RPC, después el worker.

### 4.3 MCP `/health`
- Sondea el RPC; 503 = RPC inalcanzable → el asistente degrada a «assistant-unavailable» (no inventa datos).

### 4.4 Rendimiento (RNF-11, no bloqueante)
- Job CI **nightly** `perf-nightly` (`measure-perf.mjs`) como indicador informativo (artifact, no gate).
- Lanzable a mano: `workflow_dispatch` (GitHub) / «Run pipeline» sobre el schedule (GitLab).

---

## 5. Incidencias comunes (síntoma → causa → acción)

| Síntoma | Causa probable | Acción |
| --- | --- | --- |
| Catálogo vacío / «degradado» | RPC caído o `DEPLOYMENT_BLOCK` mal | Verifica `NEXT_PUBLIC_RPC_URL` y el registro; el front degrada honestamente, no peta |
| `aggregateLag` alto | RPC lento o worker parado | Revisa logs del worker y salud del RPC; el catch-up reanuda solo al volver |
| Compra primaria revierte siempre | `TREASURY` no acepta ETH (receiver hostil) | Cambiar `setTreasury` a una dirección que acepte ETH (defecto #3 de la revisión) |
| `withdraw` revierte `AccessControlUnauthorizedAccount` | La cuenta no tiene `TREASURER_ROLE` | Conceder `TREASURER_ROLE` desde el admin (CU-15/Dec. 20) |
| Back-office no carga paneles | Sin sesión SIWE válida | Login SIWE; el layout RSC gatea en servidor (no es bug) |
| Asistente «no disponible» | RPC/MCP/LLM inalcanzables | Revisa MCP `/health`, `MCP_BASE_URL`, `ANTHROPIC_API_KEY` |
| Cambio de red falla (4902) | La red no está añadida en la wallet | La web pide aprobar añadir la red; si falla, añadir manualmente (CU-17/RF-04) |
| Catálogo ofrece noches que no existen en la cadena (o `rooms` no coincide con el registro on-chain) | Índice heredado de un redeploy/red anterior, o maestro sin sembrar | Ejecuta el job **`hotel-mcp-reconcile-rooms`** (modo seco; revisa `pendingSeedRooms`/`stale`/`roomIssues` y luego repite con `--apply`). Guía: `Viejo/RepoTecnico/despliegue_gcp.md` §88 |

### 5.1 Emergencia (CU-14)
- `pause()` (rol `PAUSER_ROLE`) detiene las operaciones mutables; **las lecturas siguen** (catálogo/histórico/claim de pull payments). `unpause()` para reanudar.

### 5.2 Reconciliación habitaciones ↔ cadena (2026-10-18)
El job `hotel-mcp-reconcile-rooms` (Cloud Run, VPC + Cloud SQL, imagen `worker:v66`) audita y alinea:

1. **Maestro**: siembra en `rooms` las habitaciones del maestro canónico que falten, en `DRAFT`.
2. **Índice**: purga de `nfts`/`listings`/`sale_events`/`worker_sale_history` las filas cuyo `tokenId`
   no exista en el contrato vigente (filas heredadas de otra cadena/contrato).
3. **Auditoría** (no corrige): habitación registrada on-chain ↔ fila en `rooms` y tipo; habitación
   publicada sin registro; archivada que siga registrada.

```bash
# Modo seco (informe REPORT en los logs) y ejecución
gcloud run jobs execute hotel-mcp-reconcile-rooms --region=europe-west1 --wait
gcloud run jobs update hotel-mcp-reconcile-rooms --region=europe-west1 \
  --args='--filter,@hotel/shared,exec,node,--import,tsx,scripts/reconcile-rooms.ts,--apply'
gcloud run jobs execute hotel-mcp-reconcile-rooms --region=europe-west1 --wait
```

> Hacer siempre un **export SQL previo** (`gcloud sql export sql hotel-mcp-pg
> gs://hotel-mcp-backups/<nombre>.sql --database=hotel_nft`). El modo seco es el defecto: la purga
> solo ocurre con `--apply`.

---

## 6. Rotación de secretos
- **`ANTHROPIC_API_KEY`**: vive solo server-side (`.env.local`, gitignored). Rótala/revócala desde la
  consola de Anthropic ante cualquier exposición; nunca la pegues en chat, logs ni cliente.
- **`DEPLOYER_PRIVATE_KEY`**: efímera; se revoca el `DEFAULT_ADMIN` del EOA al desplegar. No reutilizar.
- **`MCP_SHARED_SECRET`** / secretos SMTP: rotar vía secret manager; redeploy de los componentes afectados.
- Cookies de sesión SIWE: HMAC server-side, `secure` en producción.

---

## 7. Checklist de release (resumen)
- [ ] `forge test` verde; `slither` sin findings `high` (gate CI, TC-NF-050).
- [ ] Deploy + `sync-deployment` + **`acceptOwnership()`** confirmado (§1.3).
- [ ] `DEPLOY_FAUCET=false` en producción; `NEXT_PUBLIC_FAUCET_ADDRESS` sin definir.
- [ ] `TREASURY` capaz de recibir ETH; `TREASURER_ROLE` asignado a tesorería.
- [ ] Apps desplegadas con env por entorno; worker indexando; monitor activo.
- [ ] `ANTHROPIC_API_KEY` solo server-side y rotada si hubo exposición.
- [x] Aceptación en Besu **completa**: `TC-ACC-010/011/012` PASS + `TC-ACC-001` PASS automatizado
      por la UI (`e2e-wallet-buy.mjs` con `BUYER_PK`, firma cliente) + `TC-ACC-002` PASS manual
      (MetaMask real: add-network 4902 + firma, 2026-06-11). Ver §1.5.
