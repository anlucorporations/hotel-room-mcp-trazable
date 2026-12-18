# Despliegue de contratos de staging V0 (2026-12-18)

| | |
|---|---|
| **Fecha** | 2026-12-18, ~17:28–17:30 UTC |
| **Cadena** | Anvil global de staging, chainId **31337** (`10.20.0.11:8545`) |
| **Procedimiento** | `ANLUesGCP/Procedimiento_Despliegue_Contratos_V0.md` |
| **Resultado** | `HotelNights`, `HotelOperations` y `NightAuction` desplegados y verificados |
| **Clasificación** | Interna. No contiene claves privadas. |

## 1. Cuenta desplegadora y roles

Se usó la EOA administradora de D-12 (`hotel-admin-private-key`, dirección
`0x5Ed920c83A6e903c9B6fCBBF1657766BAB99DD49`), con **100 ETH** de gas transferidos desde la
cuenta de desarrollo de Anvil. Al ser la misma EOA admin y deployer no hubo handover.

| Rol en `HotelNights` | Dirección |
|---|---|
| Admin / royalty admin / pauser / treasurer | `0x5Ed920c83A6e903c9B6fCBBF1657766BAB99DD49` |
| Treasury | `0x5Ed920c83A6e903c9B6fCBBF1657766BAB99DD49` |
| MINTER_ROLE | `0xeCd16D70D380445891fa217739B5987B539B9607` (minter-relayer) |
| RECEPTION_ROLE | `0x850Ba3d8e6562de8a123d783459be0535e310dEC` (reception) |
| BURNER_ROLE | `0x78d4f0acd2bF323C3b519DF2055Be1c1E43b0AD5` (burner) **y** `0x059CC68D1eA74bD30b0e3565f0fa480bdC03d26B` (relayer de la web, concedido con `grantRole`) |

En `HotelOperations`, `HEAD_MAINTENANCE_ROLE` y `HEAD_KEEPER_ROLE` recaen en la EOA admin para
V0; no se configuró `OWNER_BACKUP` en esta pasada.

## 2. Contratos desplegados

| Contrato | Dirección | Bloque | Evidencia |
|---|---|---|---|
| `HotelNights` | `0xc4D4d1635130C094B1cdA54492dC2DABf6cED575` | 2 | Transacción broadcast; recibo `status=1` |
| `HotelOperations` | `0x4Dd570a369a5F5cFfD2fc598bF0a6F20dEFeBb71` | 9 | Transacción broadcast; recibo `status=1` |
| `NightAuction` | `0x13771DA2c4Bd488615FCBE0c27267bfae993a70a` | 12 | Transacción broadcast; recibo `status=1` |

`DEPLOY_FAUCET=false` (no se desplegó faucet). `AUCTION_ROLE` concedido al contrato de subastas.

## 3. Verificación

- `cast code` devuelve bytecode en las tres direcciones.
- Comprobadas con `hasRole`: admin (`DEFAULT_ADMIN_ROLE` = `bytes32(0)`), minter, reception, burner
  (dos direcciones). La verificación inicial con `keccak256("DEFAULT_ADMIN_ROLE")` daba `false`;
  el rol correcto en AccessControl es el hash cero.
- `NightAuction` tiene `AUCTION_ROLE` en `HotelNights` (log de concesión del script).
- `packages/shared/deployments/31337.json` regenerado con `scripts/sync-deployment.ts` (archivo
  gitignored): incluye address/blocks/abiHash de los tres contratos.
- `packages/contracts/deployments/31337.json` y `latest.json` actualizados al bloque real **2** del
  recibo. Nota: el script Foundry escribe `block.number` de la simulación (1) en el registro crudo;
  el `sync-deployment.ts` lo corrige desde el recibo. El archivo crudo versionado se corrigió a mano
  para no dejar un bloque erróneo. Se recomienda corregir los scripts en una tarea posterior.
- Se guardó copia del registro anterior en `~/backups/v0-contracts-20261218T172810Z/`.

## 4. Configuración incorporada a los manifiestos de staging

En `plataforma-cicd` (MR !3, rama `feat/hotel-staging-config`):

- `hotel-web-staging`: `CONTRACT_ADDRESS`, `HOTEL_OPERATIONS_CONTRACT_ADDRESS`, `MCP_BASE_URL` y
  `WORKER_BASE_URL` internos; se retiró la referencia al secreto del LLM (asistente deshabilitado
  en V0).
- `hotel-worker-staging`: `CONTRACT_ADDRESS`, `DEPLOYMENT_BLOCK=2`,
  `HOTEL_OPERATIONS_CONTRACT_ADDRESS`, `HOTEL_OPERATIONS_DEPLOYMENT_BLOCK=9`.
- `hotel-mcp-staging`: `CONTRACT_ADDRESS`, `DEPLOYMENT_BLOCK=2`,
  `OPERATIONS_CONTRACT_ADDRESS`, `OPERATIONS_DEPLOYMENT_BLOCK=9`.
- `hotel-monitor-staging`: `MONITOR_TARGETS` con las URLs internas de web, worker y mcp.

Los cuatro manifiestos validan con `deploy_guard.py validate`.

## 5. Pendiente

- Probar el primer despliegue de staging por el pipeline central y verificar `/health`.
- Revisar la autenticación servicio-a-servicio entre Cloud Run (los servicios están con
  `allow_unauthenticated: false`); las llamadas web→worker/mcp/monitor necesitarán un mecanismo
  de identidad (ID token de servicio o equivalente). No bloquea el healthcheck de V0, pero sí la
  funcionalidad de producto posterior.
- Backups/DR y rotación de la EOA administradora.
