# 02 · Instalación desde cero (Windows)

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/02-instalacion/README.md`](../../../RepoTecnico/Manuales/02-instalacion/README.md).
> **Entorno de referencia**: Windows, sin Docker. El resultado esperado al terminar es que la
> página de salud de la web responda `READY` con PostgreSQL, Redis y la cadena en `UP`.

## Empezar en 5 minutos

Resumen de los 10 pasos: instalar herramientas → clonar → base de datos → Redis → cadena →
configuración → arrancar el worker (crea las tablas) → publicar el contrato → crear operadores →
arrancar todo y comprobar. Detalles de cada paso debajo.

## Paso 0 — Lo que necesitas instalar

| Necesitas | Versión | Cómo comprobar |
|---|---|---|
| Node.js | 24 o más | `node --version` |
| pnpm | 10 (`pnpm@10.32.1`) | `pnpm --version` |
| PostgreSQL | 18 | `psql --version` |
| Redis-compatible | 5 o más (probado con Memurai) | paso 4 |
| Foundry | cualquier reciente | `forge --version`, `cast --version` |
| Git | cualquiera reciente | `git --version` |

Puertos que deben estar libres: 8545 (Anvil), 5432 (PostgreSQL), 6379 (Redis), 3000 (web),
8787 (worker), 8788 (MCP).

## Paso 1 — Descargar el proyecto

```powershell
git clone https://gitlab.codecrypto.academy/anlucorporations/hotel-room-mcp-trazable.git
cd hotel-room-mcp-trazable
git status    # debes estar en la rama main
```

Regla del proceso: **no hagas `push` sin orden expresa del responsable**.

## Paso 2 — Instalar las dependencias

```powershell
pnpm install
forge --version; anvil --version; cast --version   # si falla, instala Foundry
```

## Paso 3 — Base de datos PostgreSQL 18

1. Crea el usuario de la aplicación (como administrador):

   ```powershell
   psql -U postgres -c "CREATE ROLE hotel_admin LOGIN PASSWORD '<clave>';"
   ```

2. Crea la base de datos de desarrollo:

   ```powershell
   psql -U postgres -c "CREATE DATABASE hotel_nft_dev OWNER hotel_admin;"
   ```

3. Instala la extensión `pgcrypto` (la necesita el esquema; hazlo **como superusuario**):

   ```powershell
   psql -U postgres -d hotel_nft_dev -c 'CREATE EXTENSION IF NOT EXISTS "pgcrypto";'
   ```

4. Comprueba que conectas con los datos exactos que usará la aplicación:

   ```powershell
   psql "postgresql://hotel_admin:<clave>@127.0.0.1:5432/hotel_nft_dev" -c "\dt"
   ```

   La base arranca **vacía**: las tablas las crea el worker al arrancar (paso 7).

## Paso 4 — Redis en Windows

En la máquina del equipo se usa **Memurai** (compatible con Redis 7), arrancado con el guion del
repositorio:

```powershell
pwsh scripts/dev/start-redis.ps1                     # arrancar
& "$env:USERPROFILE\memurai\Memurai\memurai-cli.exe" ping   # debe responder PONG
pwsh scripts/dev/start-redis.ps1 -Stop               # parar
```

**No instales** el paquete `Redis.Redis` de winget: es la versión 3.0.504 y es demasiado antigua;
la cola de correos y la lista de sesiones anuladas **no arrancarían**.

## Paso 5 — La cadena (Anvil, identificador 31337)

> En desarrollo local, el Anvil corre con la **misma cadena que el entorno real: 31337**
> (la red antigua Besu de Codecrypto, 81234, está **retirada** del código).

```powershell
anvil --chain-id 31337 --block-time 2
```

En otra terminal:

```powershell
cast chain-id --rpc-url http://127.0.0.1:8545      # debe devolver 31337
cast balance 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --rpc-url http://127.0.0.1:8545
```

Dos avisos importantes:

- **Reiniciar Anvil borra el estado de la cadena.** La dirección del contrato vuelve a ser la
  misma, pero las noches, ventas y check-ins anteriores **no**.
- **Cuidado con las cuentas, según la cadena que uses.** Las cuentas "clásicas" de ejemplo de
  Anvil (la que empieza por `0xf39F…`) valen **solo para este Anvil local de desarrollo**. En el
  **Anvil global** del entorno real (la cadena de operación, mismo identificador 31337) **esas
  cuentas no tienen dinero ni papeles**: están a 0 ETH (comprobado el 2026-11-18). La cadena
  global usa las cuentas de **la plataforma** (lista operativa fuera del repositorio en
  `~/.config/hotel-mcp/anvil-accounts.txt`; nunca se copian las claves a los manuales).
- Alternativa sin arrancar nada: usar el **Anvil global** del entorno real
  (`https://hotel-anvil-proxy-173076294289.europe-west1.run.app`), apuntando `RPC_URL` a esa
  dirección en tu `.env`. Con esa cadena, las cuentas válidas son las de la plataforma, no las
  del mnemonic clásico.

## Paso 6 — Crear el fichero `.env`

1. Copia la plantilla:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Genera los secretos obligatorios (para `JWT_SECRET`, `SESSION_SECRET`,
   `TICKET_SIGNING_SECRET`, `MCP_SHARED_SECRET`, `AES_SECRET_KEY` y `CHECKIN_SECRET_KEY`):

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Rellena al menos las variables obligatorias: `CHAIN_ID=31337`,
   `RPC_URL=http://127.0.0.1:8545`, `DATABASE_URL`, `REDIS_URL`, los cinco secretos de arriba y
   las direcciones del contrato (se rellenan en el paso 8).

> Si copias la plantilla sin completar, el sistema **no arranca** — y eso es lo correcto: la
> configuración se comprueba al arrancar y falla en seco si falta algo.

Detalle completo de cada variable: [01 · Variables de entorno](01-variables-de-entorno.md).

## Paso 7 — Crear las tablas (arranca el worker una vez)

```powershell
pnpm --filter @hotel/worker dev
```

Las 13 tablas se crean solas. Compruébalo:

```powershell
psql "postgresql://hotel_admin:<clave>@127.0.0.1:5432/hotel_nft_dev" -c "\dt"
```

## Paso 8 — Publicar el contrato y sincronizar el registro

```powershell
cd packages/contracts
forge script script/Deploy.s.sol:Deploy --rpc-url http://127.0.0.1:8545 --broadcast --slow
cd ../..
pnpm --filter @hotel/contracts sync
```

Después copia al `.env` la dirección y el bloque que salen en
`packages/shared/deployments/31337.json`:

```
CONTRACT_ADDRESS=0x…
NEXT_PUBLIC_CONTRACT_ADDRESS=0x…
NEXT_PUBLIC_DEPLOYMENT_BLOCK=<número>
NEXT_PUBLIC_FAUCET_ADDRESS=0x…    # solo si desplegaste el grifo con DEPLOY_FAUCET=true
```

Procedimiento completo con verificación: [03 · Despliegue y redespliegue](../03-operacion/01-despliegue-y-redespliegue.md).

## Paso 9 — Crear los operadores

```powershell
pnpm --filter @hotel/shared provision:admin -- --username admin@hotel.es
pnpm --filter @hotel/shared provision:reception -- --username recepcion@hotel.es
```

El comando imprime el código de configuración TOTP y los códigos de rescate **una sola vez**:
guárdalos en ese momento. Solo quedan guardados en la base los hash protegidos.

## Paso 10 — Arrancar todo y comprobar

Orden recomendado: **infraestructura → worker → web → MCP → monitor**.

```powershell
pnpm --filter @hotel/worker dev
pnpm --filter @hotel/web dev
pnpm --filter @hotel/mcp dev
pnpm --filter @hotel/monitor dev
```

Comprobación final:

```powershell
curl.exe http://127.0.0.1:3000/health/ready    # 200 con postgres/redis/polygonRPC en UP
curl.exe http://127.0.0.1:8787/health          # ok, lag 0
```

`emailDegraded: true` es **esperado** mientras no haya proveedor de correo configurado.

Antes de dar la instalación por buena:

```powershell
pnpm typecheck
pnpm lint
pnpm test
```

---

*Siguiente: [Variables de entorno](01-variables-de-entorno.md) ·
[Base de datos](02-base-de-datos.md) · Manual técnico:
[`RepoTecnico/Manuales/02-instalacion/README.md`](../../../RepoTecnico/Manuales/02-instalacion/README.md) ·
Síntesis de la entrega: [`docs/INFORME-ENTREGA.md`](../../INFORME-ENTREGA.md)*
