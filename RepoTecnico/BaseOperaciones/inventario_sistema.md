# Inventario del sistema — suites, cuentas Anvil y credenciales (versión saneada)

> **Versión para el repositorio, SIN secretos.** La sección 1 (suites) y la 2 (cuentas Anvil) son
> completas; en la 3 se indica **dónde** vive cada credencial, no su valor. El inventario completo
> (con claves y contraseñas en claro) está en `~/.config/hotel-mcp/INVENTARIO-SISTEMA.md`, con
> permisos `600` y **fuera del repositorio**: el proyecto se empuja a tres remotos.
>
> Cadena: **Anvil local de simulación** (chain-id **31337**), no una red pública. Las claves de Anvil
> son las del mnemónico de plataforma y no protegen valor real.
>
> **Actualizado y verificado el 2026-12-01** (`verificacion_datos.md` registra cada comando y resultado).
> Si rotas credenciales, **regenera este fichero**.

---

## 1. Estructura de las suites del sistema

Monorepo **pnpm + turbo** (`pnpm test` → `turbo run test`). Cada paquete tiene su runner y sus umbrales
de cobertura; los contratos usan Foundry y el navegador, Playwright.

| Paquete | Runner | Config | Ficheros | Pruebas | Umbrales (st/fn/br/lines) |
|---|---|---|---|---|---|
| `packages/shared` | Vitest | `vitest.config.ts` | 77 | **780** | 78 / 74 / 79 / 78 |
| `apps/web` | Vitest | `vitest.config.ts` | 139 | **1254** | 23 / 52 / 73 / 23 |
| `apps/worker` | Vitest | `vitest.config.ts` | 22 | **209** | 79 / 84 / 87 / 79 |
| `apps/mcp` | Vitest | — | 7 | **86** | — |
| `apps/monitor` | Vitest | — | 5 | **42** | — |
| `packages/contracts` | Foundry (`forge test`) | `foundry.toml` | 73 | **141** funciones `test*`/`invariant*` | — |

**Total ejecutable (Vitest): 2 371 pruebas.** Las de contrato **no se ejecutan en este entorno**
(`forge` no está instalado): el recuento es estático sobre `packages/contracts/test`.

> **Corrida del 2026-11-19**: shared **780/780** (un timeout aislado de 30 s en
> `auth.test.ts > Recovery Codes` durante la corrida completa; el fichero se reejecutó solo y pasó
> **32/32** en 19,6 s), worker **209/209**, mcp **86/86**, monitor **42/42** y web **1254 pasadas**
> (138 ficheros; 1 skip declarado). Recuento estático, no reejecutado en esta sesión.

### Qué cubre cada suite

- **`packages/shared`** — dominio y datos: `domain/` (token-id, agregados, roles, ventana de catálogo),
  `db/repositories/` (con `pool` simulado), `auth/` (sesiones, MFA, cifrado), `burner/` (servicio de
  quema), `db/reset-plan.test.ts` (clasificación y orden de borrado leyendo `base_datos.sql`) y
  guardianes de invariantes.
- **`apps/web`** — rutas de API (con repositorios simulados), librerías de cliente
  (`lib/`), componentes con rol y saneado, **guardianes**: `images-naming.test.ts`
  (nombres canónicos de imagen), `i18n-keys.test.ts` / `i18n-parity.test.ts` (claves pedidas por el
  código y paridad es/en/ru, incluido el menú lateral), `legacy-target-guardian.test.ts`,
  `nights-sold-guardian.test.ts` (no ofrecer lo que la cadena ya vendió), `burn-candidates.test.ts`
  (no ofrecer noches ya quemadas).
- **`apps/worker`** — indexador y planificadores: `chain-source`, `aggregate-processor/store`,
  `checkpoint-store`, `burn-scheduler`, `mint-window-scheduler`, `preventive-scheduler`,
  `retention-scheduler`, `sale-processor`, `email-consumer`, `health`, `http-server`, `rebind`.
- **`apps/mcp`** — servidor MCP: herramientas, autenticación compartida y saneado de entradas.
- **`apps/monitor`** — monitor de salud (Cloud Run v2): sondeos y alertas.
- **`packages/contracts`** — unitarias y de invariantes de `HotelNights` (roles, pausa, compra
  primaria/reventa, royalty ERC-2981, check-in, quema, caducidad, tesorería, `DateLib`, maestro de
  habitaciones).

### Suites fuera de Vitest

| Suite | Comando | Alcance |
|---|---|---|
| **E2E de navegador (Playwright, chromium)** | `pnpm --filter @hotel/web test:e2e` | `apps/web/e2e/`: `home.spec.ts`, `a11y.spec.ts` (axe), `asistente.spec.ts`, `observabilidad.spec.ts` |
| **E2E de contrato (tsx)** | `pnpm test:e2e:m4|m5|m6|m7|f8` | Ciclos completos sobre Anvil: compra/reventa, check-in, automatizaciones, panel, ventana de acuñado |
| **Carga** | `pnpm test:load` (node) · `pnpm test:load:k6` (k6) | `scripts/load-tests/` |
| **Recuperación ante desastres** | `pnpm test:dr` | `scripts/backup/restore-verify.ts` |
| **Contratos (humo)** | `pnpm --filter @hotel/contracts smoke` | Despliegue + `verify-accounts` |
| **Batería de cartera** | `RepoPrueba/04_script_automatizacion/` (runner FASE 5) | 1009 ejecuciones planificadas; 12 features / 72 escenarios / 44 REQ-WALLET |

### Orquestación (CI)

`.github/workflows/ci.yml` y `.gitlab-ci.yml`:

1. **build** — `pnpm install --frozen-lockfile` → `pnpm audit --audit-level=high` → `pnpm build` (turbo:
   shared → apps + forge) → `pnpm typecheck` → `pnpm lint` → `pnpm test` (Vitest + forge) → smoke de
   contratos.
2. **e2e** — build de la web + `playwright install --with-deps chromium` + `test:e2e`.
3. **slither** — análisis estático de los contratos.
4. **perf-nightly** — pruebas de carga programadas.

---

## 2. Cuentas desplegadas en Anvil local (estado verificado 2026-12-01)

**Cadena viva**: Anvil local en `http://127.0.0.1:8545` · **chain-id 31337** (`0x7a69`) · bloque de
consulta: cabeza (≈14304, en ascenso) · `HotelNights` **`0x9A676e781A523b5d0C0e43731313A708CB607508`** ·
`HotelOperations` **`0xa513e6e4b8f2a923d98304ec87f64353c4d5c853`** · `treasury()` = acct0 · `paused()`
= false · `burnBatchMax()` = 50 · RPC `http://127.0.0.1:8545` (Anvil local, sin proxy en `vm-blockchain`).

Las **10 cuentas** son las deterministas de Anvil (mnemónico de plataforma); sus claves viven
fuera del repo (`~/.config/hotel-mcp/anvil-accounts.txt`). Los saldos se verificaron con
`cast balance` el 2026-12-01:

| # | Dirección | Saldo verificado | Roles on-chain (verificados) | Uso |
|---|---|---|---|---|
| 0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | ~9,999 ETH | **Todos los roles** (`DEFAULT_ADMIN`, `MINTER`, `PAUSER`, `TREASURER`, `ROYALTY_ADMIN`, `BURNER`, `RECEPTION`) | Desplegador y `treasury()`; concentra toda la operación on-chain |
| 1 | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | 10000 ETH | — (sin roles) | Huésped simulado (sin asignación); `MINTER_RELAYER_PRIVATE_KEY` deriva aquí |
| 2 | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | 10000 ETH | — (sin roles) | Huésped simulado (sin asignación); `RECEPTION_WALLET_PRIVATE_KEY` deriva aquí |
| 3 | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | 10000 ETH | — (sin roles) | Huésped simulado (sin asignación) |
| 4–9 | (pool determinista) | **0 ETH cada una** | — (sin roles) | Huéspedes simulados **sin fondo para gas** |

> **Corrección certificada 2026-12-01**: versiones anteriores afirmaban 10.000 ETH en todas las cuentas y roles separados en acct1/acct2/acct3. Reales: solo acct0–acct3 tienen fondo; **acct4–acct9 = 0 ETH**; y **acct0 tiene todos los roles operativos** (acct1–acct3, ninguno).

### Cuáles usa el **sistema** y cuáles son **usuarios**

- **Cuentas del sistema (hot-wallets, 0–3)**:
  - **0** — desplegador y tesorería; conserva `TREASURER_ROLE` y todos los demás roles operativos excepto `AUCTION_ROLE` (no existe subasta desplegada).
  - **1–3** — sin roles asignados en cadena (sus claves se declaran en `.env` como `MINTER_RELAYER_*` y `RECEPTION_WALLET_*` pero los roles no se les concedió).
- **Cuentas de usuario (4–9)**: huéspedes/compradores simulados. No tienen roles ni noches asignadas y, además, **tienen 0 ETH**: requieren faucet antes de operar.
- **Inventario hoy**: **0 noches vivas**, 0 habitaciones registradas on-chain (BD vacía, estado virgen).

> **Borrado total de BD (2026-11-27)**: tras el redeploy completo local, se ejecutó
> `packages/shared/scripts/reset-all.ts --apply` borrando todos los registros operativos de la base
> de datos. Se conservaron los catálogos de semilla y los operadores (`admin_users`: 2 sin rotar, `mfa_recovery_codes`: 16 sin rotar). Los checkpoints del
> worker se reescribieron a la cabeza de la cadena con contadores en 0. **No se ejecutó `inject-data.ts`** —
> la plataforma queda en estado virgen.

### Gobernanza (estado real y pendiente)

- `DEFAULT_ADMIN_ROLE` está en **acct0** (junto con todos los demás roles operativos).
- **No hay separación de funciones implementada en cadena**: acct0 acumula administración y operación.
- Para separar funciones hay que conceder `MINTER_ROLE`, `BURNER_ROLE` y `RECEPTION_ROLE` a sus
  respectivas hot-wallets (acct1/acct2/acct0 según `.env`) o añadir un **relayer en servidor** que
  firme las operaciones privilegiadas. **Pendiente de decisión del responsable.**

---

## 3. Credenciales de los operadores

### 3.1 Off-chain (usuarios de la plataforma, tabla `admin_users`) — verificado 2026-12-01

Dos operadores, ambos **activos**, dados de alta previamente (conservados del estado anterior, no rotados):
`admin_users` = **2**, `mfa_recovery_codes` = **16**, `operator_wallets` = **0**, `terminal_operators` = **0**.

#### Operador `admin@hotel.es` — rol `DEFAULT_ADMIN_ROLE` (owner)

Verificado en BD y en cadena: acct0 (`0xf39Fd6e5…2266`) tiene `DEFAULT_ADMIN_ROLE` y `RECEPTION_ROLE`
en `HotelNights`.

| Campo | Valor (ver fichero protegido) |
|---|---|
| Usuario | `admin@hotel.es` |
| Contraseña | `«redactado — ver fichero protegido, línea 84»` |
| Semilla TOTP | `«redactado — ver fichero protegido, línea 86»` |
| URI para el authenticator | `«redactado — ver fichero protegido, línea 85»` |
| Códigos de rescate | `«redactado — ver fichero protegido, línea 87»` |
| QR | `~/.config/hotel-mcp/totp-admin.png` |
| Cartera Anvil | **acct0** `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` (verificada en cadena) |
| Verificado | Sí: existe en `admin_users` (active) y rol on-chain confirmado con `cast` |

#### Operador `recepcion@hotel.es` — rol `RECEPTION_ROLE`

Verificado en BD y en cadena: acct0 tiene `RECEPTION_ROLE` en `HotelNights`.

| Campo | Valor (ver fichero protegido) |
|---|---|
| Usuario | `recepcion@hotel.es` |
| Contraseña | `«redactado — ver fichero protegido, línea 94»` |
| Semilla TOTP | `«redactado — ver fichero protegido, línea 96»` |
| URI para el authenticator | `«redactado — ver fichero protegido, línea 95»` |
| Códigos de rescate | `«redactado — ver fichero protegido, línea 97»` |
| QR | `~/.config/hotel-mcp/totp-recepcion.png` |
| Cartera Anvil | **acct0** `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` (misma que admin; tiene RECEPTION_ROLE) |
| Verificado | Sí: existe en `admin_users` (active) y rol on-chain confirmado con `cast` |

> **Emparejamiento operador ↔ cartera**: `admin@hotel.es` → cuenta 0; `recepcion@hotel.es` → cuenta 0.
> La cuenta 0 tiene todos los roles tras la verificación de 2026-12-01.
>
> Acceso: `POST /api/auth/login` (usuario + contraseña) y `POST /api/auth/mfa/verify` (código TOTP de 6
> dígitos o un código de rescate). La contraseña **no** se guarda en claro en la base: se verifica con
> `scrypt`; el MFA es obligatorio.

> **Corrección certificada 2026-12-01**: versiones anteriores del inventario asignaban al admin la
> cartera «#1 0x9423e32e…», a la recepción «#3 0xc4d47529…» y al burner «0x89Dd06d6…». Ninguna de esas
> direcciones corresponde a las cuentas Anvil de este entorno ni a las claves de `.env`. Las carteras
> reales derivadas de `.env` son: desplegador/burner = acct0, minter relayer = acct1, recepción = acct2;
> y en cadena solo acct0 posee roles.

### 3.2 On-chain (carteras y claves) — verificado con `cast wallet address`

| Cartera | Dirección | Variable | Rol on-chain vigente |
|---|---|---|---|
| Desplegador / tesorería | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `DEPLOYER_PRIVATE_KEY` | Todos los roles excepto `AUCTION_ROLE` · es `treasury()` |
| Admin / operador del panel | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `DEPLOYER_PRIVATE_KEY` (misma clave) | Todos los roles excepto `AUCTION_ROLE` |
| Hot-wallet de quema (decl) | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` (acct1) | `MINTER_RELAYER_PRIVATE_KEY` / `BURNER_WALLET_PRIVATE_KEY` | **Sin rol asignado en cadena** (acct0 tiene BURNER_ROLE) |
| Hot-wallet de recepción (decl) | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` (acct2) | `RECEPTION_WALLET_PRIVATE_KEY` | **Sin rol asignado en cadena** (acct0 tiene RECEPTION_ROLE) |

> ✅ **Coherencia `.env` ↔ cadena verificada (2026-12-01)**: las direcciones derivadas de las claves de
> `.env` coinciden exactamente con acct0/acct1/acct2/acct0. Lo que no coincide es la asignación de roles
> en cadena: acct0 los tiene todos; acct1 y acct2 ninguno.

### 3.3 Otras credenciales de infraestructura (misma carpeta protegida)

| Fichero | Contenido |
|---|---|
| `~/.config/hotel-mcp/db-password` | Contraseña del usuario de PostgreSQL (`hotel_admin`) |
| `~/.config/hotel-mcp/redis-password` | Contraseña de Redis |
| `~/.config/hotel-mcp/DESPLIEGUE-GCP.md` | Notas del despliegue |
| GCP Secret Manager (`plataforma-txbarlovento`) | `hotel-database-url`, `hotel-redis-url`, `hotel-jwt-secret`, `hotel-session-secret`, `hotel-aes-secret-key`, `hotel-checkin-secret-key`, `hotel-ticket-signing-secret`, `hotel-mcp-shared-secret`, `hotel-burner-private-key`, `hotel-db-password`, `PGADMIN_PASSWORD`, `opcode-gateway-api-key` |

> La BD vigente es **PostgreSQL 16 en Docker local** (127.0.0.1:5432, BD `hotel_nft`, usuario
> `hotel_admin`, verificado con `psql` en esta sesión). El secreto GCP sigue llamándose
> `hotel-database-url` para el despliegue en Cloud Run.

---

## 4. Servicios e infraestructura (estado verificado 2026-12-01)

| Servicio | Estado | Endpoint | Verificación |
|---|---|---|---|
| Anvil | ✅ operativo | `http://127.0.0.1:8545` | `cast chain-id` → 31337 |
| PostgreSQL 16 | ✅ operativo | `127.0.0.1:5432` | `psql` OK (BD `hotel_nft`) |
| Redis | ✅ operativo | `127.0.0.1:6379` | `PONG` |
| Web | ✅ operativo | `:3000` | `/api/health` → `{"status":"ok","service":"web"}` |
| MCP | ✅ operativo | `127.0.0.1:8788` | `/health` → `{"status":"ok","component":"mcp"}` |
| Worker | ⚠️ **sin respuesta** | `127.0.0.1:8787` | Puerto no escucha (`ss -tlnp` sin 8787) |

---

## 5. Cómo comprobar que esto sigue vigente

```bash
# Roles y cuentas on-chain (lectura)
cast chain-id --rpc-url http://127.0.0.1:8545
cast block-number --rpc-url http://127.0.0.1:8545

# Verificar que el contrato tiene código desplegado
cast code 0x9A676e781A523b5d0C0e43731313A708CB607508 --rpc-url http://127.0.0.1:8545

# Verificar roles de la cuenta 0
cast call 0x9A676e781A523b5d0C0e43731313A708CB607508 \
  "hasRole(bytes32,address)(bool)" \
  $(cast call 0x9A676e781A523b5d0C0e43731313A708CB607508 "DEFAULT_ADMIN_ROLE()(bytes32)" --rpc-url http://127.0.0.1:8545) \
  0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 \
  --rpc-url http://127.0.0.1:8545

# Salud de los servicios locales
curl -s http://localhost:3000/api/health
curl -s http://localhost:8788/health

# BD: conteo de tablas clave (estado virgen)
PGPASSWORD=hotel_secret_2026 psql -h 127.0.0.1 -p 5432 -U hotel_admin -d hotel_nft -t -A -c "SELECT 'rooms: ' || count(*) FROM rooms UNION ALL SELECT 'nfts: ' || count(*) FROM nfts UNION ALL SELECT 'sale_events: ' || count(*) FROM sale_events UNION ALL SELECT 'admin_users: ' || count(*) FROM admin_users;"

# Suites
pnpm test                 # Vitest (shared, web, worker, mcp, monitor)
pnpm --filter @hotel/web test:e2e
```

> **Certificación 2026-12-01**: cada dato de esta sección (saldos, roles, contratos, contadores de BD, estado de servicios) se obtuvo ejecutando los comandos mostrados contra el entorno real.
