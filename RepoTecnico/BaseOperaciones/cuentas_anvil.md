# Cuentas del entorno · Anvil local (chain-id 31337)

> ### Estado vigente (2026-11-24, redeploy completo — estado virgen)
> Cadena **Anvil local en `http://127.0.0.1:8545`**, **chain-id 31337** (`0x7a69`).
> Contrato **`HotelNights` `0x5fbdb2315678afecb367f032d93f642f64180aa3`** y
> **`HotelOperations` `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853`**. RPC de consulta:
> `http://127.0.0.1:8545` (Anvil local).
>
> Los roles on-chain fueron configurados en el redeploy 2026-11-24: cuenta #0 sin roles operativos
> (solo `treasury()`), #1 con `DEFAULT_ADMIN`+`MINTER`+`PAUSER`+`TREASURER`+`ROYALTY_ADMIN`,
> #2 con `BURNER`, #3 con `RECEPTION`. Verificado con `hasRole` y llamadas restringidas.

---

## 0. Estado vigente (2026-11-21)

### Cuentas y saldos

| # | Dirección | Saldo actual | Rol on-chain vigente | Uso |
|---|---|---|---|---|
| 0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | ~9999 ETH | `TREASURER_ROLE` | Tesorería (`treasury()`) |
| 1 | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | 10000 ETH | `DEFAULT_ADMIN_ROLE`, `MINTER_ROLE`, `PAUSER_ROLE`, `TREASURER_ROLE`, `ROYALTY_ADMIN_ROLE` | Admin / acuñación / pausa / tesorería / royalty |
| 2 | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | 10000 ETH | `BURNER_ROLE` | Quema programada |
| 3 | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | 10000 ETH | `RECEPTION_ROLE` | Check-in (`markCheckedIn`) |
| 4–9 | (pool determinista) | 10000 ETCada una | — | Huéspedes simulados (sin asignación aún, estado virgen) |

> Los saldos se recargaron tras el reinicio del 2026-11-19 (faucet on-chain / `anvil_setBalance`).
> Las claves privadas son las del mnemónico de plataforma, fuera del repo
> (`~/.config/hotel-mcp/anvil-accounts.txt`, 600).

### Cadena y datos operativos

| Comprobación | Resultado |
|---|---|
| `paused()` | `false` |
| `treasury()` | acct0 |
| `minListingPrice()` | 0,01 ETH |
| `burnBatchMax()` | 50 |
| Habitaciones registradas | **50** (`101–130` y `201–220`): 15 simple, 15 doble, 20 suite |
| Publicaciones | **50** (`RoomPublished`) |
| Noches acuñadas / quemadas / vivas | **56 / 50 / 6** |
| Ventas | **7** (6 primarias + 1 reventa) |
| Check-ins on-chain | **0** en esta cadena |
| Espejo BD (`/api/nfts`) | 56 filas: 50 `BURNED` + 6 `SOLD`; titulares = `ownerOf` |

### Servicios

- Web `web:v4-txblv-13` (`v4-txblv-13 · 21/11/2026`); `/health/ready` 200 (PostgreSQL, Redis y
  RPC UP).
- Worker `worker:v4-txblv-6`; `/health` 200, `lag 0`, `aggregateLag 0`, `emailDegraded false`.
- MCP `mcp:v4-txblv-6`; `/health` 200.

---

> **Documento histórico** (Anvil local, 2026-02-27). Se conserva para trazabilidad del primer
> despliegue y de la inyección local; no es el entorno vigente.

> Generado por `@InyectaDatos` · Paso 3 (consulta con `cast`) · 2026-02-27
> RPC: `http://localhost:8545` · Anvil arrancado con `--chain-id 81234 --block-time 2`
> (Anvil no estaba en marcha; se levantó una instancia limpia — ver §4).

## 1. Cuentas activas en Anvil (consulta real con `cast`)

Anvil expone **10 cuentas deterministas**, cada una con 10.000 ETH. Las relevantes
para el proyecto son las **4 primeras** (cuentas internas / hot-wallets):

| Cuenta | Dirección | Balance | Nonce | Uso en el proyecto |
|---|---|---|---|---|
| 0 | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | ~9999 ETH | — | **Desplegador** (`DEPLOYER_PRIVATE_KEY`) + tesorería destino de `withdrawFunds` |
| 1 | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | ~9999 ETH | — | Hot-wallet MINTER (`MINTER_RELAYER_PRIVATE_KEY`); `DEFAULT_ADMIN`+`MINTER`+`PAUSER`+`TREASURER`+`ROYALTY_ADMIN`+`AUCTION_ADMIN` |
| 2 | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | ~9999 ETH | — | Hot-wallet BURNER (`BURNER_WALLET_PRIVATE_KEY`); `BURNER_ROLE` |
| 3 | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | ~9999 ETH | — | Hot-wallet RECEPTION (`RECEPTION_WALLET_PRIVATE_KEY`); `RECEPTION_ROLE` |
| 4–9 | *(resto del pool determinista)* | ~9999 ETH | — | **Huéspedes/compradores simulados** |

Comandos usados:

```bash
cast chain-id --rpc-url https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app        # → 31337
cast rpc eth_accounts --rpc-url https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app
cast balance <cuenta> --ether --rpc-url https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app
cast nonce  <cuenta> --rpc-url https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app
cast code 0x3829e9ca6a17E3530233FF376F5DF3B1261373FC --rpc-url https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app  # → código desplegado
```

## 2. Mapa teórico de cuentas internas (según documentación vigente)

Lo que exige la arquitectura (una hot-wallet = un solo rol, [ADR de separación
de funciones](../Manuales/04-mantenimiento/01-seguridad.md)):

| Hot-wallet | Variable de entorno | Rol on-chain | Función interna |
|---|---|---|---|
| Desplegador | `DEPLOYER_PRIVATE_KEY` | — (renuncia tras *handover*) | Despliega `HotelNights`; dirección `treasury()` |
| Minter relayer | `MINTER_RELAYER_PRIVATE_KEY` / `ADMIN_PRIVATE_KEY` | `MINTER_ROLE` | Firma el mint on-chain del back-office |
| Burner bot | `BURNER_WALLET_PRIVATE_KEY` / `BURNER_PRIVATE_KEY` | `BURNER_ROLE` | `burnExpired` programado (12:00 Europe/Madrid) |
| Recepción | `RECEPTION_WALLET_PRIVATE_KEY` / `RECEPTION_PRIVATE_KEY` | `RECEPTION_ROLE` | Firma `markCheckedIn` (ancla del check-in) |
| *(Opcional)* Gnosis Safe | `GNOSIS_SAFE_ADDRESS` | — | Multisig 2-of-3, pendiente B-7, sin desplegar |

## 3. Verificación de coherencia `.env` ↔ Anvil en marcha ✅

Derivada la dirección pública de cada clave con `cast wallet address`, el `.env`
**coincide exactamente** con las cuentas 0–3 de esta cadena Anvil:

| Variable | Dirección derivada | Cuenta Anvil |
|---|---|---|
| `DEPLOYER_PRIVATE_KEY` | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | ✅ 0 |
| `MINTER_RELAYER_PRIVATE_KEY` | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | ✅ 1 |
| `BURNER_BOT_PRIVATE_KEY` = `BURNER_WALLET_PRIVATE_KEY` | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | ✅ 2 |
| `RECEPTION_WALLET_PRIVATE_KEY` | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | ✅ 3 |

## 4. Estado operativo (tras la inyección · 2026-11-21)

- **Contrato desplegado** en la cadena actual: `0x3829e9ca6a17E3530233FF376F5DF3B1261373FC` (bloque 6803), roles
  verificados con `cast`: tesorería en cuenta 0; DEFAULT_ADMIN/MINTER/PAUSER/TREASURER/ROYALTY_ADMIN
  en cuenta 1; BURNER en cuenta 2; RECEPTION en cuenta 3.
- **Faucet** desplegado y financiado: `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476`.
- **Huéspedes 4–9** financiados con saldo para gas.
- PostgreSQL 18 operativo en `10.140.0.2:5433` (BD `hotel_nft`, usuario `hotel_admin`).
- Redis operativo en `10.10.0.10:6379`.

## 5. Cuentas NO internas (fuera del alcance de este documento)

- Operadores del hotel (`admin@hotel.es`, `recepcion@hotel.es`): sesiones de BD
  con contraseña + TOTP, sin wallet. Ver
  [`cuentas-y-credenciales.md`](cuentas-y-credenciales.md).
- Huéspedes: wallets externas cualesquiera (compra anónima).
- Anvil expone 10 cuentas: las 4–9 sobrantes son candidatas a simular
  huéspedes/compradores en la inyección.

## 6. Resultado de la inyección (2026-11-24, redeploy completo — estado virgen)

**No se ejecutó `inject-data.ts`** por decisión del usuario. La plataforma queda en estado virgen.

| Operación | Cuenta firmante | Resultado |
|---|---|---|
| Despliegue `HotelNights` | 0 (DEPLOYER) | `0x5fbdb2315678afecb367f032d93f642f64180aa3` ✅ |
| Despliegue `HotelOperations` | 0 (DEPLOYER) | `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853` ✅ |
| Registro de habitaciones (`registerRoom`) | — | Omitido (estado virgen, no ejecutado) |
| Mint de noches | — | Omitido (estado virgen, no ejecutado) |
| Ventas primarias | — | Omitido (estado virgen, no ejecutado) |
| Reventa | — | Omitido (estado virgen, no ejecutado) |
| Operadores de BD rotados | — | No rotados (conservados del estado anterior) |
| Check-ins anclados (`markCheckedIn`) | — | Omitido (estado virgen, no ejecutado) |
| Quema (`burnExpired`) | — | Omitido (estado virgen, no ejecutado) |
