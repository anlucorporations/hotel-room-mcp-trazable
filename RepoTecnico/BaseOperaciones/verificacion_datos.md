# Registro de verificación — Base de Operaciones (despliegue Anlu ES)

> **Proyecto**: `hotel-room-mcp-trazable` · **Ámbito**: `RepoTecnico/BaseOperaciones/` · **Skill**: `@inyecta-datos`
> **Fecha de verificación**: 2026-12-20 (America/Caracas) · **Entorno**: GCP `plataforma-anlu-es` (staging)
> **Despliegue verificado**: `anlu-deploy up`, estado `2026-12-20T19:26:56Z`
> **Objetivo**: dejar constancia de cada dato de Base de Operaciones contra el entorno real, con
> comando y resultado. Ningún dato se da por correcto sin evidencia.

---

## A. Entorno verificado

| Componente | Valor verificado | Evidencia |
|---|---|---|
| Proyecto GCP | `plataforma-anlu-es` (`231532956579`) | `gcloud projects list` |
| VMs | `vm-dev-es` y `vm-stateful-es` (`us-central1-a`) `RUNNING` | `gcloud compute instances list` |
| Anvil global | `http://10.20.0.11:8545` (interno), chainId **31337**, cabeza **bloque 4** | `cast chain-id` / `cast block-number` |
| RPC público | `https://rpc.tail528be9.ts.net/eth?api_key=<key>`; `/health` → `200`; `eth_chainId` → `0x7a69` | `curl` |
| PostgreSQL | **17.12**, `10.20.0.6:5432`, BD `hotel_nft`, usuario de app `hotel_app` | `psql "select version()"` + `\dt` |
| Redis | **7.4.12**, `10.20.0.12:6379`, requiere auth (secreto `hotel-redis-url`) | `redis-cli` con el secreto → `PONG` |
| Web | `http://127.0.0.1:4300/api/health` → `200` `version=v0.1.3`; público `/hotel/api/health` → `200` | `curl` |
| API | `http://127.0.0.1:4340/health` → `200`; público `/api/health` → `200` | `curl` |
| Worker | `http://127.0.0.1:4310/health` → `ok`, `lag 0`, `lastBlock 4`, `headBlock 4` | `curl` |
| MCP | `http://127.0.0.1:4320/health` → `ok`, `block 4`; público `/mcp/health` → `200` | `curl` |
| Monitor | `http://127.0.0.1:4330/health` → `ok` | `curl` |
| Orquestación | `docker compose` proyecto `anlu-hotel`; 5 servicios con health `ok` | `/srv/dev/anlu/state/hotel.json` |

## B. Cadena y contratos (verificado con `cast`)

| Dato | Valor verificado | Estado |
|---|---|---|
| `HotelNights` | `0x12F4f5fBda81E032d2d63DABB43472f82004814a`, bloque **2**, bytecode no vacío, `name()` = `Hotel Marina del Sol Nights`, `symbol()` = `HMSN` | CERTIFICADO |
| `HotelOperations` | `0x8631c3d1d45e9E2762a37F3a01570C8be8d95287`, bloque **3**, bytecode no vacío | CERTIFICADO |
| `NightAuction` | `0x5bA8198f780a6B3F56Eb24E7e6404537B245Ef9A`, bloque **4**, bytecode no vacío | CERTIFICADO |
| `HotelNights.owner()` / `pendingOwner()` | `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3` / dirección cero | CERTIFICADO |
| `HotelNights.treasury()` | `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3` | CERTIFICADO |
| `HotelNights.paused()` | `false` | CERTIFICADO |
| `HotelNights.minListingPrice()` | `10000000000000000` wei (0,01 ETH) | CERTIFICADO |
| `HotelNights.burnBatchMax()` | `50` | CERTIFICADO |
| `HotelNights.totalSupply()` | revierte (no hay contador global) | CERTIFICADO |
| Habitaciones registradas (`isRoomRegistered` 101–130 y 201–220) | **0** respuestas `true` | CERTIFICADO |
| `HotelNights` `AUCTION_ROLE` → `NightAuction` | `true` | CERTIFICADO |
| `NightAuction.hotel()` / `paused()` | `0x12F4…4814a` / `false` | CERTIFICADO |
| `HotelOperations` roles de admin | `DEFAULT_ADMIN_ROLE`, `HEAD_MAINTENANCE_ROLE`, `HEAD_KEEPER_ROLE` | CERTIFICADO |
| Registro de despliegue | `packages/shared/deployments/31337.json` sincronizado a las direcciones/bloques anteriores | CERTIFICADO |

> No hay contrato `Faucet` del proyecto ni multisig Gnosis Safe. El contrato `NightAuction` está
> desplegado y no pausado.
>
> **Nota:** Los contratos anteriores (`0xc4D4…ED575`, `0x4Dd5…Bb71`, `0x1377…70a`) fueron
> reemplazados por el redespliegue del 2026-12-20.

## C. Wallets y roles (verificado con `cast`, sin imprimir claves)

Las direcciones se derivaron desde Secret Manager con `cast wallet address`; los secretos no se
copiaron al repositorio ni a este documento.

| Secreto | Dirección | Saldo ETH | Nonce | Roles |
|---|---|---:|---:|---|
| `hotel-admin-private-key` | `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3` | **0.1533** | 10 | `DEFAULT_ADMIN`, `MINTER`, `RECEPTION`, `PAUSER`, `BURNER`, `TREASURER`, `ROYALTY_ADMIN` en `HotelNights`; admin/head en `HotelOperations`; admin en `NightAuction` |
| `hotel-minter-relayer-private-key` | `0xeCd16D70D380445891fa217739B5987B539B9607` | **0** | 0 | — (sin roles aún en nuevos contratos) |
| `hotel-anchor-relayer-private-key` | `0x9cAabd8e2a0c43FbA29005639DB0016c04FEfa4b` | **0** | 0 | — (relayer EIP-712, sin roles aún) |
| `hotel-relayer-private-key` | `0x059CC68D1eA74bD30b0e3565f0fa480bdC03d26B` | **0** | 0 | — (sin roles aún en nuevos contratos) |
| `hotel-reception-private-key` | `0x850Ba3d8e6562de8a123d783459be0535e310dEC` | **0** | 0 | — (sin roles aún en nuevos contratos) |
| `hotel-burner-private-key` | `0x78d4f0acd2bF323C3b519DF2055Be1c1E43b0AD5` | **0** | 0 | — (sin roles aún en nuevos contratos) |

**Cuentas clásicas de Anvil** (`0xf39F…`, `0x7099…`, `0x3C44…`, `0x90F7…`): tienen saldo en la
cadena (la primera ~9.900 ETH; las demás 10.000 ETH) pero **no tienen ningún rol** en
`HotelNights` y no son las hot-wallets del proyecto. Son cuentas de referencia del nodo, no
operadores de Anlu ES.

**Wallet admin anterior** `0x5Ed920c83A6e903c9B6fCBBF1657766BAB99DD49`: **0 ETH**, nonce 0, ya no
es administradora de los contratos vigentes tras el redespliegue del 2026-12-20.

> ⚠️ **GAP operativo:** todas las hot-wallets con rol o función de relayer salvo la del desplegador
> están a **0 ETH** y **sin roles asignados** en los nuevos contratos. Hasta asignarles roles y
> fondearlas, fallarán por gas `registerRoom`/`mint` (minter), `markCheckedIn` (reception),
> quema (burner/relayer) y anclaje (anchor). No se modificó ningún saldo ni rol en esta
> verificación.

## D. Base de datos `hotel_nft` (verificado con `psql`)

| Tabla | Registros | Nota |
|---|---:|---|
| Tablas públicas | **61** | esquema migrado |
| `rooms` | **0** | sin inyección |
| `nfts` | **0** | |
| `sale_events` | **0** | |
| `listings` | **0** | |
| `reservations` | **0** | |
| `room_images` / `room_publications` / `room_mint_jobs` | **0 / 0 / 0** | |
| `admin_users` | **1** | `admin@hotel.es`, `DEFAULT_ADMIN_ROLE`, `active = true` |
| `mfa_recovery_codes` | **8** | del operador admin |
| `operator_wallets` / `terminal_operators` | **0 / 0** | sin asociación operador↔wallet ni terminales |
| `room_types` / `room_amenities` / `room_space_types` | **3 / 8 / 6** | catálogos semilla |
| `platform_settings` | **1** | |
| `worker_checkpoints` | **1** fila | `contract_address = 0x12f4…4814a`, `last_block = 4` |
| `worker_aggregate_counters` | **1** fila | `id = 0`, contadores a 0, `last_block = 4` |
| `room_status_history` / `room_cleaning_checklists` | **0 / 0** | |

No existe el operador `recepcion@hotel.es`: la única cuenta de `admin_users` es
`admin@hotel.es`. No hay cuentas `HOUSEKEEPING` ni `MAINTENANCE`.

## E. Configuración de despliegue y credenciales

| Elemento | Valor verificado | Estado |
|---|---|---|
| Manifiesto | `anlu.yaml`: `compose.file: docker-compose.yml`, servicios `web, worker, mcp, monitor, api`, `public` = `/hotel`, `/api`, `/mcp` | CERTIFICADO |
| Compose | `docker-compose.yml` solo de aplicación; sin Postgres/Redis/Anvil locales; sin `ports` de host | CERTIFICADO |
| URL pública web | `https://hotel.tail528be9.ts.net/hotel/` → `200` | CERTIFICADO |
| URL pública API | `https://hotel.tail528be9.ts.net/api/` (health `/api/health` → `200`) | CERTIFICADO |
| URL pública MCP | `https://hotel.tail528be9.ts.net/mcp/` (`/mcp/health` → `200`; `initialize` JSON-RPC → `200`) | CERTIFICADO |
| RPC público | `https://rpc.tail528be9.ts.net/eth?api_key=<key>` y `/sol` | CERTIFICADO |
| `NEXT_PUBLIC_SITE_URL` | `https://hotel.tail528be9.ts.net/hotel` | CERTIFICADO |
| `NEXT_PUBLIC_BASE_PATH` | `/hotel` | CERTIFICADO |
| Credenciales de operador | `admin@hotel.es`; datos en `~/.config/hotel-mcp/operador-admin-hotel.txt` (600), fuera del repo | CERTIFICADO (sin valores en este documento) |
| Secretos de app | nombres en `anlu.yaml`; valores en Secret Manager (`plataforma-anlu-es`) | CERTIFICADO (solo nombres) |
| Base de datos | `hotel_nft` en `10.20.0.6:5432`; contraseña derivada en `anlu-local-hotel-postgres-password` | CERTIFICADO |
| Redis | `hotel-redis-url` (con auth); se usa como secreto porque la dependencia `redis` del deployer no inyecta contraseña | CERTIFICADO |
| Nodos Funnel | `hotel.tail528be9.ts.net` y `rpc.tail528be9.ts.net` con contenedores `anlu-edge-hotel` / `anlu-edge-rpc` | CERTIFICADO |
| MagicDNS | Tras añadir los grants de ACL (`autogroup:admin` y `tag:server-dev` → `tag:server-funnel`, tcp:443), la VM resuelve `hotel` → `100.104.120.92` y `rpc` → `100.64.183.7` | CERTIFICADO |

## F. Scripts e imágenes

| Elemento | Estado verificado | Nota |
|---|---|---|
| `scripts/planta.ts` | Existe; plan de 50 habitaciones (101–115 simple, 116–130 doble, 201–220 suite) | CERTIFICADO |
| `packages/contracts/scripts/inject-data.ts` | Existe; usa `buildRoomSeed()` y provisiona operadores | CERTIFICADO |
| Imagen Simple usada por `planta.ts` | `docs/imagenes/101-Simple-2026-09-28-1.jpg` existe | CERTIFICADO |
| Imagen Doble usada por `planta.ts` | `docs/imagenes/116-Doble-2026-09-28-1.jpg` existe | CERTIFICADO |
| Imagen Suite usada por `planta.ts` | `docs/imagenes/201-Suite-2026-09-28-1.jpg` existe | CERTIFICADO |
| Variantes `116-Doble-2026-11-22-1.jpg` y `201-Suite-2026-11-22-1.jpg` | Existen | CERTIFICADO; el GAP antiguo de la imagen 116 está resuelto |
| Precios de arranque | `planta.ts`: 0,06 / 0,10 / 0,80 ETH (simple/doble/suite); `packages/shared` `buildRoomSeed()`: 0,05 / 0,09 / 0,25 ETH | ⚠️ DIVERGENCIA: unificar antes de una inyección real |
| Imágenes totales | `docs/imagenes/` contiene 163 archivos en la verificación | CERTIFICADO |

## G. Correcciones aplicadas a los documentos de Base de Operaciones

| Archivo | Corrección | Valor vigente |
|---|---|---|
| `cuentas_anvil.md` | Entorno | Anvil global `10.20.0.11:8545`; contratos `0x12F4…`, `0x8631…`, `0x5bA8…`; wallets de Secret Manager; saldo real y roles; nueva admin `0xC00B…` |
| `verificacion_datos.md` | Este registro | Verificación 2026-12-20 |
| `inventario_sistema.md` | Plataforma, suites, cuentas y servicios | 61 tablas, PostgreSQL 17.12, Redis 7.4.12, 5 servicios sanos, 1 operador, tests actuales |
| `estado_inyeccion.md` | Estado vigente | 0 habitaciones/noches/ventas; solo `admin@hotel.es`; sin inyección de datos; contratos redeployados |
| `estructura_datos.md` | Contexto, cuentas y contratos | 50 habitaciones (no 40), 2 plantas, 0 registros, contratos de staging, GAP imagen 116 resuelto |
| `estructura_datos_personal.md` | Contadores y cuentas | `admin_users=1`, `mfa_recovery_codes=8`, solo `admin@hotel.es`; sin `recepcion@hotel.es` |
| `casos_uso_inyeccion.md` | Matriz de inyección | Roles reales: admin/minter/anchor/relayer/reception/burner; saldos y gas; 0 datos |
| `redeploy-reset-2026-11-23.md` | Aviso de histórico | Procedimiento v1 Cloud Run retirado; usar `anlu-deploy` |

## H. Datos sin certificar / pendientes (no bloquean la documentación)

| Dato / situación | Acción sugerida |
|---|---|
| Hot-wallets sin gas ni roles (minter, anchor, relayer, reception, burner) | Asignar roles y fondear desde la tesorería/admin antes de operar on-chain |
| Sin datos de negocio | Decidir si se ejecuta `inject-data.ts` o `planta.ts`; el responsable indicó solo operador en esta ronda |
| Sin operador de recepción ni suites de personal | Provisionar cuando se necesite recepción/housekeeping/mantenimiento |
| Divergencia de precios de arranque `planta.ts` vs `buildRoomSeed()` | Unificar la tarifa base antes de inyectar |
| Correo y push | `EMAIL_ENABLED=false`; sin VAPID configurado en el manifiesto |
| WalletConnect | sin `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`; no se ofrece conector WalletConnect |
| Redis | La dependencia `redis` del deployer no inyecta contraseña; se usa el secreto `hotel-redis-url` |
| Autenticación de MCP | MCP público de solo lectura con allowlist de Host/Origin; revisar rate limiting/autenticación si se expone a terceros |
| Renovación de auth key de Funnel | Caduca a 90 días; los nodos existentes siguen operando |

> La verificación se hizo con `cast`, `psql`, `redis-cli`, `curl` y consulta a Secret Manager; no
> se copiaron secretos a los documentos ni al repositorio.
