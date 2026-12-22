# Inventario del sistema — suites, cuentas y credenciales (versión saneada)

> **Versión para el repositorio, SIN secretos.** El inventario completo con contraseñas y claves
> privadas **no** se guarda en el repositorio. Las credenciales del operador están en un archivo
> restringido (`600`) fuera del repo: `~/.config/hotel-mcp/operador-admin-hotel.txt`.
>
> **Entorno vigente (2026-12-18/19):** staging de Anlu ES en `vm-dev-es` + `vm-stateful-es`,
> proyecto GCP `plataforma-anlu-es`. Despliegue local de PostgreSQL/Redis/Anvil **retirado**.
> **Verificación:** [`verificacion_datos.md`](verificacion_datos.md).

---

## 1. Estructura de las suites del sistema

Monorepo **pnpm + Turborepo**. Cada paquete usa su runner: Vitest para la aplicación y Foundry para
los contratos; Playwright para el navegador. La pasada local del **2026-12-18** (`pnpm verify`)
dio **7/7 tareas OK**.

| Paquete | Runner | Ficheros de test | Pruebas | Umbrales (st/fn/br/lines) |
|---|---|---:|---:|---|
| `packages/shared` | Vitest | 78 | **782** | 78 / 74 / 79 / 78 |
| `apps/web` | Vitest | 145 | **1292 pasadas + 1 skip** (1293) | 23 / 52 / 71 / 23 |
| `apps/worker` | Vitest | 27 | **239** | 79 / 84 / 87 / 79 |
| `apps/mcp` | Vitest | 7 | **88** | — |
| `apps/monitor` | Vitest | 5 | **45** | — |
| `packages/contracts` | Foundry (`forge test`) | 20 suites | **202** | — |

**Total Vitest:** 2.446 pasadas + 1 skip (2.447 ejecuciones). **Contratos:** 202 tests en 20 suites.
No se usa CI de GitLab/Cloud Build para el despliegue; el gate local es `pnpm verify` (lint +
typecheck + tests) y `pnpm --filter @hotel/contracts test`.

### Qué cubre cada suite

- **`packages/shared`** — dominio y datos: token-id, agregados, roles, ventana de catálogo,
  repositorios PostgreSQL con `pool` simulado, auth/TOTP/JWT, cifrado, quema, reset-plan,
  guardianes de entorno/documentación y deployments.
- **`apps/web`** — rutas API, librerías de cliente, componentes con rol y saneado, i18n,
  accesibilidad, imágenes canónicas, catálogo, wallet y documentación de ayuda.
- **`apps/worker`** — indexador y planificadores: `chain-source`, agregados, checkpoints, quema,
  ventana de acuñación, preventivos, retención, emails, relayers y health.
- **`apps/mcp`** — transporte Streamable HTTP, herramientas de solo lectura, autenticación
  compartida/allowlists y saneado de entradas.
- **`apps/monitor`** — sondeo de `/health`, vigilancia de cadena/gas y alertas.
- **`packages/contracts`** — `HotelNights` (roles, pausa, compra primaria/reventa, royalty
  ERC-2981, check-in, quema, caducidad, tesorería, fecha) y `HotelOperations`/`NightAuction`.

### Suites fuera de Vitest

| Suite | Comando | Alcance |
|---|---|---|
| E2E de navegador (Playwright) | `pnpm --filter @hotel/web test:e2e` | `apps/web/e2e/`: home, a11y (axe), asistente, observabilidad |
| E2E de contrato (tsx) | `pnpm test:e2e:m4|m5|m6|m7|f8` | Ciclos on-chain sobre Anvil |
| Carga | `pnpm test:load` / `pnpm test:load:k6` | `scripts/load-tests/` |
| Recuperación ante desastres | `pnpm test:dr` | `scripts/backup/restore-verify.ts` |
| Batería de cartera | `RepoPrueba/04_script_automatizacion/` | 1009 ejecuciones planificadas; 12 features |

> La pasada de tests del 2026-12-18 re-ejecutó Vitest y Foundry; los E2E de navegador/contrato y la
> batería de cartera no se re-ejecutaron en esta verificación.

---

## 2. Cadena, contratos y wallets

La cadena vigente es el **Anvil global de `vm-stateful-es`** (`chainId 31337`, interno
`http://10.20.0.11:8545`, público `https://rpc.tail528be9.ts.net`). Los contratos y roles están
verificados en [`cuentas_anvil.md`](cuentas_anvil.md) y [`verificacion_datos.md`](verificacion_datos.md).

- `HotelNights`: `0x12F4f5fBda81E032d2d63DABB43472f82004814a` (bloque 2), owner/treasury
  `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3`, `paused=false`, `minListingPrice=0,01 ETH`,
  `burnBatchMax=50`, `totalSupply()` revierte.
- `HotelOperations`: `0x8631c3d1d45e9E2762a37F3a01570C8be8d95287` (bloque 3); el admin tiene
  `DEFAULT_ADMIN_ROLE`, `HEAD_MAINTENANCE_ROLE` y `HEAD_KEEPER_ROLE`.
- `NightAuction`: `0x5bA8198f780a6B3F56Eb24E7e6404537B245Ef9A` (bloque 4); admin
  `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3`; no pausada; `hotel()` apunta a `HotelNights`.
- No hay contrato `Faucet` del proyecto ni multisig Gnosis Safe.

Wallets del proyecto (secrets de `plataforma-anlu-es`):

| Secreto | Dirección | Saldo ETH | Roles principales |
|---|---|---:|---|
| `hotel-admin-private-key` | `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3` | 0.1533 | `DEFAULT_ADMIN`, `MINTER`, `RECEPTION`, `PAUSER`, `BURNER`, `TREASURER`, `ROYALTY_ADMIN` (y admin/head en `HotelOperations`; admin en `NightAuction`) |
| `hotel-minter-relayer-private-key` | `0xeCd16D70…9607` | 0 | — (sin roles aún en nuevos contratos) |
| `hotel-anchor-relayer-private-key` | `0x9cAabd8e…fa4b` | 0 | — (relayer EIP-712, sin roles aún) |
| `hotel-relayer-private-key` | `0x059CC68D…d26B` | 0 | — (sin roles aún en nuevos contratos) |
| `hotel-reception-private-key` | `0x850Ba3d8…0dEC` | 0 | — (sin roles aún en nuevos contratos) |
| `hotel-burner-private-key` | `0x78d4f0ac…0AD5` | 0 | — (sin roles aún en nuevos contratos) |

> ⚠️ Las hot-wallets distintas de la admin están **sin gas**: cualquier operación on-chain que
dependa de ellas (registro/mint, check-in, quema, anclaje) fallará hasta fondearlas. Las cuentas
clásicas de Anvil (`0xf39F…`, `0x7099…`, etc.) no tienen roles y no son operadores del proyecto.

---

## 3. Credenciales y operadores (versión saneada)

### 3.1 Operadores de la web (`admin_users`)

`admin_users = 1`, `mfa_recovery_codes = 8`, `operator_wallets = 0`, `terminal_operators = 0`.
El único operador es **`admin@hotel.es`** (`DEFAULT_ADMIN_ROLE`, `active=true`). No existe
`recepcion@hotel.es`; no hay cuentas `HOUSEKEEPING` ni `MAINTENANCE`. No hay asociación formal
operador↔wallet en la tabla `operator_wallets`.

| Dato | Estado |
|---|---|
| Usuario | `admin@hotel.es` |
| Rol | `DEFAULT_ADMIN_ROLE` |
| Contraseña / semilla TOTP / códigos de rescate | Entregados en `~/.config/hotel-mcp/operador-admin-hotel.txt` (600), fuera del repo; **no se copian aquí** |
| Acceso | `POST /api/auth/login` + `POST /api/auth/mfa/verify` (TOTP o código de rescate); sesión JWT + cookies |
| Verificación | Login, MFA y `GET /api/auth/session` comprobados el 2026-12-18; `mfa_recovery_codes` = 8 |

### 3.2 Secretos de plataforma (solo nombres)

En `plataforma-anlu-es` (Secret Manager) están, entre otros:
`hotel-admin-private-key`, `hotel-minter-relayer-private-key`, `hotel-anchor-relayer-private-key`,
`hotel-relayer-private-key`, `hotel-reception-private-key`, `hotel-burner-private-key`,
`hotel-jwt-secret`, `hotel-session-secret`, `hotel-aes-secret-key`, `hotel-checkin-secret-key`,
`hotel-ticket-signing-secret`, `hotel-mcp-shared-secret`, `hotel-redis-url`,
`anlu-local-hotel-postgres-password` y `anlu-project-funnel-authkey`.

`anlu.yaml` solo referencia nombres; `DATABASE_URL`, `REDIS_URL` y las URLs de RPC las inyecta el
deployer. No hay credenciales en el compositor ni en este documento.

---

## 4. Servicios e infraestructura (verificado 2026-12-22)

| Servicio | Estado | Endpoint | Verificación |
|---|---|---|---|
| Anvil global | ✅ | `http://10.20.0.11:8545` | `chainId 31337`, cabeza 14 |
| RPC público | ✅ | `https://rpc.tail528be9.ts.net` | `/health` 200, `eth_chainId` `0x7a69` |
| PostgreSQL 17.12 | ✅ | `10.20.0.6:5432`, BD `hotel_nft`, usuario `hotel_app` | `psql` OK; 61 tablas |
| Redis 7.4.12 | ✅ | `10.20.0.12:6379` | `PING` → `PONG` (con secreto `hotel-redis-url`) |
| Web | ✅ | `http://127.0.0.1:4300` · `https://hotel.tail528be9.ts.net/hotel/` | `/api/health` → `{"status":"ok","service":"web","version":"v0.1.3"}` |
| API pública | ✅ | `http://127.0.0.1:4340` · `https://hotel.tail528be9.ts.net/api/` | `/api/health` → 200 |
| Worker | ✅ | `http://127.0.0.1:4310/health` | `ok`, `lag 0`, `lastBlock 14` |
| MCP | ✅ | `http://127.0.0.1:4320` · `https://hotel.tail528be9.ts.net/mcp/` | `/health` → ok, `block 14`; público con allowlist Host/Origin |
| Monitor | ✅ | `http://127.0.0.1:4330/health` | `ok` |

Despliegue: proyecto Compose `anlu-hotel`; estado `/srv/dev/anlu/state/hotel.json` (actualizado
2026-12-22T01:10:46Z, `status ok`). El borde público es el nodo Funnel propio
`hotel.tail528be9.ts.net`; `worker` y `monitor` no se publican.

> Cambio de UI (commit `7f05289`, 2026-12-22): el menú de usuario del back-office
> (`data-testid="admin-session-block"`: sesión, WalletMenu y chips de rol) se reubicó del
> sidebar al navbar superior (distribución AdminLTE); árbol de secciones en
> `docs/ARBOL-SECCIONES.md`.

---

## 5. Cómo comprobar que esto sigue vigente

```bash
export PATH="$HOME/.foundry/bin:$PATH"
cast chain-id --rpc-url http://10.20.0.11:8545
cast block-number --rpc-url http://10.20.0.11:8545

/usr/bin/curl -sS https://hotel.tail528be9.ts.net/hotel/api/health
curl -sS https://hotel.tail528be9.ts.net/api/health
curl -sS https://hotel.tail528be9.ts.net/mcp/health
curl -sS https://rpc.tail528be9.ts.net/health

/srv/dev/anlu/bin/anlu-deploy status /home/anlucorporationses/workspace/hotel-room-mcp-trazable

# BD (sin imprimir la contraseña)
PGPASSWORD="$(gcloud secrets versions access latest --secret=db-master-password \
  --project=plataforma-anlu-es)" PGSSLMODE=disable \
  psql -h 10.20.0.6 -p 5432 -U postgres -d hotel_nft -tAc \
  "select 'rooms='||count(*) from rooms union all select 'nfts='||count(*) from nfts \
   union all select 'sale_events='||count(*) from sale_events \
   union all select 'admin_users='||count(*) from admin_users;"

# Gate local
export PATH="$HOME/.foundry/bin:$PATH"; pnpm verify
```

> La verificación se ejecutó con `cast`, `psql`, `redis-cli`, `curl`, el estado de `anlu-deploy` y
> `pnpm verify`. Los datos de suites son de la pasada local del 2026-12-18.

## 6. Historial

Los documentos anteriores describían un entorno local (Anvil `127.0.0.1:8545`, PostgreSQL/Redis
locales, Cloud Run/GitLab) y contratos `0x9A676…`/`0xa513…`. Ese camino está **retirado**; se
conserva solo como histórico en el repositorio. La fuente vigente es este inventario, la
[propuesta v2.0](../Propuesta_Despliegue_AnluES_v2.0.md) y el resto de documentos actualizados de
esta carpeta.
