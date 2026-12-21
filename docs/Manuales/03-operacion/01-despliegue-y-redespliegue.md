# 03 · Despliegue y redespliegue del contrato

> **Manual histórico (v1).** La red canónica vigente es el Anvil global de `vm-stateful-es` y el
> despliegue se hace con `anlu-deploy`; ver
> [`../../../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md`](../../../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md).

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/03-operacion/01-despliegue-y-redespliegue.md`](../../../RepoTecnico/Manuales/03-operacion/01-despliegue-y-redespliegue.md).
> **El contrato es inmutable**: si cambian las reglas, **no se actualiza**, se **redespliega** con
> una dirección nueva y se actualiza el registro. No hay mecanismo de actualización en caliente.

> ⚠️ **Las cuentas cambian según la cadena.** Las "cuenta 0/1/2/3" y las claves de ejemplo que
> cita este manual (y las de las pruebas E2E M4–M7) son del **mnemonic clásico de Anvil
> (`test…junk`) y valen SOLO contra un Anvil LOCAL de desarrollo** — en la cadena **GLOBAL** del
> entorno real están a 0 ETH y sin papeles (comprobado con `cast` el 2026-11-18). Para desplegar u
> operar sobre el Anvil global se usan las cuentas de **la plataforma** (acct0 `0xb4eCE…200DF` =
> tesorero/dueño y desplegador, acct1 `0x9423…5cEF` = admin/mintear/pausar, acct2 `0x89Dd…4eBe` =
> quemar, acct3 `0xc4d4…dFB41` = recepción; mapa on-chain en
> [04 · Entorno txbarlovento](../04-Despliegue/09-entorno-txbarlovento.md)). El despliegue
> **canario** de Google Cloud toma las claves del **gestor de secretos** (`hotel-*-private-key`),
> nunca del mnemonic clásico. **Las claves reales nunca se copian a los manuales.**

## Empezar en 5 minutos

Publicar el contrato tiene 4 pasos (detalles debajo):

1. Comprobar que la cadena es la correcta: `cast chain-id` → **31337**.
2. Desplegar: `forge script script/Deploy.s.sol:Deploy --rpc-url … --broadcast --slow`.
3. Sincronizar el registro: `pnpm --filter @hotel/contracts sync`.
4. Copiar al `.env` la dirección y el bloque nuevos.

## Antes de desplegar

1. **La cadena responde y es la esperada**:

   ```powershell
   cast chain-id --rpc-url http://127.0.0.1:8545     # debe imprimir 31337
   ```

   (Anvil local y Anvil global comparten el identificador; la Besu `81234` solo queda citada como
   historia).

2. **El contrato compila**: `pnpm contracts:build`.

3. **Variables del despliegue** (`Deploy.s.sol` las lee del `.env`):

   | Variable | ¿Obligatoria? | Por defecto |
   |---|---|---|
   | `DEPLOYER_PRIVATE_KEY` | **Sí** | — |
   | `ADMIN_ADDRESS` | No | el desplegador |
   | `TREASURY_ADDRESS` | No | el desplegador (en producción: la tesorería del hotel) |
   | `MINTER_ADDRESS`, `RECEPTION_ADDRESS`, `PAUSER_ADDRESS`, `BURNER_ADDRESS`, `TREASURER_ADDRESS` | No | el admin |
   | `MIN_LISTING_PRICE` | No | 0,01 ETH |
   | `DEPLOY_FAUCET` | No (`false`) | `false` — el grifo solo se despliega si se pide |

   Repartir los roles en cuentas distintas es lo que permite **demostrar** que nadie lo puede
   todo: el desplegador **renuncia** a su rol de administrador al terminar.

4. **Para el worker** antes de redesplegar.

## Despliegue canónico, paso a paso

```powershell
cd packages/contracts
forge script script/Deploy.s.sol:Deploy --rpc-url http://127.0.0.1:8545 --broadcast --slow
cd ../..
pnpm --filter @hotel/contracts sync
```

El guion: despliega el contrato, reparte los roles, despliega y financia el **grifo on-chain**
solo si `DEPLOY_FAUCET=true`, y hace el **relevo de gobernanza** (el desplegador renuncia a su rol).

`sync` escribe el registro canónico `packages/shared/deployments/31337.json`. Ejemplo del
**registro vigente** (Anvil global):

```json
{
  "chainId": 31337,
  "address": "0x3829e9ca6a17E3530233FF376F5DF3B1261373FC",
  "deploymentBlock": 6803,
  "abiHash": "0x17ba1919aaa02c8945822096b007790f6c63f844e35bfab4758edb7d56dfd6e2",
  "deployedAt": "2026-11-19T22:55:17.787Z"
}
```

Cópialo al `.env`:

```
CONTRACT_ADDRESS=0x3829e9ca6a17E3530233FF376F5DF3B1261373FC
NEXT_PUBLIC_CONTRACT_ADDRESS=0x3829e9ca6a17E3530233FF376F5DF3B1261373FC
NEXT_PUBLIC_DEPLOYMENT_BLOCK=6803
NEXT_PUBLIC_FAUCET_ADDRESS=   # vacío: en el despliegue vigente NO hay grifo on-chain (RF-19 pendiente)
```

Si cambias las `NEXT_PUBLIC_*`, reinicia el servidor de desarrollo o reconstruye la web.

## Verificar el despliegue con `cast`

```powershell
$C = "<DIRECCION_DEL_CONTRATO>"
$RPC = "http://127.0.0.1:8545"

cast code $C --rpc-url $RPC                                   # hay código (no vacío)
cast call $C "treasury()(address)" --rpc-url $RPC             # tesorería correcta
cast call $C "minListingPrice()(uint256)" --rpc-url $RPC      # 10000000000000000 = 0,01 ETH
cast call $C "paused()(bool)" --rpc-url $RPC                  # false
```

Comprobar los roles (que cada cuenta tenga el suyo y que **el desplegador ya no sea
administrador**):

```powershell
cast call $C "hasRole(bytes32,address)(bool)" $(cast keccak "DEFAULT_ADMIN_ROLE") <ADMIN> --rpc-url $RPC
cast call $C "hasRole(bytes32,address)(bool)" $(cast keccak "DEFAULT_ADMIN_ROLE") <DEPLOYER> --rpc-url $RPC   # false
```

Comprobar el royalty (5 % simple, 10 % suite), con el número de noche `habitación + AAAAMMDD`:

```powershell
cast call $C "royaltyInfo(uint256,uint256)(address,uint256)" 10220260615 100000000000000000 --rpc-url $RPC
cast call $C "royaltyInfo(uint256,uint256)(address,uint256)" 20120260615 100000000000000000 --rpc-url $RPC
```

Comprobar el **grifo de pruebas**: en el despliegue vigente **no hay contrato de grifo**
(el registro `31337.json` no tiene campo `faucet`; RF-19 sigue pendiente). Para comprobar un grifo
cuando se despliegue, verifica primero su dirección en el registro y luego su saldo:

```powershell
cast balance <DIRECCION_DEL_GRIFO> --rpc-url $RPC
```

## Redespliegue: cuándo y cómo

Aplica cuando cambia el contrato o cuando reiniciaste Anvil:

1. **Para el worker.**
2. Decide sobre Anvil: **reiniciarlo borra todo el estado** (la dirección vuelve a ser la misma,
   pero las noches, ventas y check-ins se pierden); no reiniciarlo produce una **dirección
   nueva** y hay que actualizar registro y `.env`.
3. Despliega con el guion canónico (pasa de nuevo las direcciones de roles: un despliegue nuevo
   **no hereda** roles).
4. `pnpm --filter @hotel/contracts sync` y actualiza el `.env`.
5. Verifica con `cast` (§ anterior), especialmente el relevo de gobernanza.
6. Arranca el worker y comprueba `/health`: si el índice va por delante, el worker **rebobina**
   solo al bloque de despliegue y marca la salud degradada mientras dura.
7. Re-mintea el inventario si reiniciaste Anvil (desde `/admin/mint`).
8. Rota operadores si el entorno se compartió.

### Reinicio COMPLETO (cadena limpia + datos)

```powershell
pwsh scripts/dev/deploy-local.ps1 -Stop            # 1. parar
pnpm --filter @hotel/shared reset:index -- --apply # 2. limpiar el índice (conserva operadores)
anvil --chain-id 31337 --block-time 2              # 3. cadena nueva (SIEMPRE 31337)
pnpm --filter @hotel/contracts sync                # 4. redesplegar + sincronizar
pwsh scripts/dev/deploy-local.ps1                  # 5. construir y arrancar
pnpm inject:data                                   # 6. inyectar datos
pnpm verify:accounts                               # 7. comprobar la topología
```

**Por qué se limpia el índice a mano**: al reiniciar Anvil el contrato vuelve a la misma
dirección, así que el worker no ve un redespliegue; sin la limpieza, el panel podría mezclar
noches de la cadena vieja y de la nueva.

## El registro de despliegue: qué se guarda

| Fichero | Qué es | ¿Se versiona? |
|---|---|---|
| `packages/shared/deployments/31337.json` | Registro **canónico** (dirección, bloque, huella del ABI, fecha, grifo) | **Sí** |
| `packages/contracts/deployments/…` | Registro crudo que escribe Foundry | No |

---

*Volver: [Operación](README.md) · [E2E y verificación](02-e2e-y-verificacion.md) · Manual técnico:
[`RepoTecnico/Manuales/03-operacion/01-despliegue-y-redespliegue.md`](../../../RepoTecnico/Manuales/03-operacion/01-despliegue-y-redespliegue.md)*
