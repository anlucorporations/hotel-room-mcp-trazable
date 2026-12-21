# Cuentas y contratos — Anvil global de Anlu ES (chain-id 31337)

> **Estado vigente: verificado el 2026-12-20** (redespliegue `hotel` con `anlu-deploy up`).
> Este documento sustituye la versión anterior centrada en un Anvil local (`127.0.0.1:8545`).
> El entorno vigente es el Anvil global de la plataforma (`vm-stateful-es`, `10.20.0.11:8545`) y
> el entorno local de Docker/PostgreSQL/Redis/Anvil ya no se usa para desplegar.
>
> Evidencias y comandos de verificación: [`verificacion_datos.md`](verificacion_datos.md).

## 0. Cadena y contratos (verificado 2026-12-20)

| Comprobación | Valor verificado |
|---|---|
| RPC interno | `http://10.20.0.11:8545` (`vm-stateful-es`) |
| RPC público | `https://rpc.tail528be9.ts.net/eth?api_key=<key>` |
| `chainId` | `31337` (`0x7a69`) |
| Cabeza de cadena | bloque `4` al verificar |
| `HotelNights` | `0x12F4f5fBda81E032d2d63DABB43472f82004814a` — bloque `2`; `name()` = `Hotel Marina del Sol Nights`; `symbol()` = `HMSN` |
| `HotelOperations` | `0x8631c3d1d45e9E2762a37F3a01570C8be8d95287` — bloque `3` |
| `NightAuction` | `0x5bA8198f780a6B3F56Eb24E7e6404537B245Ef9A` — bloque `4` |
| `HotelNights.owner()` | `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3` |
| `HotelNights.pendingOwner()` | `0x0000000000000000000000000000000000000000` |
| `HotelNights.treasury()` | `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3` |
| `HotelNights.paused()` | `false` |
| `HotelNights.minListingPrice()` | `10000000000000000` wei (0,01 ETH) |
| `HotelNights.burnBatchMax()` | `50` |
| `HotelNights.totalSupply()` | revierte (no hay contador global; se cuenta por eventos `Mint`/`Burn`) |
| `HotelNights` → `AUCTION_ROLE` de `NightAuction` | `true` |
| `NightAuction.hotel()` | `0x12F4f5fBda81E032d2d63DABB43472f82004814a` |
| `NightAuction.paused()` | `false` |
| Habitaciones registradas on-chain | **0** (comprobadas las 50 del maestro: `isRoomRegistered` = `false`) |
| `HotelNights` con código | ✅ (bytecode no vacío) |
| `HotelOperations` con código | ✅ (bytecode no vacío) |
| `NightAuction` con código | ✅ (bytecode no vacío) |

> No hay contrato `Faucet` del proyecto desplegado ni referencia a uno en `anlu.yaml`; la UI de
> faucet queda oculta. No hay multisig Gnosis Safe desplegado (B-7 fuera de alcance).
>
> **Nota:** Los contratos anteriores (`0xc4D4…ED575`, `0x4Dd5…Bb71`, `0x1377…70a`) fueron
> reemplazados por el redespliegue del 2026-12-20. Las direcciones antiguas ya no tienen bytecode
> en la cadena vigente.

### Roles de `HotelOperations` y `NightAuction`

- En `HotelOperations`, `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3` tiene `DEFAULT_ADMIN_ROLE`,
  `HEAD_MAINTENANCE_ROLE` y `HEAD_KEEPER_ROLE`. Las demás wallets del proyecto no tienen roles
  en ese contrato.
- En `NightAuction`, `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3` tiene `DEFAULT_ADMIN_ROLE`.
- `NightAuction` está desplegado y no pausado (`paused() = false`).
- Los roles de `HotelNights` (MINTER_ROLE, RECEPTION_ROLE, BURNER_ROLE, PAUSER_ROLE,
  TREASURER_ROLE, ROYALTY_ADMIN_ROLE) están asignados al desplegador
  `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3`. Las hot-wallets de Secret Manager aún no
  tienen roles en los nuevos contratos y deben asignárseles antes de operar on-chain.

## 1. Wallets del proyecto (hot-wallets de Secret Manager)

Las claves privadas **no** están en el repositorio: viven en Secret Manager de `plataforma-anlu-es`
y el `anlu-deploy` las inyecta como variables de entorno. Las direcciones se obtuvieron derivándolas
de cada secreto con `cast wallet address` (sin imprimir la clave).

| Variable / secreto | Dirección | Saldo ETH | Nonce | Roles en `HotelNights` | Uso |
|---|---|---:|---:|---|---|
| `hotel-admin-private-key` | `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3` | **0.1533** | 10 | `DEFAULT_ADMIN_ROLE`, `MINTER_ROLE`, `RECEPTION_ROLE`, `PAUSER_ROLE`, `BURNER_ROLE`, `TREASURER_ROLE`, `ROYALTY_ADMIN_ROLE` | Owner, treasury, admin de `HotelOperations`/`NightAuction`; todas las roles en `HotelNights` |
| `hotel-minter-relayer-private-key` | `0xeCd16D70D380445891fa217739B5987B539B9607` | **0** | 0 | — | Registro de habitaciones y acuñación/publicación; **sin gas y sin roles aún** |
| `hotel-anchor-relayer-private-key` | `0x9cAabd8e2a0c43FbA29005639DB0016c04FEfa4b` | **0** | 0 | — | Anclaje de operaciones; **sin gas y sin roles aún** |
| `hotel-relayer-private-key` | `0x059CC68D1eA74bD30b0e3565f0fa480bdC03d26B` | **0** | 0 | — | Quema manual desde la web (relayer); **sin gas y sin roles aún** |
| `hotel-reception-private-key` | `0x850Ba3d8e6562de8a123d783459be0535e310dEC` | **0** | 0 | — | Anclaje de check-in desde recepción; **sin gas y sin roles aún** |
| `hotel-burner-private-key` | `0x78d4f0acd2bF323C3b519DF2055Be1c1E43b0AD5` | **0** | 0 | — | Quema programada del worker; **sin gas y sin roles aún** |

> **Hallazgo operativo (2026-12-20):** tras el redespliegue, solo la wallet del desplegador
> (`0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3`) tiene fondos (0.1533 ETH) y todos los roles
> en `HotelNights`. Las hot-wallets que deben firmar operaciones on-chain (`minter`, `anchor`,
> `relayer`, `reception`, `burner`) están a **0 ETH** y **sin roles asignados** en los nuevos
> contratos; hasta asignarles roles y fondearlas no podrán pagar gas ni operar.
>
> La wallet admin anterior (`0x5Ed920c8…DD49`) quedó con **0 ETH** y **0 nonce** tras el
> redespliegue; ya no es la administradora de los contratos vigentes.
>
> Esto es coherente con el estado del catálogo: 0 habitaciones, 0 noches y 0 ventas. La decisión
> de asignar roles y fondear estas wallets corresponde al responsable; no se cambió ningún saldo
> ni rol en la verificación.

### Cuentas del mnemónico clásico de Anvil

Las cuentas clásicas de Anvil (`0xf39F…2266`, `0x7099…79C8`, `0x3C44…93BC`, `0x90F7…b906`) siguen
existiendo con saldo en la cadena, pero **no son las hot-wallets del proyecto**: no tienen ningún
rol en `HotelNights` (comprobado con `hasRole`). La documentación anterior las usaba como
operadores por el entorno local retirado; no deben usarse para inyectar datos en Anlu ES.

## 2. Servicios y acceso

| Servicio | Estado verificado | Acceso |
|---|---|---|
| Anvil global | ✅ | `http://10.20.0.11:8545` (interno) · `https://rpc.tail528be9.ts.net/eth?api_key=<key>` (público) |
| PostgreSQL 17.12 | ✅ | `10.20.0.6:5432`, BD `hotel_nft`, usuario `hotel_app` |
| Redis 7.4.12 | ✅ | `10.20.0.12:6379`, autenticación con `hotel-redis-url` |
| Web | ✅ | http://127.0.0.1:4300 · https://hotel.tail528be9.ts.net/hotel/ |
| API pública | ✅ | http://127.0.0.1:4340 · https://hotel.tail528be9.ts.net/api/ |
| Worker | ✅ | http://127.0.0.1:4310/health (`lag 0`) |
| MCP | ✅ | http://127.0.0.1:4320/health · https://hotel.tail528be9.ts.net/mcp/ |
| Monitor | ✅ | http://127.0.0.1:4330/health |

Detalle de inventario y suites: [`inventario_sistema.md`](inventario_sistema.md).
Estado de la base y de los operadores: [`estado_inyeccion.md`](estado_inyeccion.md).

## 3. Cómo verificar (comandos reales)

```bash
export PATH="$HOME/.foundry/bin:$PATH"
RPC=http://10.20.0.11:8545
HN=0x12F4f5fBda81E032d2d63DABB43472f82004814a
OP=0x8631c3d1d45e9E2762a37F3a01570C8be8d95287
AU=0x5bA8198f780a6B3F56Eb24E7e6404537B245Ef9A

cast chain-id --rpc-url $RPC                    # 31337
cast block-number --rpc-url $RPC                # cabeza (4 al verificar)
cast code $HN --rpc-url $RPC | head -c 20       # bytecode no vacío
cast call $HN 'name()(string)' --rpc-url $RPC
cast call $HN 'owner()(address)' --rpc-url $RPC
cast call $HN 'treasury()(address)' --rpc-url $RPC
cast call $HN 'minListingPrice()(uint256)' --rpc-url $RPC
cast call $HN 'burnBatchMax()(uint256)' --rpc-url $RPC

# Roles de una wallet (ejemplo deployer)
ADMIN_ROLE=$(cast call $HN 'DEFAULT_ADMIN_ROLE()(bytes32)' --rpc-url $RPC)
cast call $HN 'hasRole(bytes32,address)(bool)' $ADMIN_ROLE \
  0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3 --rpc-url $RPC

# Saldo/nonce de una wallet
cast balance 0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3 --ether --rpc-url $RPC
cast nonce   0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3 --rpc-url $RPC

# Salud de la web y del MCP
curl -sS https://hotel.tail528be9.ts.net/hotel/api/health
curl -sS https://hotel.tail528be9.ts.net/mcp/health
```

Para comprobar los saldos/roles de las hot-wallets sin copiar secretos al repo, derivar la dirección
con `cast wallet address --private-key "$(gcloud secrets versions access latest --secret=<secreto>
--project=plataforma-anlu-es)"` y ejecutar `cast balance`/`cast call`; no imprimir la clave.

## 4. Registro de despliegue y coherencia

- El manifiesto `anlu.yaml` fija `CONTRACT_ADDRESS`, `NEXT_PUBLIC_CONTRACT_ADDRESS`,
  `NEXT_PUBLIC_DEPLOYMENT_BLOCK=2`, `HOTEL_OPERATIONS_CONTRACT_ADDRESS`,
  `HOTEL_OPERATIONS_DEPLOYMENT_BLOCK=3`, `NEXT_PUBLIC_AUCTION_ADDRESS` y
  `NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK=4`.
- `packages/shared/deployments/31337.json` se sincronizó a la instancia de staging:
  `HotelNights` bloque 2, `HotelOperations` bloque 3, `NightAuction` bloque 4.
- El archivo `packages/contracts/deployments/31337.json` (versionado) contiene la dirección
  `HotelNights` y el bloque 2; los archivos `latest-*.json` locales se actualizaron a las
  direcciones de staging.
- **Historial:** la documentación anterior de esta carpeta describía un Anvil local con
  `HotelNights` `0x9A676e…0866`, `HotelOperations` `0xa513e6…c853`, PostgreSQL local y worker en
  `127.0.0.1:8787`. Esos datos corresponden a una instancia previa y **no** son la vigente.
  Las direcciones previas de Anlu ES (`0xc4D4…ED575`, `0x4Dd5…Bb71`, `0x1377…70a`) fueron
  reemplazadas por el redespliegue del 2026-12-20.
