# Cuentas del entorno · Anvil global GCP (chain-id 31337)

> ### Estado vigente (2026-11-21, release `v4-txblv-13`)
> Cadena **Anvil global** de `vm-blockchain`, **chain-id 31337** (`0x7a69`).
> Contrato **`HotelNights` `0x3829e9ca6a17E3530233FF376F5DF3B1261373FC`** (bloque 6803),
> **`NightAuction` `0x27f82c0a31FA30c827bd31d978c65e22B82D2f02`** (bloque 6812) y faucet on-chain
> `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476`. RPC de consulta:
> `https://vm-blockchain.tailb951ba.ts.net` (interno: `http://10.140.0.4:8546`).
>
> Los roles on-chain fueron handover ejecutados el 2026-11-20: cuenta #0 sin roles operativos
> (solo `treasury()`), #1 con `DEFAULT_ADMIN`+`MINTER`+`PAUSER`+`TREASURER`+`ROYALTY_ADMIN`+`AUCTION_ADMIN`,
> #2 con `BURNER`, #3 con `RECEPTION`. Verificado con `hasRole` y llamadas restringidas.

---

## 0. Estado vigente (2026-11-21)

### Cuentas y saldos

| # | Dirección | Saldo actual | Rol on-chain vigente | Uso |
|---|---|---|---|---|
| 0 | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | ~9999 ETH | `TREASURER_ROLE` | Tesorería (`treasury()`) |
| 1 | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | ~9999 ETH | `DEFAULT_ADMIN_ROLE`, `MINTER_ROLE`, `PAUSER_ROLE`, `TREASURER_ROLE`, `ROYALTY_ADMIN_ROLE`, `AUCTION_ADMIN_ROLE` | Admin / acuñación / pausa / tesorería / royalty / subastas |
| 2 | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | ~9999 ETH | `BURNER_ROLE` | Quema programada |
| 3 | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | ~9999 ETH | `RECEPTION_ROLE` | Check-in (`markCheckedIn`) |
| 4 | `0xf100d77F47B9ffF6a42C8b69Fe28295100B2C828` | ~9999 ETH | — | Huésped; 2 noches (`10120261216`, `21020270120`) |
| 5 | `0x2AeC7ad2C612BF3F4F09DD8d845DBaE673621f40` | ~9999 ETH | — | Huésped; 1 noche (`10820261223`) |
| 6 | `0xcE6E11e1260a16e1F92eA4F7DABF5D8b2f10C7EC` | ~9999 ETH | — | Huésped; 1 noche (`11820261230`) |
| 7 | `0x4d847937C12B289c2e3D6F3F08564c5ed008AE3a` | ~9999 ETH | — | Huésped; 1 noche (`12420270106`) |
| 8 | `0x63D6F5fCf959e1464544Be8cBB71D19c710EbFe6` | ~9999 ETH | — | Huésped; 1 noche (`20220270113`) |
| 9 | `0x7fE1B8BBFb363208104F396CDA095aA44ef1EA51` | ~9999 ETH | — | Huésped; 0 noches (vendió `21020270120` en reventa) |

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
cast chain-id --rpc-url https://vm-blockchain.tailb951ba.ts.net        # → 31337
cast rpc eth_accounts --rpc-url https://vm-blockchain.tailb951ba.ts.net
cast balance <cuenta> --ether --rpc-url https://vm-blockchain.tailb951ba.ts.net
cast nonce  <cuenta> --rpc-url https://vm-blockchain.tailb951ba.ts.net
cast code 0x3829e9ca6a17E3530233FF376F5DF3B1261373FC --rpc-url https://vm-blockchain.tailb951ba.ts.net  # → código desplegado
```

## 2. Mapa teórico de cuentas internas (según documentación vigente)

Lo que exige la arquitectura (una hot-wallet = un solo rol, [ADR de separación
de funciones](../Manuales/04-mantenimiento/01-seguridad.md)):

| Hot-wallet | Variable de entorno | Rol on-chain | Función interna |
|---|---|---|---|
| Desplegador | `DEPLOYER_PRIVATE_KEY` | — (renuncia tras *handover*) | Despliega `HotelNights`; dirección `treasury()` |
| Minter relayer | `MINTER_RELAYER_PRIVATE_KEY` | `MINTER_ROLE` | Firma el mint on-chain del back-office |
| Burner bot | `BURNER_BOT_PRIVATE_KEY` / `BURNER_WALLET_PRIVATE_KEY` | `BURNER_ROLE` | `burnExpired` programado (12:00 Europe/Madrid) |
| Recepción | `RECEPTION_WALLET_PRIVATE_KEY` | `RECEPTION_ROLE` | Firma `markCheckedIn` (ancla del check-in) |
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

## 6. Resultado de la inyección (2026-11-21 · release `v4-txblv-13`)

| Operación | Cuenta firmante | Resultado |
|---|---|---|
| Registro de habitaciones (`registerRoom`) | 1 (DEFAULT_ADMIN) | 50/50 ✅ |
| Mint de 6 noches (simple/doble/suite) | 1 (MINTER) | 6 ✅ |
| Ventas primarias | huéspedes 4–9 | 6 ✅ |
| Reventa (cuenta 7 → cuenta 4) | 7 lista, 4 compra | 1 ✅ |
| Royalty de reventa | — | Retenido en `pendingWithdrawals` ✅ |
| Check-ins anclados (`markCheckedIn`) | 3 (RECEPTION) | 0 (pendiente de uso real) |
| Quema (`burnExpired`) | 2 (BURNER) | Diaria, `NO_TOKENS` cuando no hay caducadas |
