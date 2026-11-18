# Operadores: alta de la wallet de jefe (HEAD_MAINTENANCE / HEAD_KEEPER) y respaldo OWNER_BACKUP

> Manual técnico para los **jefes** (`HEAD_MAINTENANCE` y `HEAD_KEEPER`) y para el **administrador** (`DEFAULT_ADMIN_ROLE`) que da de alta sus carteras. Explica cómo se registra una wallet en `operator_wallets`, cómo se concede el rol on-chain y cómo se configura el respaldo `OWNER_BACKUP`.

## Red y direcciones de este manual

La cadena del proyecto es el **Anvil, `chainId 31337`** (Anvil local en desarrollo; Anvil global de
`vm-blockchain` en el despliegue, vía el proxy público
`https://hotel-anvil-proxy-173076294289.europe-west1.run.app`):

| Campo | Valor |
|---|---|
| Red a registrar en la cartera | Red personalizada «Anvil Hotel Marina del Sol» |
| `chainId` | `31337` (`packages/shared/src/constants.ts:13`) |
| RPC (desarrollo / servidor) | `http://127.0.0.1:8545` · proxy público en el despliegue (`RPC_URL` para verificaciones server-side, `apps/web/src/lib/chain-admin.ts:22-26`) |
| Contrato HotelNights (despliegue vigente) | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` (`packages/shared/deployments/31337.json:2`) |
| Owner del contrato (verificado on-chain 2026-11-18) | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` |

La dirección exacta del contrato de operaciones (`HotelOperations`) **no está fijada en el 31337.json** de este repositorio: se lee de la variable de entorno `HOTEL_OPERATIONS_CONTRACT_ADDRESS` (`apps/web/src/lib/chain-admin.ts:28-31`). Debe confirmarse en el `.env` del entorno antes de operar.

> **Nota histórica:** la red Besu de Codecrypto (`81234`, RPC `besu.alumnos.codecrypto.academy`,
> contratos `0xF8b1…25F4`/`0x676F…9d9C`) quedó **retirada** del código y de la operación en la
> release `v4-txblv-6` (commit `ca31733`). Solo se cita como historia; no se usa en este manual.

---

## Tema: roles con wallet

### Sección: Qué roles llevan wallet propia

Solo dos roles de back-office tienen wallet, porque firman on-chain (`packages/shared/src/domain/roles.ts:76-77`):

- **`HEAD_MAINTENANCE`** — jefe de mantenimiento. Firma las operaciones de mantenimiento on-chain.
- **`HEAD_KEEPER`** — ama de llaves. Firma la inspección (opcional, según flag).

La lista de roles con wallet está en `packages/shared/src/domain/roles.ts:108`:

```ts
export const WALLET_BACK_OFFICE_ROLE_NAMES = ["HEAD_MAINTENANCE", "HEAD_KEEPER"] as const;
```

Los roles de terminal fijo (`MAINTENANCE_TECH`, `HOUSEKEEPER`) **no tienen wallet** y operan con PIN (`packages/shared/src/domain/roles.ts:110-112`).

### Sección: Tabla de roles y wallets

| Rol de app | Rol on-chain (`keccak256`) | ¿Wallet? | Referencia |
|---|---|---|---|
| `HEAD_MAINTENANCE` | `HEAD_MAINTENANCE_ROLE` | Sí | `apps/web/src/lib/chain-admin.ts:16` |
| `HEAD_KEEPER` | `HEAD_KEEPER_ROLE` | Sí | `apps/web/src/lib/chain-admin.ts:17` |
| `OWNER_BACKUP` | `HEAD_MAINTENANCE_ROLE` (respaldo) | Sí (no es rol de acceso) | `apps/web/src/lib/chain-admin.ts:19` |

---

## Tema: tabla `operator_wallets`

### Sección: Esquema

La tabla está definida en `packages/shared/src/db/migrator.ts:1036-1051`:

| Columna | Tipo | Notas |
|---|---|---|
| `username` | `VARCHAR(100)` **UNIQUE** | Un usuario, una wallet activa |
| `role` | `VARCHAR(30)` | CHECK: `HEAD_MAINTENANCE`, `HEAD_KEEPER`, `OWNER_BACKUP` (`:1047-1048`) |
| `wallet_address` | `VARCHAR(42)` **UNIQUE** | Dirección `0x` de 40 hex |
| `is_active` | `BOOLEAN` | `TRUE` por defecto |
| `assigned_by` | `VARCHAR(100)` | Usuario admin que la asignó |
| `assigned_at` | `TIMESTAMP` | `NOW()` |
| `revoked_at` | `TIMESTAMP` NULL | Se rellena al revocar |
| `backup_for_role` | `VARCHAR(30)` NULL | Obligatorio si `role = OWNER_BACKUP` (CHECK `:1049-1050`) |

### Sección: Repositorio

- Alta / rotación: `OperationsRepository.assignWallet` (`packages/shared/src/db/repositories/operations.repository.ts:311`). Hace `INSERT … ON CONFLICT (username) DO UPDATE`: si el usuario ya tuvo una wallet **revocada**, la reactiva con la nueva dirección (`:313-333`).
- Listado: `listWallets` (`operations.repository.ts:362`), ordenado por activas primero.
- Revocación: `revokeWallet` (`operations.repository.ts:341`), que marca `is_active = FALSE` y `revoked_at`.

---

## Tema: alta de la wallet de un jefe

### Sección: Requisitos previos

1. La cuenta del jefe existe en el back-office con rol `HEAD_MAINTENANCE` o `HEAD_KEEPER`.
2. El jefe tiene su cartera en la red del proyecto (`chainId 31337`, Anvil local en desarrollo o
   Anvil global vía proxy en el despliegue) y conoce su dirección `0x…` (40 hex).
3. El **administrador** (`DEFAULT_ADMIN_ROLE`) tiene acceso a la página de wallets: `apps/web/src/app/admin/roles/page.tsx:14` renderiza `WalletsPanel`.
4. El contrato de operaciones está configurado (`HOTEL_OPERATIONS_CONTRACT_ADDRESS`). Si no, el GET responde **503 `OPERATIONS_NOT_CONFIGURED`** (`apps/web/src/app/api/admin/system/wallets/route.ts:25-26`).

### Sección: Paso 1 — conceder el rol on-chain

El rol se concede **en la cadena** antes de registrar la wallet en BD. El administrador (el que tiene el rol de admin del contrato) envía la transacción de concesión (`grantRole`) del rol `HEAD_MAINTENANCE_ROLE` o `HEAD_KEEPER_ROLE` a la dirección del jefe.

Anota el **hash de la transacción** (`txHash`, 64 hex): lo pedirá el panel.

Para comprobarlo antes de registrar: la lectura `hasRole(roleHash, wallet)` debe devolver `true` (`apps/web/src/lib/chain-admin.ts:49-62`; el `roleHash` es `keccak256("HEAD_MAINTENANCE_ROLE")` según `:34-36`).

### Sección: Paso 2 — registrar la wallet en el panel

#### Sub-sección: en la interfaz

Página: back-office → Roles (`apps/web/src/app/admin/roles/page.tsx`), componente `WalletsPanel` (`apps/web/src/components/admin/system/WalletsPanel.tsx:32`).

Campos del formulario (`WalletsPanel.tsx:36-39`):

1. **Usuario** (`username`): nombre de la cuenta del jefe.
2. **Rol** (`role`): `HEAD_MAINTENANCE` (por defecto), `HEAD_KEEPER` u `OWNER_BACKUP` (`WalletsPanel.tsx:113-115`).
3. **Dirección de la wallet** (`walletAddress`): `0x…` (placeholder en `:120`).
4. **Hash de la transacción** (`txHash`): `0x…` de 64 hex (`:124`).

El botón de alta está deshabilitado hasta que los cuatro campos estén rellenos (`WalletsPanel.tsx:129`).

#### Sub-sección: petición que se envía

`POST /api/admin/system/wallets` con cuerpo `{ username, role, walletAddress, txHash }` (`WalletsPanel.tsx:63-67`).

### Sección: Validaciones del servidor

El handler está en `apps/web/src/app/api/admin/system/wallets/route.ts:47-94`. Se comprueba, en este orden:

| # | Comprobación | Respuesta si falla | Referencia |
|---|---|---|---|
| 1 | Sesión con `DEFAULT_ADMIN_ROLE` | 401/403 (guard) | `route.ts:48-49` |
| 2 | Cuerpo JSON válido | 400 `BAD_REQUEST` | `route.ts:50-55` |
| 3 | `username` no vacío; `role` ∈ {HEAD_MAINTENANCE, HEAD_KEEPER, OWNER_BACKUP}; `walletAddress` = `0x` + 40 hex; `txHash` = `0x` + 64 hex | 400 `BAD_REQUEST` | `route.ts:15`, `:60-65` |
| 4 | La tx está minada **con éxito** (`receipt.status === "success"`) | 409 `TX_NOT_MINED` | `route.ts:66-68`; `chain-admin.ts:39-46` |
| 5a | Si es jefe: la wallet tiene el rol **activo on-chain** | 409 `ROLE_NOT_GRANTED_ONCHAIN` | `route.ts:69-76`; `chain-admin.ts:49-62` |
| 5b | Si es `OWNER_BACKUP`: coincide con el respaldo on-chain de `HEAD_MAINTENANCE` | 409 `BACKUP_MISMATCH` | `route.ts:77-85`; `chain-admin.ts:65-77` |
| 6 | Se persiste en BD | 201 con la wallet | `route.ts:86-93` |

> Solo tras verificar la cadena se marca la BD (RNF-M-15, `WalletsPanel.tsx:28-29`).

Si la comprobación 4 o 5a falla con un RPC caído, `verifySuccessfulTx` devuelve `false` y `hasRoleOnChain` se captura como `false`: el registro se rechaza. Revisa la conexión al RPC (`apps/web/src/lib/chain-admin.ts:22-26`, variable `RPC_URL`).

---

## Tema: respaldo `OWNER_BACKUP`

### Sección: Qué es

`OWNER_BACKUP` es la **wallet de respaldo del dueño** para emergencias (D-C13). **No es un rol de acceso al back-office**: se registra en la misma tabla sin dar permisos de aplicación (`packages/shared/src/domain/roles.ts:104-106`).

Se guarda con `backup_for_role = "HEAD_MAINTENANCE_ROLE"` (`apps/web/src/app/api/admin/system/wallets/route.ts:91`).

### Sección: Configurar el respaldo on-chain

1. El respaldo del rol se fija **en el contrato** `HotelOperations`. La lectura es `backupForRole(roleHash)` (`apps/web/src/lib/chain-admin.ts:65-77`).
2. El panel lee esa dirección y la muestra en la sección de respaldos (`apps/web/src/app/api/admin/system/wallets/route.ts:38-43`, respuesta `backups`).
3. Solo después se registra la wallet de respaldo con `role = OWNER_BACKUP`. El servidor exige que coincida con el respaldo on-chain (`route.ts:77-85`); si no, responde **409 `BACKUP_MISMATCH`**.

Para el `OWNER_BACKUP` no se valida `hasRole` porque no es un rol de acceso (`route.ts:33-34`, `:69`).

### Sección: Respaldo de los dos roles

El GET calcula el respaldo para `HEAD_MAINTENANCE` y `HEAD_KEEPER` (`route.ts:38-43`). Si la lectura falla, el campo es `null` en lugar de romper la respuesta (`.catch(() => null)`).

---

## Tema: baja y revocación

### Sección: Requisito de orden

La baja sigue el mismo principio: **primero la cadena, después la BD**.

1. Revoca el rol on-chain (`revokeRole`) y anota el `txHash`.
2. En el panel, pulsa **Revocar** en la wallet del usuario. El botón exige el `txHash` (`WalletsPanel.tsx:146`).
3. Petición `DELETE /api/admin/system/wallets` con `{ username, txHash }` (`WalletsPanel.tsx:85-90`).

### Sección: Validaciones de la baja

Referencia: `apps/web/src/app/api/admin/system/wallets/route.ts:96-126`.

| # | Comprobación | Respuesta | Referencia |
|---|---|---|---|
| 1 | Sesión `DEFAULT_ADMIN_ROLE` | guard | `:97-98` |
| 2 | `username` y `txHash` válidos | 400 | `:105-109` |
| 3 | La tx está minada con éxito | 409 `TX_NOT_MINED` | `:110-112` |
| 4 | La wallet existe | 404 `WALLET_NOT_FOUND` | `:113-114` |
| 5 | Si no es `OWNER_BACKUP`, el rol **ya no está activo** on-chain | 409 `ROLE_STILL_ACTIVE` | `:115-122` |
| 6 | Se marca revocada en BD | 200 | `:124-125` |

El `OWNER_BACKUP` se puede dar de baja sin comprobar `hasRole` (`:115`).

---

## Piezas de código implicadas

| Pieza | Referencia |
|---|---|
| Roles con wallet | `packages/shared/src/domain/roles.ts:76-77`, `:104-108` |
| Esquema `operator_wallets` | `packages/shared/src/db/migrator.ts:1036-1051` |
| Alta/rotación en repositorio | `packages/shared/src/db/repositories/operations.repository.ts:311-333` |
| Listado / revocación | `packages/shared/src/db/repositories/operations.repository.ts:341`, `:362` |
| Mapeo rol → rol on-chain | `apps/web/src/lib/chain-admin.ts:15-20`, `:34-36` |
| Lectura `hasRole` / `backupForRole` | `apps/web/src/lib/chain-admin.ts:49-77` |
| Verificación de tx | `apps/web/src/lib/chain-admin.ts:39-46` |
| API GET/POST/DELETE | `apps/web/src/app/api/admin/system/wallets/route.ts:22`, `:47`, `:96` |
| Panel de administración | `apps/web/src/components/admin/system/WalletsPanel.tsx:32`, `:63`, `:85`, `:113-124` |
| Página de roles | `apps/web/src/app/admin/roles/page.tsx:14` |

## Resumen del procedimiento

1. Admin concede el rol on-chain (`grantRole`) y anota `txHash`.
2. Admin registra la wallet en el panel con usuario, rol, dirección y `txHash`.
3. El servidor verifica tx minada + rol activo on-chain; solo entonces persiste en `operator_wallets`.
4. Para el respaldo: fijar `backupForRole` on-chain, luego registrar `OWNER_BACKUP` con esa misma dirección.
5. Para la baja: revocar on-chain, luego revocar en el panel con el `txHash`.
