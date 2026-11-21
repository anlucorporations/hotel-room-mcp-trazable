---
marp: true
paginate: true
size: 16:9
theme: default
title: "Onboarding técnico · Hotel Marina del Sol"
description: "Módulo educativo: 12 diapositivas + anexo de pendientes"
---

<!--
Módulo educativo de onboarding · Hotel Marina del Sol
Audiencia: desarrolladores junior, QA y soporte técnico que se incorporan al proyecto.
Formato: Markdown para Marp / Slidev (separadores `---`).
Estructura: 12 diapositivas numeradas + portada + anexo de cierre.
Fecha: 2026-11-20 · Versión: 1.0
Regla de fidelidad: todos los comandos y rutas se han verificado contra el repositorio.
-->

# De cero a tu primera compra

> **Paquete documental:** `@informeFinal` · **Serial:** `20261120` · **Release:** `v4-txblv-11` · **Fecha:** 2026-11-20

## Onboarding técnico de la plataforma de noches NFT

**Hotel Marina del Sol** · monorepo `hotel-room-mcp-trazable`
90 minutos · 12 diapositivas + anexo · nivel: junior con base de TypeScript y SQL

> **Todo este recorrido es de DESARROLLO.** Anvil local, claves públicas de prueba y base de
> datos local. Nada de lo que aparece aquí se ejecuta contra producción.

---

## 1 · Objetivos de aprendizaje

Al terminar el módulo serás capaz de:

1. **Ejecutar** el arranque local completo y **verificar** que `http://localhost:3000/health/ready`
   responde `READY` con `postgres`, `redis` y `polygonRPC` en `UP`.
2. **Calcular** el `tokenId` de una noche y **explicar** por qué identifica habitación y fecha.
3. **Trazar** una compra de punta a punta **señalando** cinco ficheros concretos del monorepo.
4. **Diagnosticar** siete fallos de arranque, con un comando de verificación por caso.
5. **Demostrar** con `cast` que el estado de la cadena y el índice coinciden tras una compra.

Son verbos observables: cada objetivo se puede comprobar mirando una salida de terminal.

---

## 2 · Conceptos previos (I): la noche y la cadena

**Una noche = un token único (ERC-721).** No se vende «una noche genérica»: cada habitación y
fecha es un NFT distinto, propiedad de una cartera. El identificador se calcula, no se inventa:

```bash
# tokenId = habitación × 100.000.000 + AAAA-MM-DD
# Habitación 102, noche del 15 de junio de 2026  →  10220260615
# La fórmula está en packages/contracts/src/HotelNights.sol
grep -n "ROOM_MULTIPLIER" packages/contracts/src/HotelNights.sol
```

- Estados del índice: `AVAILABLE`, `CONFIRMING`, `SOLD`, `BURNED`, `CHECKED_IN`.
  En la cadena mandan los getters `soldOnce`, `isCheckedIn` y `isExpired`.
- **Cadena de desarrollo (Anvil):** una EVM local con el mismo `chainId` que la red del proyecto,
  **31337**. Bloque nuevo cada 2 s, cuentas deterministas y **estado volátil**: al reiniciarla se
  pierden noches, ventas y check-ins.
- **RPC:** el punto HTTP por el que se habla con la cadena (`http://127.0.0.1:8545` en local).
  Cada transacción paga *gas*. En Anvil se consolida con 1 confirmación (`REORG_CONFIRMATIONS`);
  en una red real harían falta muchas más.

---

## 3 · Conceptos previos (II): base de datos, indexador y MCP

| Pieza | Qué es | Quién manda |
|---|---|---|
| **PostgreSQL** | Base relacional con el **índice** de la cadena y los datos de operación (operadores, recepción, correo). | Es **reconstruible** |
| **Cadena** | Propiedad, ventas, check-ins y royalties. | **La verdad** |
| **Worker** | Indexador: lee eventos con `getLogs`, guarda un *checkpoint* y calcula agregados. | Obedece a la cadena |
| **MCP** | Servidor de herramientas de solo lectura y `buildPurchaseTx`. **Nunca firma.** | Consulta |

- El esquema se crea y actualiza **solo** al arrancar (`runMigrations`), con más de 60 tablas.
  Necesita la extensión `pgcrypto` (`gen_random_uuid()`), y el dinero se guarda en **wei**.
- El worker es **idempotente**: la clave `txHash:logIndex` en `worker_processed_logs` impide
  contar dos veces el mismo evento. Su `/health` publica `lag` (bloques pendientes) y
  `emailDegraded`.
- Cuando índice y cadena discrepan, **manda la cadena**. No se «arregla» el índice a mano.

---

## 4 · Mapa del monorepo (árbol real y comentado)

```bash
hotel-room-mcp-trazable/
├── apps/
│   ├── web/          Next.js App Router: tienda, back-office, recepción y API
│   ├── worker/       indexador: eventos, correo, quema y agregados
│   ├── mcp/          herramientas read-only + buildPurchaseTx (no firma)
│   └── monitor/      sondea los /health y alerta por correo
├── packages/
│   ├── contracts/    Foundry: HotelNights.sol, script/Deploy.s.sol,
│   │                 scripts/inject-data.ts  ← la siembra
│   ├── shared/       dominio, ABI, esquema SQL y deployments/31337.json
│   └── config/       tsconfig, eslint y tailwind compartidos
├── scripts/
│   ├── dev/          deploy-local.ps1, smtp-sink.ts, start-redis.ps1
│   ├── backup/       backup-postgres.sh, restore-verify.ts
│   └── load-tests/   medidor de carga
├── docs/             PRD, SRS, ADR y manuales literales
└── RepoTecnico/      manuales técnicos, evidencias y despliegue inicial
```

**Empieza por aquí:** `apps/web/src/config/chain.ts` (dirección y red), `packages/shared/src/domain/`
(reglas de negocio puras) y `packages/contracts/src/HotelNights.sol` (la verdad on-chain).

---

## 5 · Tutorial (1/3): instalar y configurar

```bash
node --version        # debe ser >= 24 (el repo fija .nvmrc = 24 y engines >= 24)
pnpm --version        # 10.32.1 (packageManager del package.json)
forge --version && anvil --version && cast --version
pnpm install          # instala todo el workspace (pnpm + Turborepo)
cp .env.example .env  # plantilla: es el CONTRATO de variables
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

- Genera con ese comando **seis** secretos y pégalos en `.env`: `JWT_SECRET`, `AES_SECRET_KEY`,
  `CHECKIN_SECRET_KEY`, `TICKET_SIGNING_SECRET`, `SESSION_SECRET` y `MCP_SHARED_SECRET`.
  `AES_SECRET_KEY` y `CHECKIN_SECRET_KEY` deben ser **64 caracteres hexadecimales**.
- Ajusta para local: `CHAIN_ID=31337`, `RPC_URL=http://127.0.0.1:8545`,
  `NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545`, `DATABASE_URL` y `REDIS_URL`.
- Una variable **obligatoria vacía** equivale a no definirla: el proceso **falla en cerrado**
  (`MissingSecretError`). Un valor mal escrito también se rechaza. No hay secretos por defecto.
- Infraestructura local (PostgreSQL y Redis):

```bash
docker compose up -d && docker compose ps   # SOLO desarrollo: el compose declara PostgreSQL 16
```

> ⚠️ La referencia del proyecto es **PostgreSQL 18**. El `docker-compose.yml` está desalineado y
> se conserva como atajo; la ruta canónica está en `docs/Manuales/02-instalacion/`.

Ruta canónica, sin Docker (usuario, base y extensión que el esquema necesita):

```bash
psql -U postgres -c "CREATE ROLE hotel_admin LOGIN PASSWORD 'hotel_secret_2026';"
psql -U postgres -c "CREATE DATABASE hotel_nft_dev OWNER hotel_admin;"
psql -U postgres -d hotel_nft_dev -c 'CREATE EXTENSION IF NOT EXISTS "pgcrypto";'
```

---

## 6 · Tutorial (2/3): cadena, contrato y esquema

```bash
anvil --chain-id 31337 --block-time 2       # terminal A (dejar abierta)
```

```bash
cast chain-id --rpc-url http://127.0.0.1:8545     # debe imprimir 31337
export DEPLOYER_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
pnpm deploy:anvil                                  # forge script Deploy.s.sol --broadcast
pnpm --filter @hotel/contracts sync                # escribe deployments/31337.json
cat packages/shared/deployments/31337.json         # address + deploymentBlock
```

- Esa clave es la **cuenta #0 del mnemónico de Anvil**: pública y **prohibida fuera de local**.
  `Deploy.s.sol` la lee del **entorno** (`vm.envUint`): el `.env` copiado está en la raíz y
  Foundry busca el suyo en `packages/contracts/`, así que expórtala en la terminal.
- Copia `address` y `deploymentBlock` al `.env`: `CONTRACT_ADDRESS`, `NEXT_PUBLIC_CONTRACT_ADDRESS`
  y `NEXT_PUBLIC_DEPLOYMENT_BLOCK`. Si cambias las `NEXT_PUBLIC_*`, **reinicia** la web.
- Si exportaste `RPC_URL` en la terminal, comprueba que apunta a local antes de desplegar:
  `pnpm deploy:anvil` usa esa variable si existe.
- **No existe un comando `pnpm migrate`.** Las tablas las crea el worker al arrancar
  (`runMigrations`, en `packages/shared/src/db/migrator.ts`). Arrancarlo exige `CONTRACT_ADDRESS`
  válida, así que el orden correcto es **desplegar → sincronizar → arrancar el worker**:

```bash
pnpm --filter @hotel/worker dev     # aplica el esquema y arranca el listener
psql "postgresql://hotel_admin:hotel_secret_2026@127.0.0.1:5432/hotel_nft_dev" -c '\dt'
```

---

## 7 · Tutorial (3/3): sembrar, arrancar y comprobar

```bash
pnpm --filter @hotel/contracts exec tsx scripts/inject-data.ts --dry-run   # simulación
pnpm inject:data                                                           # siembra real
```

- La siembra (`packages/contracts/scripts/inject-data.ts`) registra las 50 habitaciones, mintea
  noches, provisiona los operadores y deja ventas y una reventa. Si los operadores no existían, **imprime sus credenciales TOTP una sola vez**:
  guárdalas en ese momento.
- Con `pnpm`, un `--` extra se cuela como argumento y rompe `parseArgs`: para pasar flags usa
  `pnpm --filter @hotel/contracts exec tsx scripts/inject-data.ts --dry-run`.
- Arranca en el orden **infraestructura → worker (ya arriba) → web → MCP → monitor**:

```bash
pnpm --filter @hotel/web dev        # http://localhost:3000
pnpm --filter @hotel/mcp dev        # http://127.0.0.1:8788
pnpm --filter @hotel/monitor dev
curl -s http://localhost:3000/health/ready
curl -s http://127.0.0.1:8787/health
```

Esperado: `{"status":"READY","dependencies":{"postgres":"UP","redis":"UP","polygonRPC":"UP"}}` y
un `lag` cercano a 0. Si no hay proveedor de correo, `emailDegraded: true` es **normal** en local.

**Antes de dar el entorno por bueno:** (1) `/health/ready` en `READY`; (2) `cast block-number`
crece cada pocos segundos; (3) `nfts` tiene filas tras la siembra; (4) `pnpm typecheck` y
`pnpm test` terminan sin errores.

> ⚠️ `docker compose` y Anvil son de desarrollo. El Anvil **global** del proyecto usa el mismo
> `chainId` pero otras cuentas: las claves clásicas de Anvil allí no tienen fondos ni roles.

---

## 8 · Cómo leer el código: la compra de una noche

1. **Catálogo.** `apps/web/src/app/catalogo/page.tsx` llama a `fetchCatalog()`
   (`apps/web/src/lib/nights.ts`): primero PostgreSQL, y si no hay índice, lectura RPC.
2. **Calldata.** `apps/web/src/components/buy/BuyButton.tsx` construye la transacción con
   `buildPurchaseTxData()` (`packages/shared/src/domain/purchase-tx.ts`): `buy(tokenId)` o
   `buyResale(tokenId)`, con `value` = precio en wei.
3. **Revisión y firma.** `usePurchaseReview.ts` relee `priceOf` (o `listingOf`) y `soldOnce`;
   `useBuyNight.ts` envía **exactamente** ese objeto con `useSendTransaction`. El servidor no firma.
4. **Contrato.** `packages/contracts/src/HotelNights.sol` → `buy()`: comprueba disponibilidad,
   caducidad y pago, aplica *checks-effects-interactions* y emite `Sale`.
5. **Indexación.** `apps/worker/src/listener-runtime.ts` → `EventListenerService`
   (`packages/shared/src/events/listener.ts`) lee los logs y `sale-processor.ts` encola el aviso
   de forma idempotente.
6. **Lectura.** `sale_events`, `nfts` y `worker_sale_history` alimentan `/aggregates` y el panel.

**Truco de lectura:** sigue el `tokenId` desde la URL del catálogo hasta `worker_processed_logs`.
Si un dato no aparece en ese recorrido, no existe.

---

## 9 · Errores comunes (I): arranque y configuración

**1. Puerto ocupado.** `EADDRINUSE`, o la web aparece en `:3001` sin avisar.

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN        # repite con 8545, 8787 y 8788
```

→ Libera el puerto. No dejes que Next cambie de puerto: `/health/ready` se comprueba en **3000**.

**2. Falta `DATABASE_URL`.** El proceso aborta con `MissingSecretError` al arrancar.

```bash
grep -E '^DATABASE_URL=' .env
```

→ Defínela con el DSN real. Una variable **vacía** (`DATABASE_URL=`) no cuenta como definida.

**3. RPC caído.** `polygonRPC: DOWN` en el *readiness*; el check-in responde
`503 TITULARIDAD_NO_VERIFICABLE`.

```bash
cast block-number --rpc-url http://127.0.0.1:8545
```

→ Arranca Anvil. Si lo reiniciaste, **redespliega** y resincroniza: el estado anterior ya no existe.

**4. Falta `AES_SECRET_KEY`.** Nadie puede entrar: la semilla TOTP no se descifra.

```bash
grep -E '^AES_SECRET_KEY=' .env         # debe ser hexadecimal de 32 bytes (64 caracteres)
```

→ Restaura **la misma** clave. Si se perdió, vuelve a aprovisionar el operador (rota su TOTP).
`provision:admin` e `inject-data` fallan en seco sin ella: es lo correcto, no un bug.

---

## 10 · Errores comunes (II): cadena, índice y asistente

**5. Anvil con otro `chainId`** (por ejemplo, 1337). El *readiness* puede seguir en `READY`.

```bash
cast chain-id --rpc-url http://127.0.0.1:8545     # debe imprimir 31337
```

→ Rearranca con `--chain-id 31337` y redespliega. Ojo: `/health/ready` **no** compara el
`chainId`, solo pide `eth_blockNumber`; un `READY` aquí no garantiza que la firma funcione.

**6. El worker reindexa el pasado.** *Checkpoint* por detrás o sin registro de despliegue.

```bash
curl -s http://127.0.0.1:8787/health
psql "$DATABASE_URL" -c "SELECT contract_address, last_block FROM worker_checkpoints;"
```

→ Publica el registro con `pnpm --filter @hotel/contracts sync` o define `DEPLOYMENT_BLOCK`.
En local, `pnpm --filter @hotel/shared reset:index -- --apply` (conserva los operadores).

**7. Asistente sin proveedor de IA.** `/api/assistant` responde `503 ASSISTANT_UNAVAILABLE`.

```bash
grep -E '^ASSISTANT_PROVIDER=' .env     # vertex | anthropic | opencode
```

→ Configura la clave de ese proveedor (`ANTHROPIC_API_KEY`, `LLM_GATEWAY_API_KEY` o ADC para
Vertex) o asume la degradación: la interfaz ofrece navegación manual.

**Regla de oro:** la cadena decide lo que es cierto; la base de datos es un índice reconstruible.
No borres estado, no te saltes una guarda y no simules éxito.

---

## 11 · Ejercicio práctico final (25 min)

**Objetivo:** comprar una noche en local y demostrar que cadena e índice coinciden.

```bash
# desde la raíz del repositorio
export RPC=http://127.0.0.1:8545
export C=$(node -e "process.stdout.write(require('./packages/shared/deployments/31337.json').address)")
curl -s "http://localhost:3000/api/nfts?status=AVAILABLE&limit=3"    # elige una noche
read -rp "tokenId: " TOKEN_ID
read -rp "priceWei: " PRECIO_WEI
export GUEST_KEY=$(cast wallet private-key --mnemonic "test test test test test test test test test test test junk" --mnemonic-index 4)
cast call $C "priceOf(uint256)(uint256)" $TOKEN_ID --rpc-url $RPC     # debe coincidir con PRECIO_WEI
cast send $C "buy(uint256)" $TOKEN_ID --value $PRECIO_WEI --private-key $GUEST_KEY --rpc-url $RPC
cast call $C "ownerOf(uint256)(address)" $TOKEN_ID --rpc-url $RPC
psql "postgresql://hotel_admin:hotel_secret_2026@127.0.0.1:5432/hotel_nft_dev" \
  -c "SELECT token_id, status, current_owner FROM nfts WHERE token_id = '$TOKEN_ID';"
```

**Criterios de aceptación:** `ownerOf` devuelve la cuenta 4; `soldOnce` es `true`; el worker
mantiene `lag` ≈ 0; la fila de `nfts` pasa a `SOLD`; la venta aparece en `/aggregates`.
**Pregunta de cierre:** ¿por qué la compra no la firma el servidor? (Pista: `buildPurchaseTx` sí,
`cast send` no.)

---

## 12 · Autoevaluación

**P1.** ¿Por qué la noche de la habitación 102 el 2026-06-15 es `10220260615` y no un UUID?

**P2.** El worker lleva media hora con `lag` negativo y el panel a cero tras reiniciar Anvil.
¿Qué ha pasado y qué **no** harías?

**P3.** ¿Dónde se firma una compra y por qué el backend no puede firmarla por ti?

### Respuestas

1. Porque el `tokenId` se **calcula**: `habitación × 100.000.000 + AAAAMMDD`. Así el propio número
   identifica habitación y fecha, y el contrato puede validar duplicados sin una tabla externa.
2. El *checkpoint* quedó por delante de la cadena nueva (misma dirección de contrato, estado
   borrado). El worker **rebobina solo** al bloque de despliegue. No borres filas a mano ni
   reinicies el worker «para despertarlo».
3. En la **cartera del usuario**, con el objeto que la web revisó y verificó. El backend solo
   construye y valida la transacción; firmar por el usuario exigiría su clave y rompería el modelo
   de custodia.

---

## Anexo · Pendientes detectados

1. **Orden del manual de instalación.** El paso 7 arranca el worker para crear las tablas antes de
   desplegar el contrato (paso 8), pero `CONTRACT_ADDRESS` es obligatorio (`env.ethAddress`): con
   la plantilla tal cual, el worker **no arranca**. Hay que reordenar o permitir el arranque sin
   contrato para migrar.
2. **`docker-compose.yml` desalineado.** Declara PostgreSQL 16 y el entorno de referencia es 18.
   El manual técnico lo marca como «solo referencia»; decidir si se actualiza o se retira.
3. **Recuento de tablas contradictorio.** 13 tablas en `docs/Manuales/02-instalacion/`, 61 en
   `RepoTecnico/DESPLIEGUE_INICIAL.md` y 63 sentencias `CREATE TABLE IF NOT EXISTS` en el migrador.
   Fijar una cifra única (o no citar ninguna).
4. **`packages/contracts/scripts/smoke-deploy.sh` obsoleto.** Usa `chainId 81234` (red retirada) y
   cuentas fijas. No debe usarse en onboarding: actualizar o retirar.
5. **Proveedor de IA por defecto.** `.env.example` fija `ASSISTANT_PROVIDER=vertex`, mientras el
   manual de variables declara `opencode` como vigente. Alinear plantilla, código y manual.
6. **No hay script de migración.** `runMigrations` solo se ejecuta dentro del worker,
   `provision:*` e `inject-data`. Documentarlo explícitamente o añadir un `pnpm migrate`.
7. **Foundry y el `.env` de la raíz.** `forge` no lee el `.env` del monorepo: el despliegue exige
   `DEPLOYER_PRIVATE_KEY` exportada. Documentarlo o añadir un `.env` en `packages/contracts`.
8. **Equivalente Linux/macOS de los guiones de desarrollo.** `scripts/dev/deploy-local.ps1` y
   `scripts/dev/start-redis.ps1` son PowerShell; no hay versión `.sh` para el arranque completo.
9. `[PENDIENTE DE DEFINIR EN REPOSITORIO]` **Cuentas de la cadena global.** Las claves y el mapa
   de roles viven fuera del repositorio (`~/.config/hotel-mcp/anvil-accounts.txt`); no hay
   procedimiento reproducible para que una persona nueva opere el Anvil global.
10. `[PENDIENTE DE DEFINIR EN REPOSITORIO]` **Duración y evaluación formal del módulo.** No consta
    una rúbrica de corrección ni un cuestionario puntuable aprobados por el responsable.
