# Informe Final de Entrega — Hotel Marina del Sol

> **Paquete documental:** `@informeFinal` · **Serial:** `20261120` · **Release:** `v4-txblv-11` · **Fecha:** 2026-11-20

> **Proyecto**: `hotel-room-mcp-trazable` · **Release**: `v4-txblv-11` · **Fecha**: 2026-11-20 · **Rama**: `Hotel-DSH-GCP-v3`
> **Base de código**: commit `aa0be7c` + cambios de despliegue sin confirmar · **Entorno**: GCP `plataforma-txbarlovento`
> (nº `173076294289`, `europe-west1`) · cadena Anvil `chainId 31337`
>
> **Fuentes**: `RepoTecnico/DESPLIEGUE_INICIAL.md` (estado real del redespliegue 2026-11-19/20), `RepoTecnico/BaseOperaciones/*.md`,
> `RepoTecnico/Manuales/04-Despliegue/09-entorno-txbarlovento.md`, `RepoTecnico/entornos_globales.md`, `docs/CASOS-DE-USO.md`,
> `docs/PRD.md`, `README.md`, `.env.example`, `packages/shared/src/db/migrator.ts`, `packages/contracts/src/**`,
> `packages/contracts/scripts/inject-data.ts`, `packages/shared/deployments/31337.json`, `RepoPrueba/06_estado_ejecucion.md`,
> `RepoPrueba/05_informe_anomalias.md`. **Verificación propia**: consultas `cast` contra `https://vm-blockchain.tailb951ba.ts.net`
> (bloque `44372`, 2026-11-20) y `forge test` ejecutado en esta sesión.
> **Confidencialidad**: las contraseñas, semillas TOTP y códigos de rescate **no se reproducen**; viven en
> `RepoTecnico/DESPLIEGUE_INICIAL.md` §4 (documento sensible, a rotar tras la entrega).

---

## 1. Datos técnicos de desarrollo y despliegue

### 1.1 Stack real y versiones (de los `package.json`)

| Capa | Componente | Versión | Fuente |
|---|---|---|---|
| Runtime | Node.js | `>=24` (`.nvmrc` = `24`) | `package.json` (engines) |
| Gestor | pnpm | `10.32.1` | `package.json` (`packageManager`) |
| Monorepo | Turborepo / TypeScript | `^2.3.3` / `^5.7.2` | raíz |
| Web | Next.js App Router / React | `^14.2.20` / `^18.3.1` | `apps/web/package.json` |
| Web | wagmi / viem / react-query | `^2.14.6` / `^2.21.55` / `^5.62.7` | `apps/web/package.json` |
| Web | next-intl · Tailwind · recharts | `^3.26.3` · `^3.4.17` · `^3.10.1` | `apps/web/package.json` |
| Web | `ai` · `@anthropic-ai/sdk` · SDK MCP | `^7.0.130` · `^0.100.1` · `^1.29.0` | `apps/web/package.json` |
| Worker | `pg` · `nodemailer` · `pino` | `^8.23.0` · `^6.9.16` · `^9.5.0` | `apps/worker/package.json` |
| MCP | SDK MCP · `zod` | `^1.0.4` · `^3.24.1` | `apps/mcp/package.json` |
| Monitor | `nodemailer` · `pino` | `^6.9.16` · `^9.5.0` | `apps/monitor/package.json` |
| Shared | `pg` · `bcryptjs` · `bullmq` · `ioredis` · `jose` · `otplib` | `^8.23.0` · `^3.0.3` · `^6.3.4` · `^6.0.0` · `^6.2.12` · `^13.5.0` | `packages/shared/package.json` |
| Contratos | Foundry `forge` | `1.9.0` | `forge --version` |
| Contratos | Solidity / EVM / optimizador | `0.8.24` · `cancun` · 200 runs | `packages/contracts/foundry.toml` |
| Contratos | OpenZeppelin / forge-std | `v5.1.0` / `v1.9.4` (submódulos) | `packages/contracts/lib/**` |
| Contratos | Fuzz / invariantes | 256 runs · 256 × 32 | `packages/contracts/foundry.toml` |
| BD | PostgreSQL | **18** (contenedor `hotel-postgres`) | `DESPLIEGUE_INICIAL.md` §5.1 |
| Caché/colas | Redis | **7.0.15** (VM `hotel-mcp-redis`) | `entornos_globales.md` §1.5 |

> El runtime **local** mide `v22.23.4`, por debajo del `>=24` de `engines`: misma desviación ya declarada en
> `RepoTecnico/informe_pruebas_fase4.md` §0 ("aviso de engine, sin efecto en los resultados").

### 1.2 Coordenadas de red

| Parámetro | Valor |
|---|---|
| Red / `chainId` | Anvil global de `vm-blockchain` (`anvil.service`) · **31337** (`0x7a69`), verificado por `eth_chainId` |
| Moneda / gas | ETH 18 decimales · `baseFee` 0 ⇒ `gasPrice` ≥ 1000 wei, transacciones **legacy** |
| RPC público (navegador) | `https://vm-blockchain.tailb951ba.ts.net` (Tailscale Funnel) |
| RPC interno (Cloud Run, VPC) | `http://10.140.0.4:8546` |
| RPC interno (tailnet) | `http://100.85.239.67:8545` |
| Proxy RPC de respaldo | Cloud Run `hotel-anvil-proxy` (nginx → `10.140.0.4:8546`) |
| Bloque observado | `44372` (2026-11-20); contratos desplegados en `6803`/`6812` |
| Versión en pantalla | **Navbar de todas las suites**: `v4-txblv-12 · 20/11/2026` (release + fecha del build, embebidas en la imagen) · verificable en `GET /api/health` |
| LLM del asistente (vigente, 2026-11-20) | **NVIDIA NIM vía servidor OpenCode** · `nvidia/minimax-m3.1-flash` (**motor definitivo**) · clave en secreto `nvidia-api-key` · ~21–25 s |
| LLM alternativo (Vertex) | **Vertex AI · `gemini-3-flash-preview` en `global`** · SA `hotel-mcp-run` con `roles/aiplatform.user`, sin claves (~2,6–3,8 s) |
| Servidor OpenCode (`vm-dsh-dev:4090`) | `http://100.125.94.21:4090` (tailnet) · `http://10.140.0.3:4090` (VPC) · proveedores `nvidia` y `qwencloud` · contraseña en secreto `opcode-gateway-api-key` |
| PostgreSQL | `10.140.0.2:5433` · BD `hotel_nft` · usuario `hotel_admin` |
| Redis | `10.10.0.10:6379` (`requirepass`) |
| GCP | proyecto `plataforma-txbarlovento` (nº `173076294289`) · región `europe-west1` · VPC `hotel-mcp-vpc` / subred `hotel-mcp-euw1` (`10.10.0.0/24`) · peering `peer-plataforma` |
| Artifact Registry | `europe-west1-docker.pkg.dev/plataforma-txbarlovento/hotel-mcp` |

### 1.3 Contratos desplegados (cadena reiniciada el 2026-11-19)

| Contrato | Dirección | Bloque | Registro |
|---|---|---|---|
| `HotelNights` (ERC-721 «HMSN») | `0x3829e9ca6a17E3530233FF376F5DF3B1261373FC` | **6803** | `packages/shared/deployments/31337.json` |
| `NightAuction` (subasta inglesa) | `0x27f82c0a31FA30c827bd31d978c65e22B82D2f02` | **6812** | `packages/contracts/deployments/31337-auction.json` |
| `Faucet` (pruebas, RF-19) | **[PENDIENTE DE DEFINIR EN REPOSITORIO]** | — | no figura en el registro de la release |
| `HotelOperations` (FASE 2) | **[PENDIENTE DE DEFINIR EN REPOSITORIO]** | — | no desplegado en la cadena actual |

- `abiHash` de `HotelNights`: `0x17ba1919aaa02c8945822096b007790f6c63f844e35bfab4758edb7d56dfd6e2`;
  `deployedAt`: `2026-11-19T22:55:17.787Z`. El `abiHash` de `NightAuction` no consta
  (**[PENDIENTE DE DEFINIR EN REPOSITORIO]**).
- Cableado verificado: `NightAuction.hotel()` = `0x3829…73FC` y `hasRole(AUCTION_ROLE, NightAuction)` = `true`.
- Incoherencia de registros: `packages/contracts/deployments/31337.json` declara bloque `6801` para la misma
  dirección que el registro compartido sitúa en `6803`.

### 1.4 Servicios desplegados (Cloud Run, `europe-west1`)

| Servicio | URL | Estado verificado |
|---|---|---|
| Web | `https://hotel-mcp-web-173076294289.europe-west1.run.app` | `GET /health/ready` = **READY** (postgres, redis, RPC UP) |
| Worker | `https://hotel-mcp-worker-173076294289.europe-west1.run.app` | `/health` 200 · `min=1 max=1`, sin CPU throttling |
| MCP | `https://hotel-mcp-mcp-173076294289.europe-west1.run.app` | `/health` 200 · `min=0 max=2` · nunca firma |
| Monitor | sin URL HTTP (worker pool) | redesplegado con `monitor:v4-txblv-11` |
| pgAdmin | `https://vm-databases.tailb951ba.ts.net` | operativo (Funnel) |

- Imágenes del release: tag `v4-txblv-11` para web, worker, mcp y monitor.
- Revisiones concretas (`hotel-mcp-*-000NN-xxx`): **[PENDIENTE DE DEFINIR EN REPOSITORIO]**.
- Fecha/hora y revisión exactas del redespliegue del monitor: **[PENDIENTE DE DEFINIR EN REPOSITORIO]**.
- Egress: Direct VPC (`--network=hotel-mcp-vpc --subnet=hotel-mcp-euw1 --vpc-egress=private-ranges-only`).
- Promoción canónica: revisión canaria + **doble** `update-traffic --to-latest`; rollback por revisión anterior.

### 1.5 Puertos

`3000` web (dev) · `8787` worker HTTP (`/health`, `/aggregates`, `/history`) · `8788` MCP HTTP · `5433`
PostgreSQL · `5432` PostgreSQL compartido de `vm-databases` · `6379` Redis · `8545` Anvil (interfaz Tailscale)
· `8546` proxy TCP · `4090` gateway LLM · `2525` sumidero SMTP de desarrollo.

> `.env.example` fija `MCP_PORT=8788`; `entornos_globales.md` §4 documenta `8790` en la máquina de desarrollo
> por conflicto de puerto. El valor de despliegue es **8788**.

---

## 2. Estructura lógica y flujo de trabajo

### 2.1 Árbol de directorios comentado

```
hotel-room-mcp-trazable/
├── apps/
│   ├── web/                 Next.js App Router: tienda + back-office + recepción + asistente
│   │   ├── src/app/         76 páginas y 117 rutas de API (catalogo, reservar, reventa, subastas,
│   │   │                    mis-noches, checkin, recepcion, admin, housekeeping, mantenimiento,
│   │   │                    ama-de-llaves, terminal, historico, ayuda, health/{live,ready})
│   │   ├── src/components/  UI por dominio (buy, my-nights, admin/rooms, wallet, recepcion…)
│   │   ├── src/lib/         conectores de cartera, guardas de sesión, clientes de API
│   │   └── e2e/             Playwright (126 pruebas, escritorio + móvil) y pool de carteras
│   ├── worker/              Listener de eventos, agregados, correo, quemas y anclaje de minteo
│   │   └── src/             http-server (/health, /aggregates, /history), sale-processor,
│   │                        burn-scheduler, anchor-relayer, email-consumer, retention-scheduler
│   ├── mcp/                 Servidor MCP del contrato: lectura + buildPurchaseTx (nunca firma)
│   └── monitor/             Sondeo de /health, viveza de cadena y saldo de gas
├── packages/
│   ├── contracts/           Foundry
│   │   ├── src/             HotelNights.sol, NightAuction.sol, HotelOperations.sol, Faucet.sol,
│   │   │                    IHotelNights.sol, INightAuction.sol, libraries/{DateLib,RoomMaster}
│   │   ├── script/          Deploy.s.sol, DeployAuction.s.sol, DeployOperations.s.sol
│   │   ├── scripts/         inject-data.ts (siembra), sync-deployment.ts, seed.ts, e2e/m4…f8
│   │   ├── test/            21 ficheros → 20 suites, 202 pruebas
│   │   └── deployments/     31337.json, 31337-auction.json, latest*.json
│   ├── shared/              Fuente única: dominio, ABI, esquema BD, auth, colas, salud, red
│   │   ├── src/db/          migrator.ts (esquema completo, 61 tablas), pool.ts
│   │   ├── src/domain/      room-master, room-registry, night-state, auction, purchase-tx…
│   │   └── deployments/     31337.json (registro canónico que leen web/worker/mcp)
│   └── config/              Presets compartidos (tsconfig, eslint, tailwind)
├── docs/                    PRD, SRS, casos de uso, ADR, manuales literales, PDFs
├── RepoTecnico/             Gestión del proyecto (estado, entornos, auditorías, BaseOperaciones, Manuales)
│   ├── BaseOperaciones/     cuentas, estructura de datos, estado de la inyección, inventario
│   └── Manuales/            Manuales técnicos por tema (01…09)
├── RepoPrueba/              Batería de cartera (FASE 0–5) y resultados reales
├── RepoComplemento/         Entregables finales (este informe y sus hermanos)
├── infra/gcp/               Scripts idempotentes GCP (00…70, f8-*, gcp-env.sh)
├── scripts/                 Operación: backup, db, e2e, load-tests, planta.ts
└── .env.example             Catálogo de variables (142 claves) sin secretos
```

### 2.2 Flujo de trabajo (arquitectura de runtime)

```mermaid
flowchart LR
  U["Huésped<br/>navegador + cartera"] --> W
  O["Operador back-office<br/>usuario + contraseña + TOTP"] --> W

  subgraph "Cloud Run · europe-west1"
    W["web · Next.js 14"]
    K["worker · listener + agregados + correo"]
    M["mcp · lectura + buildPurchaseTx"]
    N["monitor · worker pool"]
  end

  subgraph "VPC plataforma-vpc"
    PG[("PostgreSQL 18<br/>10.140.0.2:5433")]
    RD[("Redis 7<br/>10.10.0.10:6379")]
    PX["proxy TCP :8546"]
  end

  AN["Anvil chainId 31337<br/>HotelNights + NightAuction"]

  W -->|SQL| PG
  W -->|"sesiones · jti · cerrojos"| RD
  W -->|RPC| PX
  W -->|"MCP_BASE_URL"| M
  M -->|"RPC (lectura)"| PX
  PX --> AN
  AN -->|"eventos Sale/Mint/Burn/CheckedIn"| K
  K -->|"SQL + colas BullMQ"| PG
  K --> RD
  K -->|SMTP| U
  N -->|"GET /health"| K
  N -->|"GET /health"| M
```

### 2.3 Secuencia crítica: compra primaria → reventa → check-in → quema

```mermaid
sequenceDiagram
    autonumber
    actor H as Huésped (wallet)
    participant WEB as web (Next.js)
    participant API as API route
    participant HK as HotelNights
    participant WK as worker
    participant DB as PostgreSQL

    H->>WEB: Abre la ficha y pulsa Comprar
    WEB->>API: POST /api/wallet/purchase-tx (tokenId)
    API->>HK: priceOf / soldOnce / listingOf
    API-->>WEB: calldata verificado + destino canónico
    WEB->>H: Firma EIP-1193 en la cartera
    H->>HK: buy(tokenId) — 100 % a tesorería
    HK-->>WK: evento Sale(PRIMARY)
    WK->>DB: sale_events + agregados + cola de correo
    WK-->>H: aviso por correo (cola única)

    Note over H,HK: Reventa con royalty ERC-2981
    H->>HK: list(tokenId, precio por encima del suelo)
    HK-->>WK: evento Listed
    H->>HK: buyResale(tokenId)
    HK->>HK: royaltyInfo (5 % simple/doble · 10 % suite)
    HK-->>H: NFT + créditos pull (claim)
    HK-->>WK: Sale(SECONDARY) + RoyaltyPaid

    Note over H,HK: Check-in en recepción
    H->>WEB: QR del resguardo (EIP-712, TTL 120 s)
    WEB->>API: POST /api/reception/checkin
    API->>HK: markCheckedIn(tokenId) con RECEPTION_ROLE

    Note over HK,WK: Quema programada (12:00 Europe/Madrid)
    WK->>HK: burnExpired(tokenIds) en lotes de hasta 50
    HK-->>WK: eventos Burn
```

Superficies: 76 páginas y 117 rutas de API en la web, worker con `/health`, `/aggregates` y `/history`, MCP con
herramientas de solo lectura y `buildPurchaseTx` (nunca firma ni custodia claves).

---

## 3. Estructura de base de datos y contratos inteligentes

### 3.1 Esquema PostgreSQL: 61 tablas

`runMigrations()` → `INITIAL_SCHEMA_SQL` de `packages/shared/src/db/migrator.ts` (1.515 líneas, idempotente,
`CREATE TABLE IF NOT EXISTS` + `ALTER … IF NOT EXISTS`, una sola sentencia). Requiere `pgcrypto`; propietario de
`public`: `hotel_admin`.

| Dominio | Tablas | Nº |
|---|---|---:|
| Núcleo NFT y mercado | `nfts`, `listings`, `sale_events`, `reviews` | 4 |
| Autenticación y operadores | `admin_users`, `admin_sessions`, `mfa_recovery_codes`, `operator_wallets`, `terminal_operators`, `on_chain_signatures`, `operator_audit_log` | 7 |
| Habitaciones y publicación | `room_types`, `rooms`, `room_images`, `room_amenities`, `room_amenity_links`, `room_space_types`, `room_spaces`, `room_publications`, `room_mint_jobs`, `room_status_history`, `room_cleaning_checklist_items` | 11 |
| Reservas y estancia | `reservations`, `reservation_nights`, `reservation_contacts`, `reservation_status_history`, `folios`, `checkin_contingency_logs`, `additional_charges`, `stay_checkouts`, `checkout_incidents` | 9 |
| Ama de llaves | `housekeeping_shifts`, `housekeeping_assignments`, `housekeeping_room_logs`, `room_cleaning_checklists`, `housekeeping_inspections`, `housekeeping_damage_charges`, `damage_charge_guest_notifications` | 7 |
| Mantenimiento | `maintenance_incidents`, `maintenance_incident_events`, `preventive_plans`, `preventive_tasks`, `maintenance_area_types`, `maintenance_areas`, `maintenance_area_tasks`, `maintenance_area_logs` | 8 |
| Suministros | `supply_items`, `supply_stock_movements`, `supply_alerts` | 3 |
| Contenido y actividades | `activities`, `activity_schedules`, `activity_bookings`, `hotel_images`, `hotel_offers` | 5 |
| Notificaciones | `email_notifications`, `push_subscriptions` | 2 |
| Índice y agregados | `worker_checkpoints`, `worker_processed_logs`, `worker_aggregate_counters`, `worker_sale_history` | 4 |
| Ajustes | `platform_settings` | 1 |
| **Total** | | **61** |

### 3.2 Relaciones y reglas estructurales

| Relación | Cardinalidad | Clave |
|---|---|---|
| `room_types` → `rooms` | 1:N | `rooms.room_type` (`ON UPDATE CASCADE`) |
| `rooms` → `room_images` / `room_publications` / `reservations` | 1:N | `room_id` |
| `rooms` → `nfts` | 1:N lógica | `nfts.room_number` + `check_in_date` (sin FK: el token nace on-chain) |
| `nfts` → `listings` / `sale_events` / `reviews` | 1:N / 1:N / 1:1 | `token_id` (`ON DELETE CASCADE`; `reviews` con `UNIQUE`) |
| `reservations` → `reservation_nights` / `folios` | 1:N | `reservation_id` |
| `admin_users` → `admin_sessions` / `mfa_recovery_codes` | 1:N | `username` |

- `nfts.token_id` enlaza BD ↔ cadena: `tokenId = habitación × 100 000 000 + AAAAMMDD`.
- `on_chain_anchored` separa las filas nacidas de un evento real de las del minteo masivo; las no ancladas
  quedan **fuera** del catálogo público (`idx_nfts_anchored`). `recovery_code` es único y estable (D-32).
- Dos estados **independientes** por habitación: publicación (`DRAFT|PUBLISHED|PAUSED|MAINTENANCE|OUT_OF_SERVICE`)
  y operativo (`CLEAN|DIRTY|OCCUPIED|PENDING_CLEANING`); `PUBLISHED` exige `description_es`.
- Borrado lógico (`rooms.archived_at`), nunca físico (D-8).

### 3.3 Catálogo sembrado por el migrador

`room_types` (3: SIMPLE/DOBLE con 500 bps, SUITE con 1000) · `room_amenities` (8) · `room_space_types` (6) ·
`room_cleaning_checklist_items` (6, cinco obligatorios) · `maintenance_area_types` (10, cuatro críticos) ·
`supply_items` (4) · `platform_settings` (`mint_window_days = 90`). Todas con `ON CONFLICT … DO NOTHING`.

### 3.4 `HotelNights` — modelo de estado y funciones

ERC-721 + ERC-2981 + AccessControl + Pausable + ReentrancyGuard + Ownable2Step (informativo), Solidity `0.8.24`,
EVM `cancun` (usa *transient storage* EIP-1153).

**Estado**: `treasury` · `minListingPrice` (0,01 ETH) · `_price[tokenId]` · `_soldOnce[tokenId]` (ya tuvo venta
primaria) · `_checkedIn[tokenId]` (ancla irreversible anti-doble-uso) · `_roomRegistered[room]` /
`_roomTypeName[room]` / `_publicationHash[room]` (registro dinámico: la BD es la fuente) · `_listings[tokenId]`
· `_pending[account]` + `_totalPending` (*pull payments* y su invariante contable).

| Rol | Quién lo ejerce | Habilita |
|---|---|---|
| `DEFAULT_ADMIN_ROLE` | administración del hotel | `registerRoom`, `updateRoomType`, `publishRoom`, `setTreasury`, `setMinListingPrice`, gestión de roles |
| `MINTER_ROLE` | back-office | `mint` |
| `RECEPTION_ROLE` | hot-wallet de recepción | `markCheckedIn` |
| `PAUSER_ROLE` | operación | `pause` / `unpause` |
| `BURNER_ROLE` | bot de quema | `burnExpired` |
| `TREASURER_ROLE` | tesorería | `withdraw` (solo saldo residual) |
| `ROYALTY_ADMIN_ROLE` | administración | `setRoyaltyBps` (0–2000 bps) |
| `AUCTION_ROLE` | **el contrato `NightAuction`**, nunca una wallet | `settleAuction` |

| Función | Restricción | Efecto |
|---|---|---|
| `mint(room, date, price, uri)` | `MINTER_ROLE`, no pausado | exige habitación registrada y fecha futura; acuña a `treasury` |
| `buy(tokenId)` | público, `payable`, `nonReentrant` | venta primaria por precio exacto; 100 % a tesorería; marca `_soldOnce` |
| `buyResale(tokenId)` | público, `payable` | royalty vía `royaltyInfo`; créditos *pull* al vendedor y a tesorería |
| `list` / `unlist` | propietario | exige `_soldOnce`, no consumida, no caducada, precio ≥ suelo |
| `markCheckedIn(tokenId)` | `RECEPTION_ROLE` | exige venta previa; consume la noche de forma irreversible |
| `settleAuction(tokenId, winner, price)` | `AUCTION_ROLE` | cierra la subasta como venta primaria (no mueve ETH) |
| `burnExpired(uint256[])` | `BURNER_ROLE` | lote ≤ 50; solo no vendidas y caducadas |
| `claim()` | público | retira el saldo pendiente del llamante |
| `setMinListingPrice`, `setTreasury`, `setRoyaltyBps`, `pause`, `unpause`, `withdraw`, `registerRoom`, `updateRoomType`, `publishRoom` | por rol | administración y emergencia |
| `royaltyInfo`, `priceOf`, `soldOnce`, `isCheckedIn`, `isExpired`, `listingOf`, `pendingWithdrawals` | vistas | lectura para web, marketplaces y MCP |

**Invariantes**: (1) `tokenId = room × 100 000 000 + AAAAMMDD`; (2) transferencias directas bloqueadas
(`_update` exige la marca transitoria que solo ponen `buy`, `buyResale` y `settleAuction` ⇒
`DirectTransferDisabled`); (3) receptor del royalty siempre `treasury`, bps gobernables con tope 2000;
(4) `withdraw` = `balance − _totalPending` (nunca toca dinero de terceros); (5) una noche con check-in no se
lista, no se revende y no se recompra.

### 3.5 `NightAuction` — subasta inglesa de noches premium

Duración mínima `1 hours` y máxima `14 days` · anti-sniping: puja en los últimos `5 minutes` desplaza el cierre ·
incremento mínimo 5 % con suelo `0.001 ETH` · las pujas se custodian en el contrato y la superada pasa a *pull
payment*. Roles: `DEFAULT_ADMIN_ROLE`, `AUCTION_ADMIN_ROLE`, `PAUSER_ROLE` (mismo `keccak` que en `HotelNights`).
Funciones: `createAuction`, `cancel`, `bid`, `settle`, `withdraw`, `auctionOf`, `stateOf`, `nextMinBid`.
Estados `NONE · OPEN · SETTLED · CANCELLED`. `createAuction` exige noche del hotel (`ownerOf == treasury()`),
futura, no vendida y sin check-in: es **venta primaria**, sin royalty (decisiones B4/B5/B6).

---

## 4. Cuentas principales de operación

### 4.1 Cuentas on-chain y roles **verificados** (2026-11-20, `cast hasRole`)

| # | Dirección | Roles vigentes en esta cadena (verificado tras el *handover*) | Papel |
|---|---|---|---|
| 0 | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | **ninguno** · `treasury()` | desplegador y tesorería (custodia de fondos) |
| 1 | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | `DEFAULT_ADMIN`, `MINTER`, `PAUSER`, `TREASURER`, `ROYALTY_ADMIN` · `AUCTION_ADMIN`+`PAUSER` en `NightAuction` | administrador con wallet |
| 2 | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | `BURNER` | hot-wallet de quema (clave en `hotel-burner-private-key`) |
| 3 | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | `RECEPTION` | hot-wallet de recepción (clave en `hotel-reception-private-key`) |
| 4–9 | `0xf100d7…C828`, `0x2AeC7a…1f40`, `0xcE6E11…C7EC`, `0x4d8479…AE3a`, `0x63D6F5…bFe6`, `0x7fE1B8…EA51` | — | huéspedes simulados |

> **Hallazgo A-1 — RESUELTO el 2026-11-20.** La separación de funciones estaba sin aplicar: la cuenta #0
> concentraba los siete roles y las hot-wallets de recepción y quema no podían firmar. Se corrigió en caliente,
> sin redesplegar contratos ni re-sembrar: `grantRole` de `MINTER`/`PAUSER`/`TREASURER`/`ROYALTY_ADMIN` y
> `DEFAULT_ADMIN` a #1, `BURNER` a #2 y `RECEPTION` a #3; `AUCTION_ADMIN`+`PAUSER` a #1 en `NightAuction`; y
> `renounceRole` de todos los roles de #0 en ambos contratos (el *handover* de gobernanza queda ejecutado).
> `treasury()` se mantiene en #0 por diseño. `AUCTION_ROLE` de `NightAuction` sobre el hotel sigue intacto.
>
> Verificación funcional: `burnExpired` desde #2 revierte por `ERC721NonexistentToken` (rol aceptado) y desde
> #0 por `AccessControlUnauthorizedAccount`; `markCheckedIn` desde #3 pasa el control de acceso; `paused()`=false.
> Las claves de Cloud Run (`hotel-burner-private-key`, `hotel-reception-private-key`) corresponden a #2 y #3.
> Pendiente menor: mover `DEFAULT_ADMIN_ROLE` a la custodia multisig 2-of-3 (B-7/RF-18).

### 4.2 Operadores del back-office

| Operador | Rol de BD | Función operativa |
|---|---|---|
| `admin@hotel.es` | `DEFAULT_ADMIN_ROLE` | gobierno del contrato, alta y publicación de habitaciones, royalty, pausa, tesorería, usuarios |
| `recepcion@hotel.es` | `RECEPTION_ROLE` | check-in on-chain (`markCheckedIn`), contingencias, cargos y check-out |

Contraseñas, semillas TOTP y códigos de rescate: **no se reproducen**; ver `RepoTecnico/DESPLIEGUE_INICIAL.md`
§4 (confidencial, a rotar tras la entrega). Alta del autenticador:
`otpauth://totp/HotelMarinaDelSol:<usuario>?secret=<semilla>&issuer=HotelMarinaDelSol`.
Tras la recreación del esquema, `operator_wallets` y `terminal_operators` están a **0**.

### 4.3 Quién opera qué

| Operación | Firma / actúa | Instrumento |
|---|---|---|
| Despliegue de contratos | cuenta #0 (`DEPLOYER_PRIVATE_KEY`) | `forge script` |
| Minteo de noches | `MINTER_ROLE` | back-office con TOTP o `inject-data` |
| Registro y publicación de habitaciones | `DEFAULT_ADMIN_ROLE` | back-office |
| Check-in | `RECEPTION_ROLE` (hot-wallet servidor) | `/api/reception/checkin` |
| Quema de caducadas | `BURNER_ROLE` | planificador del worker, 12:00 `Europe/Madrid` |
| Retirada de fondos / pausa | `TREASURER_ROLE` / `PAUSER_ROLE` | panel de administración |
| Subastas | `AUCTION_ADMIN_ROLE` (crear/cancelar) · cualquiera (pujar) | `/subastas` |
| Gobernanza multisig | Gnosis Safe 2-of-3 | **no desplegado** (B-7) |

---

## 5. Inyección de datos y semillas

### 5.1 Scripts disponibles

| Script | Comando | Qué hace |
|---|---|---|
| Siembra integral | `pnpm --filter @hotel/contracts exec tsx scripts/inject-data.ts` | roles, operadores, habitaciones, noches y ventas |
| Alta de operador | `pnpm --filter @hotel/shared provision:admin -- --username … --role …` | operador con contraseña + TOTP + 8 códigos |
| Catálogo de habitaciones | `scripts/planta.ts` | ficha, servicios, espacios, imágenes y publicación |
| Esquema | `runMigrations()` al arrancar cada servicio | 61 tablas + catálogos |
| Reinicio / reindexado | `pnpm --filter @hotel/shared reset:all` · `reset:index` | borra tablas / reindexa (solo staging) |
| Registro de despliegue | `pnpm --filter @hotel/contracts sync` | escribe `deployments/31337.json` con `abiHash` |

### 5.2 Qué siembra `inject-data.ts`, en orden

1. **Entorno**: `chainId`, código en `CONTRACT_ADDRESS`, `treasury()` y saldo de cada cuenta del guion.
2. **Roles on-chain**: comprueba la topología y concede solo lo que falte, firmando con quien ya tenga
   `DEFAULT_ADMIN_ROLE` (autodetectado o `ROLE_GRANTOR_PRIVATE_KEY`). Idempotente.
3. **Operadores de BD**: `admin@hotel.es` y `recepcion@hotel.es` con contraseña aleatoria, TOTP y 8 códigos. Si el
   operador existe **no rota** credenciales (requiere `--rotate-operators`).
4. **Registro de habitaciones (F8 · D-3/D-10/D-14)**: vuelca el maestro a `rooms`
   (`ON CONFLICT (room_number) DO NOTHING`) y registra on-chain las que falten con `registerRoom`.
5. **Inventario y reservas**: mintea 6 noches de los tres tipos, asigna comprador entre las cuentas de huésped y
   publica/compra una reventa de 0,15 ETH si hay **dos** cuentas distintas.
6. **Resumen**: titular y estado de venta de cada noche inyectada.

Banderas: `--dry-run`, `--skip-chain`, `--skip-db`, `--skip-rooms`, `--no-reservations`, `--rotate-operators`,
`--fund-accounts`. En redes no locales el gas va **legacy** con precio y límite explícitos
(`BESU_GAS_PRICE_WEI=1000`, `BESU_GAS_LIMIT=500000`) por la incidencia `BESU-ESTIMATE-PASTDATE`.

### 5.3 Maestro de habitaciones (semilla determinista)

Rango 101–115 `SIMPLE` (15) · 116–130 `DOBLE` (15) · 201–220 `SUITE` (20) = **50 habitaciones**. Fuente única:
`packages/shared/src/domain/room-master.ts` (`GROUND_FLOOR` 101–130, `FIRST_FLOOR` 201–220) y `room-registry.ts`
(`buildRoomSeed`, `buildRoomRegistrationPlan`). Tarifas base de arranque: 0,05 / 0,09 / 0,25 ETH.
El reparto exacto habitación→tipo y las tarifas comerciales definitivas:
**[PENDIENTE DE DEFINIR EN REPOSITORIO]** (ADR-02 los declara propuesta a confirmar con el hotel).

### 5.4 Estado real tras la siembra del 2026-11-19/20

| Elemento | Estado |
|---|---|
| Habitaciones en `rooms` / registradas on-chain | **50 / 50** (`isRoomRegistered` verificado en 101, 130, 201, 220 = `true`; 999 = `false`) |
| Noches minteadas | **6**, sin vender, titular = `treasury` (`0xb4eC…00DF`, `ownerOf` verificado) |
| Ventas primarias / reventas | **0 / 0** |
| Subastas / pujas | **0** (`stateOf` = `NONE`, `totalPending` = 0) |
| Check-ins on-chain | **0** |
| Parámetros | `paused()` = `false` · `minListingPrice()` = 0,01 ETH · `burnBatchMax()` = 50 |

| tokenId | Hab. | Tipo | Fecha | Precio | Vendida |
|---|---|---|---|---:|---|
| `10120261219` | 101 | simple | 2026-12-19 | 0,05 ETH | no |
| `10820261226` | 108 | simple | 2026-12-26 | 0,06 ETH | no |
| `11820270102` | 118 | doble | 2027-01-02 | 0,09 ETH | no |
| `12420270109` | 124 | doble | 2027-01-09 | 0,10 ETH | no |
| `20220270116` | 202 | suite | 2027-01-16 | 0,25 ETH | no |
| `21020270123` | 210 | suite | 2027-01-23 | 0,30 ETH | no |

**Causa de las 0 ventas**: el guion omite compra y reventa cuando no hay cuentas de huésped con clave propia y
distinta del minteador; aquí todas las posiciones resolvieron a la misma clave, así que `TRADE_ACCOUNTS` quedó
vacío (`inject-data.ts` §4.2/§4.3). Evidencia literal en `~/.config/hotel-mcp/inject-data-run.txt` (600, fuera
del repositorio).

### 5.5 Checkpoints del worker

`worker_checkpoints` se fijó en la cabeza de la cadena al desplegar (bloque **6822**) para no reindexar datos
antiguos. Constan **dos filas para el mismo contrato** (dirección en mayúsculas y en minúsculas, escrita por el
worker): sin efecto funcional, pendiente de limpieza.

---

## 6. Casos de uso principales

| CU | Objetivo | Actor primario | Estado funcional |
|---|---|---|---|
| CU-01 | Autenticarse en el back-office por rol | operador | implementado (contraseña + TOTP obligatorio) |
| CU-02 | Mintear una noche-habitación | `MINTER` | implementado (TOTP de re-confirmación) |
| CU-04 | Explorar y filtrar el catálogo | visitante | implementado (filtros combinables, ES/EN/RU) |
| CU-05 | Comprar una noche (primaria) | comprador | implementado (100 % a tesorería) |
| CU-06 | Listar / cancelar reventa | portador | implementado (suelo anti-elusión) |
| CU-07 | Comprar en reventa con royalty | comprador secundario | implementado (ERC-2981 + *pull*) |
| CU-08 | Disponibilidad y preparación de compra vía asistente IA | comprador (chat) | implementado (MCP + validación server-side) |
| CU-09 | Histórico público de ventas | visitante | implementado (agregados del worker) |
| CU-10 | Notificar la venta al admin por correo | worker | implementado (cola única + reconciliación) |
| CU-11 | Dashboard de métricas (7 KPI + CSV) | admin autenticado | implementado |
| CU-12 | Configurar royalty por tipo | `ROYALTY_ADMIN` | implementado (0–2000 bps) |
| CU-13 | Gestionar noches caducadas (expiración + quema) | `BURNER` | implementado (lotes ≤ 50) |
| CU-14 | Pausar / reanudar (emergencia) | `PAUSER` | implementado |
| CU-15 | Retirar fondos a tesorería | `TREASURER` | implementado (solo saldo residual) |
| CU-16 | Gestionar roles y transferir gobernanza | `DEFAULT_ADMIN` | implementado (ADR-06) |
| CU-17 | Onboarding web3 (conectar wallet, añadir red) | visitante | implementado, con hallazgo **H-1** abierto |
| CU-PR-01 | Dispensar ETH del faucet | tester/CI | utilidad de pruebas; dirección **[PENDIENTE DE DEFINIR EN REPOSITORIO]** |

**Flujos críticos soportados**

1. **Venta primaria**: el catálogo solo muestra inventario disponible; la API construye y re-verifica el
   calldata antes de firmar; `buy` cobra el precio exacto y transfiere el 100 % a tesorería.
2. **Reventa con royalty**: listado por encima del suelo; la compra paga precio + royalty derivado del tipo
   (5 % simple/doble, 10 % suite); vendedor y tesorería cobran por `claim()`/`withdraw`.
3. **Check-in con resguardo de un solo uso**: resguardo EIP-712 con TTL 120 s y `jti`, consumo atómico en Redis y
   ancla on-chain obligatoria; repetir el resguardo devuelve `409 TICKET_YA_USADO`.
4. **Quema programada**: planificador diario a las 12:00 `Europe/Madrid`, simulación previa, ejecución por lotes y
   marcado solo de lo confirmado.
5. **Subasta de suites**: creación sobre inventario del hotel, pujas con anti-sniping, liquidación delegada en
   `settleAuction` y retirada por *pull payment*.
6. **Suites operativas**: ama de llaves (turnos, asignaciones, checklists, inspecciones, cargos por daños) y
   mantenimiento (incidentes, preventivos, áreas críticas, suministros) con auditoría de operadores.

---

## 7. Batería de pruebas y resultados

### 7.1 Suites de código

| Suite | Comando | Ficheros hoy | Último resultado documentado |
|---|---|---:|---|
| Contratos (Foundry) | `pnpm --filter @hotel/contracts test` | 20 suites | **202/202 en verde** — reverificado el **2026-11-20** |
| `@hotel/shared` | `pnpm --filter @hotel/shared test` | 77 | 758/758 (2026-10-20) |
| `@hotel/web` | `pnpm --filter @hotel/web test` | 139 | 1188/1188 (2026-10-20) |
| `@hotel/worker` | `pnpm --filter @hotel/worker test` | 22 | 189/189 (2026-10-20) |
| `@hotel/mcp` | `pnpm --filter @hotel/mcp test` | 7 | 86/86 (2026-10-20) |
| `@hotel/monitor` | `pnpm --filter @hotel/monitor test` | 5 | 42/42 (2026-10-20) |

`forge test --summary` de esta sesión: **202 pruebas / 20 suites / 0 fallos**, incluidos los tres conjuntos de
invariantes (`HotelNightsInvariantsTest`, `HotelOperationsInvariantsTest`, `NightAuctionInvariantsTest`) con
256 runs × 32 de profundidad. Agregado documentado de pruebas de código: **2.465**.
Las cifras Vitest son la medición del 2026-10-20 y **no constan re-ejecutadas** tras el redespliegue:
**[PENDIENTE DE DEFINIR EN REPOSITORIO]**.

### 7.2 E2E de navegador (Playwright)

**126/126** en `chromium` y `mobile` (Pixel 5): compra, reventa, check-in, panel, guardianes de sesión y
accesibilidad (34 rutas con axe-core sin violaciones *critical/serious*). Fecha: 2026-10-20.

### 7.3 Batería de cartera (`RepoPrueba/`) — resultado REAL

Corrida **completada el 2026-11-18 17:36 (UTC-4)** contra la dApp en producción (`v4-txblv-9`) y Anvil 31337.
Registro por ejecución: `RepoPrueba/05_resultados/resultados.ndjson`.

| Estado | Ejecuciones | Significado |
|---|---:|---|
| PASS | **0** | ninguna prueba se comportó como se esperaba |
| FAIL | **34** | comportamiento distinto al esperado — **todos por el hallazgo H-1** |
| BLOCKED | **960** | dependencia no disponible (build de cartera, Appium, handler de firma) |
| N/A | **15** | no aplica por diseño (la firma la hace el servidor) |
| NOT_RUN | **0** | corrida completa |
| **Total** | **1009** | 1009/1009 ejecuciones planificadas |

- **0 PASS no significa 1009 fallos**: 960 quedaron bloqueadas por dependencias declaradas y 15 no aplican; el
  fallo real se concentra en **6 casos únicos** (`REQ-WALLET-03_E1`, `REQ-WALLET-04_E1…E5`) que se repiten por
  combinación de plataforma × cartera hasta sumar 34 ejecuciones.
- La cifra "1009/1009 correctas" de algunos mensajes de commit **no es correcta**: cuenta ejecuciones
  completadas, no aprobadas.
- Cobertura de diseño: 44 requisitos `REQ-WALLET`, 12 ficheros `.feature`, 72 escenarios, 182 instancias,
  matriz de trazabilidad 44/44.

| ID | Severidad | Descripción |
|---|---|---|
| **H-1** | MEDIA | El selector nunca ofrece la «cartera inyectada»: el conector Coinbase se auto-anuncia por EIP-6963 y `visibleWalletConnectors` (`apps/web/src/lib/wallet-connectors.ts:132-141`) oculta el respaldo inyectado. MetaMask normal conecta; el camino roto es el de carteras inyectadas sin anuncio (webviews móviles, carteras antiguas). |
| **H-2** | INFO | Faltan builds descomprimidos de MetaMask/Rabby (`E2E_METAMASK_PATH`/`E2E_RABBY_PATH`) y Appium/AVD ⇒ celdas `BLOCKED`, no fallos. |
| **H-3** | INFO | Pasos sin handler de firma con aserción de recibo ⇒ `BLOCKED`. **Ninguna transacción se firmó** en la corrida (cero mutación de cadena). |

### 7.4 Cobertura

`monitor` 91,12 % · `mcp` 93,97 % · `worker` 80,68 % (cumplen) · `shared` 79,21 % statements y 75,00 % funciones
(no cumple) · `web` 34,86 % statements, 73,07 % ramas, 61,79 % funciones (no cumple) · **global 49,51 %**.
Los gates **bloquean regresiones** (trinquete al valor medido), pero **no certifican** el 80 % de D-08. Medición
vigente: 2026-10-08; no hay medición posterior al redespliegue (**[PENDIENTE DE DEFINIR EN REPOSITORIO]**).

### 7.5 Qué evidencia sigue siendo válida

- **Válida**: la suite Foundry (re-ejecutada hoy), el diseño y la matriz de trazabilidad de la batería, y los
  defectos H-1/H-2/H-3 (afectan al código de la web, que no cambió de fondo).
- **No válida como estado actual**: la corrida se hizo contra `v4-txblv-9` y contra los contratos
  `0xC28A…0866` / `0x74Cf…9b1e`, que **desaparecieron** al reiniciarse la cadena el 2026-11-19. Toda conclusión
  sobre compra, reventa, subasta, check-in o quema debe re-obtenerse contra `0x3829…73FC` / `0x27f8…2f02`:
  **[PENDIENTE DE DEFINIR EN REPOSITORIO]**.

---

## 8. Mejoras y recomendaciones

### 8.1 Deuda técnica priorizada

| # | Deuda | Impacto | Acción |
|---|---|---|---|
| 1 | ~~**A-1 · roles concentrados en la cuenta desplegadora**~~ → **resuelto (2026-11-20)** | Ya hay separación de funciones y las hot-wallets de recepción y quema firman | Hecho con `grantRole` + `renounceRole` (§4.1); queda el traspaso a multisig 2-of-3 |
| 2 | **H-1** en `visibleWalletConnectors` | Medio: carteras inyectadas sin EIP-6963 no conectan | No contar el auto-anuncio de conectores ya declarados como «descubrimiento» + test de regresión |
| 3 | **0 ventas / 0 reventas** de prueba | Medio: el catálogo no demuestra el ciclo completo | Habilitar `GUEST_PRIVATE_KEYS` (≥2) y re-ejecutar `inject-data` |
| 4 | Registros de despliegue incoherentes (6801 vs 6803, sin `abiHash` de la subasta) | Bajo, rompe trazabilidad | Unificar en una fuente y regenerar con `sync` |
| 5 | Checkpoints duplicados (mayúsculas/minúsculas) | Bajo | Limpiar la fila redundante |
| 6 | Documentación desfasada (`cuentas_anvil.md`, `estado_inyeccion.md`, `estructura_datos.md` §6.4 y `09-entorno-txbarlovento.md` citan contratos que ya no existen) | Medio: riesgo operativo | Reemplazar por el estado de `DESPLIEGUE_INICIAL.md` y fechar cada tabla |
| 7 | `totalSupply()` revierte en `HotelNights` | Bajo | Recuento por eventos o contador explícito |
| 8 | Faucet sin dirección en la cadena vigente | Bajo (utilidad de pruebas) | Desplegar con `DEPLOY_FAUCET=true` y registrarlo |
| 9 | Cobertura de `web` (34,86 % statements) | Medio | Andamiaje de pruebas de handlers de API |
| 10 | Respaldo de BD manual (cron pendiente) | Alto | `pg_dump` diario con retención y restauración verificada |

### 8.2 Seguridad

1. **Rotar todas las credenciales** publicadas en documentación (contraseña de BD, semillas TOTP, códigos de
   rescate) y sacarlas del workspace respaldado a Drive.
2. **Completar el *handover***: la administración ya está en #1; falta moverla a custodia (Gnosis Safe 2-of-3, B-7) antes de operar
   con fondos de terceros.
3. **RPC público vía Tailscale Funnel**: punto único de fallo que además expone el nodo de desarrollo; mantener
   `hotel-anvil-proxy` como alternativa y planificar un nodo dedicado.
4. **Anvil no es producción**: el pilotaje con clientes reales exige una red con finalidad y disponibilidad, con
   los gates MiCA/fiscales de RF-23.
5. **Claves de hot-wallets** solo en Secret Manager, con rotación documentada; ninguna clave en `.env` de
   producción.
6. **Aislamiento por rol**: ya aplicado (recepción #3 no acuña ni quema; quema #2 no acuña); mantener la prueba en la batería
   los `hasRole` tras cada despliegue con una comprobación automática.
7. **Correo de producción**: hoy el SMTP está en modo `live` con `reservas@demomailtrap.co`, que solo entrega al
   titular de la cuenta Mailtrap; remitente y destinatarios definitivos:
   **[PENDIENTE DE DEFINIR EN REPOSITORIO]**.

### 8.3 Hoja de ruta sugerida

| Fase | Objetivo | Criterio de salida |
|---|---|---|
| **0 · Cierre del release** | Corregir H-1 (A-1 ya resuelto); re-sembrar con ≥2 cuentas de huésped; alinear registros y documentación | 6 noches + 1 venta + 1 reventa + 1 check-in verificables en la cadena nueva |
| **1 · Evidencia** | Re-ejecutar la batería contra `v4-txblv-11`; handlers de firma (FASE 4); nuevo `06_estado_ejecucion.md` | Informe de anomalías con PASS > 0 y matriz actualizada |
| **2 · Operación real** | Respaldos automáticos, alertas de saldo, rotación de credenciales, runbook de incidentes | Restauración probada y simulacro documentado |
| **3 · Producción** | Red definitiva, multisig y cumplimiento legal/fiscal | Gate legal firmado (RF-23) y gobernanza en multisig |

---

## Anexo · Pendientes detectados

| # | Dato pendiente | Contexto |
|---|---|---|
| P-1 | Dirección del contrato `Faucet` en la cadena reiniciada | §1.3 y §6 — RF-19 queda inoperativo; no está en el registro de la release |
| P-2 | Dirección (o no despliegue declarado) de `HotelOperations` en la cadena vigente | §1.3 — existen contrato y script, pero no se desplegó tras el reinicio |
| P-3 | `abiHash` de `NightAuction` | §1.3 — el registro de la subasta no incluye el campo |
| P-4 | Revisiones Cloud Run de `v4-txblv-11` (`hotel-mcp-*-000NN-xxx`) | §1.4 — sin ellas no hay rollback quirúrgico por revisión |
| P-5 | Fecha, hora y revisión del redespliegue del monitor | §1.4 — el documento de despliegue solo indica la imagen |
| P-6 | ~~Acta del *handover* de gobernanza~~ → ejecutado el 2026-11-20; falta el **acta formal** y el paso a multisig 2-of-3 | §4.1 — `DEFAULT_ADMIN_ROLE` ya está en #1 |
| P-7 | ~~Direcciones de las hot-wallets~~ → verificadas: `hotel-burner-private-key` = #2 y `hotel-reception-private-key` = #3 | §4.1 |
| P-8 | Reparto definitivo habitación→tipo y tarifas comerciales reales | §5.3 — ADR-02 los declara propuesta; las tarifas son valores de arranque |
| P-9 | Resultado vigente de las suites Vitest (2026-10-20) | §7.1 — no consta re-ejecución tras el redespliegue |
| P-10 | Medición de cobertura posterior al redespliegue | §7.4 — la última es del 2026-10-08 |
| P-11 | Resultado de la batería de cartera contra `v4-txblv-11` | §7.5 — la evidencia (1009 ejecuciones) es de `v4-txblv-9` y de contratos que ya no existen |
| P-12 | Remitente y destinatarios definitivos del correo de producción | §8.2 — hoy SMTP `live` con Mailtrap |
