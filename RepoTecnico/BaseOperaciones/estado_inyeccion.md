# Estado de la inyección de datos · @InyectaDatos

> Memoria de avance del skill. Actualizar en cada paso.
> **Última actualización: 2026-11-21** (release `v4-txblv-13`; estado de la cadena y de la BD
> reverificado on-chain y por API). El estado vigente está en la última sección; las secciones
> anteriores se conservan como historia.

## Avance

| Paso | Estado | Notas |
|---|---|---|
| 1. Análisis / `estructura_datos.md` | ✅ hecho (actualizado 2026-11-19) | Alta de habitación (§1–§4) + mapa completo de la BD y de la cadena (§6). Personal en `estructura_datos_personal.md` |
| 2. Casos de uso / `casos_uso_inyeccion.md` | ⏳ pendiente | No existe todavía. Reutilizar `docs/CASOS-DE-USO.md` y `RepoTecnico/casos_uso/` |
| 3. Cuentas / `cuentas_anvil.md` | ✅ hecho | Ver below |
| 4. Asignación de roles | ✅ hecho | Cuentas 0–3 internas confirmadas; huéspedes simulados = cuentas 4–9 (aprobado) |
| 5. Plan de inyección | ✅ aprobado | Plan completo aprobado por el usuario (P1-P3 + huéspedes 4-9 + fases) |
| 6. Script | ✅ ejecutado | Reutilizado y adaptado `inject-data.ts`: dry-run OK, inyección real cadena+BD, 2 check-ins manuales |

## Paso 3 · Registro (2026-02-27)

- Anvil **no estaba en marcha**; se arrancó una instancia limpia:
  `anvil --chain-id 81234 --block-time 2` (job en segundo plano, sesiones
  DSH). ⚠️ Reinicios futuros pierden el estado.
- Consultado con `cast`: chain-id 81234, 10 cuentas, balances 10.000 ETH,
  nonces 0. Detalle completo en [`cuentas_anvil.md`](cuentas_anvil.md).
- **Hallazgo 1 (corregido)**: el `.env` **sí coincide** con las cuentas Anvil 0–3
  (verificado con `cast wallet address`). La alarma inicial era un error de la
  documentación, que mostraba prefijos de clave como si fueran direcciones;
  manual corregido. Decisión A = sin cambios en `.env`.
- **Hallazgo 2**: la cadena está recién creada: `HotelNights` **no está
  desplegado** (`cast code` → vacío). Requerido redespliegue antes de inyectar.
- **Hallazgo 3**: Redis (`:6379`) no responde; PostgreSQL (`:5432`) sí.

## Decisiones del usuario (Paso 4, 2026-02-27)

1. **Opción A aprobada** — tras la verificación resultó que `.env` ya era
   correcto: no hay cambios; se corrigió el manual de variables que inducía a
   error (direcciones reales de cuentas 1–3 documentadas).
2. **Huéspedes simulados**: cuentas Anvil 4–9 del pool determinista,
   financiadas vía faucet.

## Ejecución del plan (P1–P6, 2026-02-27)

- P1 ✅ redespliegue `HotelNights` (bloque 20) + `sync` + `.env`
  (`NEXT_PUBLIC_DEPLOYMENT_BLOCK=20`); roles verificados con `cast`.
- P2 ✅ Redis 7.0.15 sin root (`.deb` extraído → `/tmp/redis7`).
- P3 ✅ faucet con 100 ETH y huéspedes 4–9 con 20 ETH.
- Adaptación ✅: `dev-accounts.ts` (pool 0–9) + `inject-data.ts` (roles por
  hot-wallet, compradores 4–9, reventa 7→4). Typecheck: sin tsconfig en contracts;
  validado por ejecución (dry-run + real).
- Inyección ✅ cadena: 50 habitaciones, 6 mints, 6 ventas, 1 reventa (royalty
  0.0075 ETH retenido; vendedor 0.1425 ETH pendiente). BD ✅: 50 `rooms`,
  operadores `admin@hotel.es` / `recepcion@hotel.es` (credenciales impresas una
  vez, respaldadas fuera del repo en `/tmp/operadores-inyeccion-local.txt`).
- Check-ins ✅ (2, firmados por la hot-wallet 3). Quema ⏸ omitida (sin noches
  caducadas en cadena recién creada).

## Pendientes

1. **Servicios volátiles**: tras un reinicio del entorno, volver a levantar
   anvil/redis/postgres y redesplegar (pasos reproducibles en `cuentas_anvil.md` §4).
2. **Quema programada**: demostrar con noches caducadas (o `BURN_INTERVAL_MS` en
   dev) cuando el worker esté en marcha.
3. **Multisig Gnosis Safe** (B-7) sigue fuera de alcance.

## Tarea en curso · Personal del hotel (2026-10-05)

| Paso | Estado | Notas |
|---|---|---|
| 1. Análisis / `estructura_datos_personal.md` | ✅ hecho | Diccionario de `admin_users` + `mfa_recovery_codes`, roles (D-56), validaciones, `provisionUser` y capa B sin FK |
| 2. Casos de uso | ✅ reutilizados | CU-42 (Sistemas → Usuarios, `docs/SRS.md:376`); sin documento nuevo |
| 5. Plan de inyección | ⏳ esperando decisiones | 1) alcance A/B · 2) vía API o BD · 3) plantilla de personas |
| 6. Script `scripts/personal.ts` | ⏳ pendiente | Se genera tras aprobar el plan |

> Estado real de partida: existen `admin@hotel.es` (owner) y `recepcion@hotel.es` (recepción) del
> `inject-data.ts`; **housekeeping y mantenimiento no tienen cuenta todavía**. Ninguna cuenta es
> borrable: la baja es `active = false`.


---

## Inyección `@planta` — esquema de habitaciones (2026-10-05)

**Estado: EJECUTADA en producción.** 40 habitaciones creadas con su foto y sus servicios.

### Qué hace el script

`scripts/planta.ts` (**@planta**, exclusivo de este proyecto) crea la planta aprobada por el
responsable y registra en off-chain la dirección de la foto de cada habitación.

| | Detalle |
|---|---|
| Habitaciones | **40** · plantas **1, 2, 3 y 4** · 10 por planta |
| Reparto por planta | `x01`–`x03` **dobles** · `x04`–`x05` **suites** · `x06`–`x10` **simples** |
| Precios | simple **0,06 ETH** · doble **0,10 ETH** · suite **0,80 ETH** |
| Estado inicial | `DRAFT` (publicar es un caso de uso aparte) |
| Servicios | Los 8 del catálogo. Los que no tienen código (servicio a la habitación, escritorio, jacuzzi, iluminación graduable, vistas a la piscina) van **en la descripción**, como se acordó |
| Fotos | Una imagen **por tipo** de `docs/imagenes/`, materializada con el nombre canónico de cada habitación y registrada en `room_images` |

### Cómo se ejecuta

```bash
# Modo seco (imprime el plan; no crea nada)
pnpm --filter @hotel/shared exec tsx ../../scripts/planta.ts

# Ejecución real (pide confirmación; --yes para no interactivo)
export ADMIN_USER=… ADMIN_PASSWORD=… ADMIN_TOTP_SECRET=…
pnpm --filter @hotel/shared exec tsx ../../scripts/planta.ts --apply

# Solo las fotos
pnpm --filter @hotel/shared exec tsx ../../scripts/planta.ts --images-only --yes
```

Registro de cada ejecución: `.deploy-logs/planta-<fecha>.log` (ignorado por git).

### Lecciones operativas (importantes para la próxima inyección)

1. **Límite del borde (WAF).** El alta en ráfaga devuelve **HTTP 429** («Edge WAF Rate Limit»). El
   script ya reintenta con retroceso exponencial y espacia las altas, **pero lo decisivo** fue
   consultar primero el listado y no enviar altas de habitaciones que ya existen: 37 respuestas `409`
   consumían la cuota y la petición siguiente recibía el 429.
2. **Idempotencia.** Volver a ejecutarlo es seguro: omite lo que ya existe (consulta previa) y no
   duplica fotos.
3. **Las fotos se sirven desde el contenedor.** La subida por la API escribe el fichero en la
   instancia que atiende la petición; para que esté garantizado en todas las instancias y sobreviva a
   un redespliegue, los 40 ficheros se guardan también en `docs/imagenes/` del repositorio (viajan en
   la imagen de la web).

### Resultado verificado (producción)

| Comprobación | Resultado |
|---|---|
| Habitaciones | **40** (101–110, 201–210, 301–310, 401–410) · 12 dobles · 8 suites · 20 simples |
| Ficha doble (101) | planta 1 · 4 personas · 2 camas · 26 m² · balcón · 0,10 ETH · WIFI/AC/TV/baño privado/balcón/calefacción |
| Ficha suite (104) | planta 1 · 2 personas · cama king · 42 m² · vista GARDEN · 0,80 ETH · + minibar · salón y terraza |
| Ficha simple (106) | planta 1 · 2 personas · 18 m² · 0,06 ETH · WIFI/AC/TV/baño privado/calefacción |
| Fotos | Las 40 con su fila en `room_images` (`is_cover`) y servidas por `/api/rooms/images/<fichero>` |

## Nueva inyección en producción `plataforma-txbarlovento` (2026-11-12)

**Entorno**: cadena Anvil de `vm-blockchain` vía proxy público Cloud Run (chainId 31337),
contrato `HotelNights` `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` (bloque 112677), BD Cloud SQL `hotel-mcp-pg` (PostgreSQL 18,
IP privada). Ejecución local desde `vm-dsh-dev`: RPC por el proxy y **BD por túnel IAP + Auth Proxy
privado** montado temporalmente en `hotel-mcp-redis` (`--private-ip`, puerto 15432; IAP → localhost).
Recursos temporales retirados tras la ejecución (túnel, proxy, regla `allow-csp-iap`, tag `csp`).

> **Historia (actualizada 2026-11-15).** Esta inyección del 2026-11-12 se hizo sobre el
> `HotelNights` `0xffA2…eedD` (Bloque 112677) de la cadena Anvil que corría entonces. El Anvil
> global se reinició (2026-11-13, service `anvil.service` en `vm-blockchain`; reinicio operativo
> reportado el 2026-11-15) y la cadena quedó vacía de inventario (12 logs de bootstrap, 0 Mint,
> 0 AuctionCreated, `isRoomRegistered(101/201)=false`). Se redesplegaron los contratos:
> `HotelNights` `0xC28A41F6…80866` (bloque 112677) y `NightAuction` `0x74Cfa457…a9b1e` (bloque 112785),
> con roles ya verificados (acct1 = admin/PAUSER/MINTER, acct2 = BURNER, acct3 = RECEPTION). Los
> datos of-chain (BD) siguen vivos; las apps (web/worker/mcp) **aún apuntan al contrato viejo**
> `0xffA2…eedD` y la BD sirve una fila huérfana (`10120261226`); el redeploy de apps y la
> reinyección de datos quedan pendientes de orden del responsable. Detalle en
> `RepoTecnico/estado_proyecto.md` §2026-11-15 (Reinicio del Anvil) y en los manuales literales
> `04-Despliegue/09-entorno-txbarlovento.md` §1.6 y `08-wallet/03-direcciones-y-redes.md`.

**Resultado (modo REAL, idempotente)**:
- Roles on-chain: verificados, sin concesiones nuevas.
- **Operadores de BD** (credenciales impresas UNA VEZ; respaldo fuera del repo en
  `/tmp/operadores-inyeccion-txblv.txt`, 600): `admin@hotel.es` (DEFAULT_ADMIN, wallet acct1) y
  `recepcion@hotel.es` (RECEPTION_ROLE, wallet acct3), con contraseña + TOTP + 8 códigos de rescate.
- **Habitaciones**: maestro F8 sembrado (50 en `rooms`) + 50 `registerRoom` on-chain (block ~87900+).
- **Inventario**: 6 mints (2 simple 0.05/0.06, 2 doble 0.09/0.10, 2 suite 0.25/0.30 ETH; fechas
  2026-12-12 → 2027-01-16), **6 compras primarias** (huéspedes #4–#9) y **1 reventa** entre huéspedes.
- Worker indexando sin lag; catálogo web mostrando noches con precio.

**Incidencias resueltas durante la ejecución**:
1. Cloud SQL privado inalcanzable desde la VM y vía peering (PSA) → Auth Proxy privado en la VM de la
   VPC + túnel IAP; localmente `DATABASE_URL=…@127.0.0.1:25432`.
2. Job de siembra `hotel-mcp-inject-data` (imagen web) creado en Cloud Run pero quedó colgado en la
   BD (sin logs y sin actividad en cadena); se ejecutó la inyección localmente en su lugar. El job
   queda creado pero SIN `AES_SECRET_KEY`: si se reutiliza hay que añadirlo a su env.
3. La provisión de operadores exige `AES_SECRET_KEY` (fail-fast, CWE-798): se inyectó desde el secreto
   `hotel-aes-secret-key` del proyecto.

### 2026-11-16 — Redespliegue y REINYECCIÓN real completada (release `v4-txblv`)

Con orden del responsable se ejecutó el ciclo completo (detalle en
`RepoTecnico/estado_proyecto.md` §2026-11-16): builds `v4-txblv`, despliegue canario con
`CONTRACT_ADDRESS=0xC28A41…0866` / `DEPLOYMENT_BLOCK=112677`, reset off-chain
(`reset-all --apply`: 49 tablas a cero, operadores y catálogos conservados, checkpoints a la cabeza)
y **reinyección real**:

- 50 habitaciones registradas on-chain (F8) y sembradas en BD (`DRAFT` → luego publicadas).
- 6 noches minteadas y vendidas (huéspedes #4–#9) + 1 reventa con royalty (titular verificado).
- `TREASURER_ROLE` concedido a acct1 (cierra el hallazgo de §2026-11-15).
- 50 fotos (`planta.ts --images-only --apply`, 0 sustituciones) y **50 habitaciones `PUBLISHED`**
  vía `bulk/publish` con TOTP del owner; con D-85 activo, 50 noches de 2026-11-17 minteadas por el
  relayer del worker (`room_mint_jobs` 50/50 `DONE`) y las 50 publicaciones ancladas
  (`publicationHashOf` verificado).

**Inventario vigente**: 56 noches (50 `AVAILABLE` + 6 `SOLD`), 50 habitaciones con foto y portada,
catálogo público con noches reales, 9 rutas públicas 200, worker `lag 0` y agregados cuadrando.
**Correo**: 18/18 notificaciones `SENT` a `txbarlovento@gmail.com` (los duplicados de los
reinicios y sus meta-avisos se limpiaron de la cola; Mailtrap alcanzó su límite diario durante el
temporal y queda pendiente de renovación para envíos nuevos).
**Estado de salud del worker**: `down` solo por el flag `emailDegraded` (defecto del consumidor de
correo ya parcheado en código, pendiente de desplegar; la cola está vacía y todo entregado).

---

## Vigente · 2026-11-21 — release `v4-txblv-13` y estado real de la cadena/BD

**Orden del responsable**: actualizar los archivos de la Base de Operaciones. Esta sección fija el
estado **verificado hoy**; sustituye como referencia a los registros históricos anteriores.

### Cadena y aplicación

| Elemento | Estado verificado (2026-11-21) |
|---|---|
| Cadena | Anvil global `vm-blockchain`, **chainId 31337** (`0x7a69`); bloque de consulta **6822** |
| RPC público | `https://vm-blockchain.tailb951ba.ts.net` |
| RPC interno | `http://10.140.0.4:8546` |
| `HotelNights` | `0x3829e9ca6a17E3530233FF376F5DF3B1261373FC` (bloque 6803) |
| `NightAuction` | `0x27f82c0a31FA30c827bd31d978c65e22B82D2f02` (bloque 6812) |
| Faucet on-chain | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` |
| Web | `web:v4-txblv-13` · `v4-txblv-13 · 21/11/2026` al **100 %** |
| Worker | `worker:v4-txblv-6` · revisión `hotel-mcp-worker-00025-mez`; `/health` 200, `lag 0`, `aggregateLag 0`, `emailDegraded false` |
| MCP | `mcp:v4-txblv-6` · revisión `hotel-mcp-mcp-00006-guz`; `/health` 200 |
| Web readiness | `/health/ready` 200: PostgreSQL **UP**, Redis **UP**, RPC **UP** |

### Habitaciones y noches (on-chain + espejo BD)

| Comprobación | Resultado |
|---|---|
| Habitaciones registradas | **50** (`101–130` y `201–220`) |
| Tipos | **15 simple** (101–115) · **15 doble** (116–130) · **20 suite** (201–220) |
| Publicaciones ancladas | **50** (`RoomPublished`) |
| Noches acuñadas | **56** en total (histórico de eventos `Mint`) |
| Noches quemadas | **50** (`Burn`), todas las de la ventana `2026-11-17` |
| Noches vivas | **6**, todas `SOLD`; el catálogo público ya no tiene noches `AVAILABLE` |
| Ventas | **7** = 6 primarias + 1 reventa (`21020270120`, 0,15 ETH, de acct9 a acct4) |
| Check-ins on-chain | **0** en esta cadena (`CheckedIn` no emitido) |
| Espejo BD | `/api/nfts` devuelve **56** filas: **50 `BURNED` + 6 `SOLD`**, titulares coincidentes con `ownerOf` |

**Titulares de las 6 noches vivas**: acct4 tiene 2 (`10120261216` y `21020270120`); acct5, acct6,
acct7 y acct8 tienen 1 cada una (`10820261223`, `11820261230`, `12420270106`, `20220270113`).
Las cuentas 0–3 ya no conservan noches: su inventario de la ventana `2026-11-17` fue quemado.

### Saldos y roles

| Cuenta | Saldo actual | Roles on-chain verificados |
|---|---|---|
| acct0 `0xb4eCE9…00DF` | ~9999 ETH | `TREASURER_ROLE` |
| acct1 `0x9423e3…5cEF` | ~9999 ETH | `DEFAULT_ADMIN_ROLE`, `MINTER_ROLE`, `PAUSER_ROLE`, `TREASURER_ROLE`, `ROYALTY_ADMIN_ROLE`, `AUCTION_ADMIN_ROLE` |
| acct2 `0x89Dd06…4eBe` | ~9999 ETH | `BURNER_ROLE` |
| acct3 `0xc4d475…FB41` | ~9999 ETH | `RECEPTION_ROLE` |
| acct4 `0xf100d7…C828` | ~9999 ETH | — (huésped; 2 noches) |
| acct5–acct9 | ~9999 ETH cada una | — (huéspedes; 1 noche cada una salvo acct9) |

> Los saldos se recargaron tras el reinicio del 2026-11-19 (faucet on-chain / `anvil_setBalance`).
> Las claves siguen siendo las del mnemónico de plataforma (fuera del repositorio).

### Pruebas y entrega

| Elemento | Estado |
|---|---|
| Batería de cartera (FASE 5) | **1009/1009 ejecuciones**: 34 FAIL, 960 BLOCKED, 15 N/A, 0 NOT_RUN |
| Hallazgo abierto | **H-1** (severidad media): el selector no ofrece la cartera inyectada cuando Coinbase se auto-anuncia por EIP-6963 (`apps/web/src/lib/wallet-connectors.ts:132-141`) |
| Causa de los 34 FAIL | 6 casos únicos (`REQ-WALLET-03_E1`, `REQ-WALLET-04_E1…E5`), todos por H-1; ningún fallo de lógica de negocio |
| Tests web | **1254** en verde |
| Documentación | Manuales técnicos/literales, `/ayuda`, 43 PDFs y casos de uso actualizados; tema nuevo `09-pruebas` |
| Release | `v4-txblv-13` sirviendo al 100 %; rollback disponible en `hotel-mcp-web-00019-jem` (`v4-txblv-9`) |

### Pendientes vigentes

1. **H-1** — corregir `visibleWalletConnectors` para que el respaldo inyectado no quede oculto por el
   auto-anuncio de Coinbase; añadir test de regresión y desplegar la corrección.
2. **Cobertura real de carteras** — aportar builds de MetaMask/Rabby (`E2E_METAMASK_PATH`/`E2E_RABBY_PATH`)
   y Appium/AVD para Android; hoy esas celdas quedan `BLOCKED` (no son fallos).
3. **Handlers FASE 4** — firma de transacción + aserción de recibo para ejercitar compra/reventa/
   subasta/check-in/quema con mutación real y controlada.
4. **Cron de volcados de BD** — el respaldo manual está documentado; falta automatizarlo.
5. **Manual completo de subastas (CU-48)** y limpieza de PDFs del reparto antiguo de suites.
6. **Mailtrap** — la cola está vacía y las 18 notificaciones entregadas; renovar cuota si se
   necesitan envíos nuevos.
7. **Multisig Gnosis Safe (B-7)** — sigue fuera de alcance.
8. **Publicación de habitaciones** — usar `scripts/planta.ts --apply --publish` para publicar las
   habitaciones creadas (requiere ADMIN_TOTP_SECRET). Las 50 habitaciones del parque actual ya
   tienen publicación anclada; esta fase es para nuevas habitaciones o reposiciones.

---

## Revisión completa · 2026-11-19 (análisis del proyecto y actualización de BaseOperaciones)

**Qué se hizo**

- Revisión del repositorio: estado git (solo `RepoComplemento/` sin seguir), monorepo, esquema de BD
  (`packages/shared/src/db/schema.sql`, ~60 tablas en 14 dominios) y contrato `HotelNights.sol`.
- Verificación on-chain contra `https://vm-blockchain.tailb951ba.ts.net`:
  chain-id 31337, bloque 6822, `paused()=false`, `treasury()` = acct0, `minListingPrice()` = 0,01 ETH,
  `burnBatchMax()` = 50, `ownerOf` de las 6 noches vivas coincide con la tabla de titulares.
- Saldos de acct0–acct4 consultados: 100 ETH cada una (coincide). acct5–acct9 (0x2AeC…, 0xcE6E…, 0x4d84…,
  0x63D6…) con 10 ETH cada una (coincide); acct9 0x7fE1… no consultada en esta pasada.
- Actualizados: `estructura_datos.md` (nueva §6: mapa de dominios, entidades on-chain, flujo y estado del dato),
  `estado_inyeccion.md` (tabla de avance corregida) y `cuentas_anvil.md` (verificación de hoy).

**Hallazgos**

| # | Hallazgo | Acción |
|---|---|---|
| 1 | Paso 1 aparecía como «pendiente» pese a existir `estructura_datos.md` | Corregido a hecho |
| 2 | Paso 2 (`casos_uso_inyeccion.md`) sigue sin crearse | Pendiente |
| 3 | `docs/inyeccion-datos.md` describe 4 cuentas y chain-id 81234; la realidad es 10 cuentas y 31337 | Pendiente de actualizar en `docs/` (fuera de BaseOperaciones) |
| 4 | `totalSupply()` revierte en `HotelNights` | Documentado; el recuento sale de eventos |
| 5 | Sin eventos `CheckedIn` on-chain (0 check-ins) | Pendiente de decisión: inyectar check-ins o dejarlo en BD |

**Pendientes (sin cambios)**: H-1 (selector de carteras), cobertura MetaMask/Rabby y Android,
handlers de la FASE 4, cron de volcados de BD, manual de subastas CU-48, multisig B-7.
