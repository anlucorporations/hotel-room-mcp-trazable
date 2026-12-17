# Procedimiento de despliegue de contratos de staging (V0)

| | |
|---|---|
| **Documento** | Procedimiento de contratos V0 v1.0 |
| **Fecha** | 2026-12-17 |
| **Alcance** | `HotelNights`, `HotelOperations` y `NightAuction` en el Anvil global de staging (`chainId 31337`) |
| **Referencias** | P-10, D-04, D-12, plan F5-T2, requisitos 2.11, 6.7, 7.10, 8.4 |
| **Estado** | Preparado — **no ejecutado**. Requiere autorización de Plataforma y acceso al Anvil global |
| **Clasificación** | Interna. No contiene secretos. |

> Este procedimiento no autoriza a crear ni reiniciar un nodo Anvil. El estado de la cadena es
> responsabilidad de Plataforma (D-04). Los contratos se despliegan por el mecanismo autorizado de
> Plataforma o break-glass auditado, nunca desde el pipeline de aplicación.

---

## 1. Precondiciones

- [ ] `PlatformGrant`/autorización de Plataforma para desplegar contratos en el Anvil global de
      staging.
- [ ] `RPC_URL` interno de staging y verificación de `chainId 31337` con `cast chain-id`.
- [ ] Cuenta desplegadora con fondos de gas. Su clave está en Secret Manager y **no se imprime ni
      se copia al repositorio**.
- [ ] Direcciones de los roles confirmadas: admin (EOA de D-12), treasury, minter, reception,
      pauser, burner, treasurer y royalty admin. Para `HotelOperations`: admin, jefe de
      mantenimiento, ama de llaves y respaldo de emergencia.
- [ ] Foundry 1.7.1 (`forge`, `cast`) y dependencias del monorepo instaladas.
- [ ] Copia de seguridad del registro actual `packages/contracts/deployments/31337.json` y de
      `packages/shared/deployments/31337.json` (si existe), fuera del repositorio.
- [ ] Commit/tag de release que se va a desplegar identificado.
- [ ] `DEPLOY_FAUCET=false` salvo aprobación expresa para staging.

**Atención al orden de claves:** `DeployAuction.s.sol` necesita que la cuenta que ejecuta tenga
`DEFAULT_ADMIN_ROLE` en `HotelNights` para conceder `AUCTION_ROLE` al contrato de subastas. Si se
despliega `HotelNights` con un EOA desplegador y se hace *handover* a otro admin, el desplegador
original ya no podrá ejecutar `DeployAuction`. Opciones válidas:

1. usar la misma EOA administradora (D-12) como desplegadora de los tres contratos; o
2. mantener la cuenta desplegadora con `DEFAULT_ADMIN_ROLE` hasta completar los tres despliegues
   y hacer el *handover* al final.

No se revoca el rol de administrador del EOA hasta terminar todos los despliegues.

---

## 2. Orden de despliegue

1. `HotelNights` (contrato canónico de noches).
2. `HotelOperations` (acciones firmadas).
3. `NightAuction` (subastas; necesita `CONTRACT_ADDRESS` de `HotelNights`).
4. Sincronización del registro (`packages/shared/deployments/31337.json`).

---

## 3. Carga segura de entorno

Cargar los valores desde Secret Manager en la sesión del operador, sin escribirlos en el
repositorio ni imprimirlos. Ejemplo de nombres de variables (los valores **no** se documentan):

```bash
export RPC_URL="<rpc-interno-de-staging>"
export DEPLOYER_PRIVATE_KEY="<desde-secret-manager>"
export ADMIN_ADDRESS="<eoa-admin>"
export TREASURY_ADDRESS="<treasury>"
export MINTER_ADDRESS="<minter>"
export RECEPTION_ADDRESS="<reception>"
export PAUSER_ADDRESS="<pauser>"
export BURNER_ADDRESS="<burner>"
export TREASURER_ADDRESS="<treasurer>"
export ROYALTY_ADMIN_ADDRESS="<royalty-admin>"
export DEPLOY_FAUCET="false"
```

No pegar valores de claves o secretos en tickets, MRs, este documento o logs.

---

## 4. Despliegue de `HotelNights`

Verificar primero la cadena:

```bash
cast chain-id --rpc-url "$RPC_URL"   # debe devolver 31337
```

Ejecutar:

```bash
pnpm --filter @hotel/contracts exec forge script \
  script/Deploy.s.sol:Deploy \
  --rpc-url "$RPC_URL" --broadcast --slow
```

Comprobar en la salida:

- dirección de `HotelNights`;
- bloque del contrato;
- admin definitivo y roles concedidos;
- que el faucet no se ha desplegado (`DEPLOY_FAUCET=false`).

Guardar `packages/contracts/deployments/latest.json` y
`packages/contracts/deployments/31337.json` como evidencia.

---

## 5. Despliegue de `HotelOperations`

Configurar las direcciones de operaciones (valores reales solo en el entorno):

```bash
export OPERATIONS_ADMIN_ADDRESS="<eoa-admin-operaciones>"
export HEAD_MAINTENANCE_ADDRESS="<wallet-jefe-mantenimiento>"
export HEAD_KEEPER_ADDRESS="<wallet-ama-de-llaves>"
export OWNER_BACKUP_ADDRESS="<wallet-respaldo>"
export OWNER_BACKUP_FOR_ROLE="HEAD_MAINTENANCE_ROLE"   # o HEAD_KEEPER_ROLE; vacío si no hay respaldo
```

Ejecutar:

```bash
pnpm --filter @hotel/contracts exec forge script \
  script/DeployOperations.s.sol:DeployOperations \
  --rpc-url "$RPC_URL" --broadcast --slow
```

Verificar el handover de `DEFAULT_ADMIN_ROLE` y los roles de jefe/ama de llaves/respaldo. El
registro crudo queda en `deployments/latest-operations.json` y `deployments/31337-operations.json`.

---

## 6. Despliegue de `NightAuction`

Tomar la dirección de `HotelNights` del registro recién generado y confirmar que la cuenta
desplegadora puede administrar `HotelNights` (ver §1):

```bash
export CONTRACT_ADDRESS="<address-de-HotelNights>"
export AUCTION_ADMIN_ADDRESS="<eoa-admin-subasta>"
```

Ejecutar:

```bash
pnpm --filter @hotel/contracts exec forge script \
  script/DeployAuction.s.sol:DeployAuction \
  --rpc-url "$RPC_URL" --broadcast --slow
```

Verificar:

- dirección de `NightAuction`;
- concesión de `AUCTION_ROLE` en `HotelNights` al contrato de subastas;
- handover de `DEFAULT_ADMIN_ROLE`, `AUCTION_ADMIN_ROLE` y `PAUSER_ROLE` si el admin final no es
  la cuenta desplegadora.

El registro crudo queda en `deployments/latest-auction.json` y `deployments/31337-auction.json`.

---

## 7. Sincronización del registro

Con los tres despliegues completados y los ficheros `latest*.json` presentes:

```bash
pnpm --filter @hotel/contracts sync
```

Debe escribir `packages/shared/deployments/31337.json` con:

- `address` y `deploymentBlock` de `HotelNights`;
- `operations.address`, `operations.deploymentBlock` y `operations.abiHash`;
- `auction.address`, `auction.deploymentBlock` y `auction.abiHash`;
- `faucet` solo si se desplegó (no en V0).

Revisar el JSON antes de continuar. El registro de `packages/contracts/deployments/31337.json`
también debe reflejar `HotelNights`; no se sobrescriben direcciones manualmente.

---

## 8. Valores que deben pasar al catálogo y al build

A partir del registro sincronizado y de las direcciones de los otros contratos:

| Variable | Origen |
|---|---|
| `CONTRACT_ADDRESS` / `NEXT_PUBLIC_CONTRACT_ADDRESS` | `address` de `HotelNights` |
| `DEPLOYMENT_BLOCK` / `NEXT_PUBLIC_DEPLOYMENT_BLOCK` | `deploymentBlock` de `HotelNights` |
| `HOTEL_OPERATIONS_CONTRACT_ADDRESS` | `operations.address` |
| `HOTEL_OPERATIONS_DEPLOYMENT_BLOCK` | `operations.deploymentBlock` |
| `NEXT_PUBLIC_AUCTION_ADDRESS` | `auction.address` |
| `NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK` | `auction.deploymentBlock` |

Los valores de build de la web (`NEXT_PUBLIC_*`) se inyectan en el pipeline como variables
protegidas; las direcciones de runtime se añaden al catálogo central mediante MR. No se usan
direcciones del entorno anterior.

---

## 9. Verificación posterior

- [ ] `cast code` devuelve bytecode en las tres direcciones.
- [ ] Roles verificados con `cast call`/lectura de contrato:
  `DEFAULT_ADMIN_ROLE`, `MINTER_ROLE`, `RECEPTION_ROLE`, `PAUSER_ROLE`, `BURNER_ROLE`,
  `TREASURER_ROLE`, `ROYALTY_ADMIN_ROLE`, `AUCTION_ROLE` en `HotelNights`; roles de
  `HotelOperations`, `NightAuction`.
- [ ] `forge test` local: 208/208.
- [ ] Registro `packages/shared/deployments/31337.json` sincronizado y revisado.
- [ ] Health de worker/mcp con las nuevas direcciones en staging (V0 C2/C3).
- [ ] Evidencia de direcciones, bloques, hashes de transacción, commit/tag y salida de tests,
      sin secretos, en `ANLUesGCP/evidencias/V0-fundacion-desplegable/`.

---

## 10. Rollback y fracaso

- Los contratos son inmutables: no se "deshace" un despliegue en cadena.
- Si un despliegue falla o queda incompleto, se documenta el incidente y se despliega un nuevo
  conjunto; no se reutilizan direcciones parciales en el catálogo.
- Un contrato con rol revocado o en pausa no se reactiva desde el pipeline de aplicación; se
  sigue el procedimiento de gobernanza (D-12: EOA en Secret Manager).
- El registro anterior se conserva hasta que el nuevo esté verificado; después se actualiza por
  release.

---

## 11. Verificación local realizada (2026-12-17)

Preflight ejecutado sobre un Anvil **local temporal** (no el global de la plataforma), con cuentas
de desarrollo públicas y sin tocar el registro versionado:

- `Deploy.s.sol`, `DeployOperations.s.sol` y `DeployAuction.s.sol` terminaron con éxito.
- `pnpm --filter @hotel/contracts sync` generó un registro con `address`, `operations` y
  **`auction`** (dirección, bloque y `abiHash`).
- El registro versionado de `packages/contracts/deployments/31337.json` se restauró y los
  artefactos del Anvil temporal se eliminaron.

Esto valida el orden de despliegue y la sincronización de los tres contratos; **no sustituye** el
despliegue real en el Anvil global de staging ni la prueba de V0 en Plataforma.

---

**Fin del procedimiento.**
