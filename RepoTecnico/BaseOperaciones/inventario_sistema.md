# Inventario del sistema — suites, cuentas Anvil y credenciales (versión saneada)

> **Versión para el repositorio, SIN secretos.** La sección 1 (suites) y la 2 (cuentas Anvil) son
> completas; en la 3 se indica **dónde** vive cada credencial, no su valor. El inventario completo
> (con claves y contraseñas en claro) está en `~/.config/hotel-mcp/INVENTARIO-SISTEMA.md`, con
> permisos `600` y **fuera del repositorio**: el proyecto se empuja a tres remotos.
>
> Cadena: **Anvil global de simulación** (chain-id **31337**), no una red pública. Las claves de Anvil
> son las del mnemónico de plataforma y no protegen valor real.
>
> **Actualizado el 2026-11-21** a partir de la cadena viva (bloque 6822), de `/api/nfts` y del
> `.env`. Si rotas credenciales, **regenera este fichero**.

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
> (138 ficheros; 1 skip declarado).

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

## 2. Cuentas desplegadas en el Anvil global (estado 2026-11-21)

**Cadena viva**: Anvil global de `vm-blockchain` · **chain-id 31337** (`0x7a69`) · bloque de consulta
**6822** · `HotelNights` **`0x3829e9ca6a17E3530233FF376F5DF3B1261373FC`** (bloque 6803) ·
`NightAuction` **`0x27f82c0a31FA30c827bd31d978c65e22B82D2f02`** (bloque 6812) · faucet on-chain
`0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` · `treasury()` = acct0 · `paused()` = false ·
`burnBatchMax()` = 50 · RPC público `https://vm-blockchain.tailb951ba.ts.net` (interno: `http://10.140.0.4:8546`).

Las **10 cuentas** se derivan del mnemónico de plataforma (`m/44'/60'/0'/0/N`); sus claves viven fuera
del repositorio (`~/.config/hotel-mcp/anvil-accounts.txt`, 600). Los saldos **no son homogéneos**:
acct0–acct4 tienen ~9999 ETH y acct5–acct9, ~9999 ETH (recargadas tras el reinicio del 2026-11-19).

| # | Dirección | Saldo actual | Roles on-chain (verificados) | Uso |
|---|---|---|---|---|
| 0 | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | ~9999 ETH | `TREASURER_ROLE` | Desplegador y `treasury()` |
| 1 | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | ~9999 ETH | `DEFAULT_ADMIN_ROLE`, `MINTER_ROLE`, `PAUSER_ROLE`, `TREASURER_ROLE`, `ROYALTY_ADMIN_ROLE`, `AUCTION_ADMIN_ROLE` | **Admin del panel** y hot-wallet de acuñación/pausa/tesorería/royalty/subastas |
| 2 | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | ~9999 ETH | `BURNER_ROLE` | Quema programada (clave en `hotel-burner-private-key`) |
| 3 | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | ~9999 ETH | `RECEPTION_ROLE` | Recepción (`markCheckedIn`) |
| 4 | `0xf100d77F47B9ffF6a42C8b69Fe28295100B2C828` | ~9999 ETH | — (huésped) | 2 noches (`10120261216`, `21020270120`) |
| 5 | `0x2AeC7ad2C612BF3F4F09DD8d845DBaE673621f40` | ~9999 ETH | — (huésped) | 1 noche (`10820261223`) |
| 6 | `0xcE6E11e1260a16e1F92eA4F7DABF5D8b2f10C7EC` | ~9999 ETH | — (huésped) | 1 noche (`11820261230`) |
| 7 | `0x4d847937C12B289c2e3D6F3F08564c5ed008AE3a` | ~9999 ETH | — (huésped) | 1 noche (`12420270106`) |
| 8 | `0x63D6F5fCf959e1464544Be8cBB71D19c710EbFe6` | ~9999 ETH | — (huésped) | 1 noche (`20220270113`) |
| 9 | `0x7fE1B8BBFb363208104F396CDA095aA44ef1EA51` | ~9999 ETH | — (huésped) | 0 noches (vendió `21020270120`) |

### Cuáles usa el **sistema** y cuáles son **usuarios**

- **Cuentas del sistema (hot-wallets, 0–3)**:
  - **0** — desplegador y tesorería; conserva `TREASURER_ROLE`.
  - **1** — **administrador** (`DEFAULT_ADMIN_ROLE`) y hot-wallet operativa del panel: acuñación
    (`MINTER`), pausa (`PAUSER`), tesorería (`TREASURER`) y royalty (`ROYALTY_ADMIN`).
  - **2** — quema (`BURNER`); su clave está en el secreto `hotel-burner-private-key` y la usa el
    planificador del worker (12:00 Europe/Madrid).
  - **3** — recepción (`RECEPTION`), para el ancla de check-in.
- **Cuentas de usuario (4–9)**: huéspedes/compradores. No tienen roles; acct4–acct8 conservan una
  noche cada una (acct4 dos) y acct9 vendió la suya en reventa.
- **Inventario hoy**: **6 noches vivas**, todas `SOLD`; las 50 de la ventana `2026-11-17` fueron
  quemadas. No hay noches `AVAILABLE` en el catálogo.

### Gobernanza (estado y pendiente)

- `DEFAULT_ADMIN_ROLE` está en **acct1**; acct0 quedó solo con `TREASURER_ROLE`.
- Roles operativos separados: `MINTER`/`PAUSER`/`TREASURER`/`ROYALTY_ADMIN` en acct1, `BURNER` en
  acct2 y `RECEPTION` en acct3.
- **Pendiente de mínimo privilegio estricto**: acct1 acumula administración y operación. Para separar
  funciones hay que conectar la hot-wallet correcta en cada pantalla o añadir un **relayer en
  servidor** que firme las operaciones privilegiadas.

## 3. Credenciales de los operadores

### 3.1 Off-chain (usuarios de la plataforma, tabla `admin_users`)

Dos operadores, ambos **activos**, dados de alta el 2026-09-25:

#### Operador `admin@hotel.es` — rol `DEFAULT_ADMIN_ROLE` (owner)

| Campo | Valor |
|---|---|
| Usuario | `admin@hotel.es` |
| Contraseña | `«redactado — ver fichero protegido, línea 84»` |
| Semilla TOTP | `«redactado — ver fichero protegido, línea 86»` |
| URI para el authenticator | `«redactado — ver fichero protegido, línea 85»` |
| Códigos de rescate | `«redactado — ver fichero protegido, línea 87»` |
| QR | `~/.config/hotel-mcp/totp-admin.png` |
| Cartera Anvil | #1 0x9423e32e170E36dD5B33819629fB33bdaAA15cEF |
| Verificado | Sí: login + TOTP correctos (sesión `DEFAULT_ADMIN_ROLE`) |

#### Operador `recepcion@hotel.es` — rol `RECEPTION_ROLE`

| Campo | Valor |
|---|---|
| Usuario | `recepcion@hotel.es` |
| Contraseña | `«redactado — ver fichero protegido, línea 94»` |
| Semilla TOTP | `«redactado — ver fichero protegido, línea 96»` |
| URI para el authenticator | `«redactado — ver fichero protegido, línea 95»` |
| Códigos de rescate | `«redactado — ver fichero protegido, línea 97»` |
| QR | `~/.config/hotel-mcp/totp-recepcion.png` |
| Cartera Anvil | #3 0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41 |
| Verificado | Sí: login + TOTP correctos (sesión `RECEPTION_ROLE`) |

> Acceso: `POST /api/auth/login` (usuario + contraseña) y `POST /api/auth/mfa/verify` (código TOTP de 6
> dígitos o un código de rescate). La contraseña **no** se guarda en claro en la base: se verifica con
> `scrypt`; el MFA es obligatorio.

### 3.2 On-chain (carteras y claves)

| Cartera | Dirección | Clave privada | Variable | Rol on-chain vigente |
|---|---|---|---|---|
| Desplegador / tesorería | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | `«mnemónico de plataforma, fuera del repo»` | `DEPLOYER_PRIVATE_KEY` | `TREASURER` · es `treasury()` |
| Admin / operador del panel | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | `«mnemónico de plataforma, fuera del repo»` | `MINTER_RELAYER_PRIVATE_KEY` | `DEFAULT_ADMIN`, `MINTER`, `PAUSER`, `TREASURER`, `ROYALTY_ADMIN` |
| Hot-wallet de quema | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | `«mnemónico de plataforma, fuera del repo»` | `BURNER_WALLET_PRIVATE_KEY` / `BURNER_BOT_PRIVATE_KEY` | `BURNER` (en GCP: secreto `hotel-burner-private-key`) |
| Hot-wallet de recepción | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | `«mnemónico de plataforma, fuera del repo»` | `RECEPTION_WALLET_PRIVATE_KEY` | `RECEPTION` |

**Emparejamiento operador ↔ cartera:** `admin@hotel.es` → cuenta **1**;
`recepcion@hotel.es` → cuenta **3**.

> ✅ **Coherencia verificada (2026-11-19)**: acct1 tiene `DEFAULT_ADMIN_ROLE`; acct3 tiene
> `RECEPTION_ROLE`. El check-in debe firmarse con la cuenta 3. La cuenta 0 ya **no** conserva roles
> operativos salvo `TREASURER_ROLE`.

### 3.3 Otras credenciales de infraestructura (misma carpeta protegida)

| Fichero | Contenido |
|---|---|
| `~/.config/hotel-mcp/db-password` | Contraseña del usuario de PostgreSQL (`hotel_admin`) |
| `~/.config/hotel-mcp/redis-password` | Contraseña de Redis |
| `~/.config/hotel-mcp/DESPLIEGUE-GCP.md` | Notas del despliegue |
| GCP Secret Manager (`plataforma-txbarlovento`) | `hotel-database-url`, `hotel-redis-url`, `hotel-jwt-secret`, `hotel-session-secret`, `hotel-aes-secret-key`, `hotel-checkin-secret-key`, `hotel-ticket-signing-secret`, `hotel-mcp-shared-secret`, `hotel-burner-private-key`, `hotel-db-password`, `PGADMIN_PASSWORD`, `opcode-gateway-api-key` |

> La BD vigente ya no es Cloud SQL: es **PostgreSQL 18 en Docker** en `vm-databases` (10.140.0.2:5433,
> BD `hotel_nft`, usuario `hotel_admin`). El secreto sigue llamándose `hotel-database-url`.

---

## 4. Cómo comprobar que esto sigue vigente

```bash
# Roles y cuentas on-chain (lectura)
cast call 0x3829e9ca6a17E3530233FF376F5DF3B1261373FC \
  "hasRole(bytes32,address)(bool)" \
  0x0000000000000000000000000000000000000000000000000000000000000000 \
  0x9423e32e170E36dD5B33819629fB33bdaAA15cEF \
  --rpc-url https://vm-blockchain.tailb951ba.ts.net

# Estado público de la aplicación
curl -s https://hotel-mcp-web-szrmcf2hja-ew.a.run.app/health/ready | jq
curl -s https://hotel-mcp-worker-szrmcf2hja-ew.a.run.app/health | jq
curl -s 'https://hotel-mcp-web-szrmcf2hja-ew.a.run.app/api/nfts?limit=200' | jq '.total, (.items|group_by(.status)|map({status:.[0].status,n:length}))'

# Operadores inscritos (requiere sesión)
curl -s -b cookies.txt https://hotel-mcp-web-szrmcf2hja-ew.a.run.app/api/admin/system/users | jq

# Suites
pnpm test                 # Vitest (shared, web, worker, mcp, monitor)
pnpm --filter @hotel/web test:e2e
```
