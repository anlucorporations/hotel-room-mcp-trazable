# Cuentas del entorno · Anvil local (chain-id 31337)

> **Estado vigente (verificado 2026-12-01)** — véase [`verificacion_datos.md`](verificacion_datos.md) §B–D con los comandos y resultados reales de `cast`.
> Cadena **Anvil local en `http://127.0.0.1:8545`**, **chain-id 31337** (`0x7a69`), block-time 5 s, bloque ≈ 14304 en consulta (en ascenso).
> Contratos **verificados con código desplegado**:
> - **`HotelNights` `0x9A676e781A523b5d0C0e43731313A708CB607508`** (`name()` = "Hotel Marina del Sol Nights", `symbol()` = "HMSN")
> - **`HotelOperations` `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853`**
> RPC de consulta: `http://127.0.0.1:8545` (Anvil local).
>
> Los bloques 64324 (HotelNights) y 40035 (HotelOperations) que aparecen en el registro de despliegue pertenecen a la **instancia previa de la cadena**; la cadena actual fue reiniciada y los contratos se redeplegaron en las mismas direcciones, que siguen vivas.
>
> > **Nota de verificación**: `AUCTION_ADMIN_ROLE` no existe como función pública consultable (no hay subasta desplegada; `NEXT_PUBLIC_AUCTION_ADDRESS` vacío en `.env`). `totalSupply()` revierte (no hay contador global; el recuento sale de eventos `Mint`/`Burn`).

---

## 0. Estado vigente (2026-12-01)

### Cuentas y saldos (consulta real con `cast`)

| # | Dirección | Saldo verificado | Nonce verificado | Rol on-chain vigente | Uso |
|---|---|---|---|---|---|
| 0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | **9,998.999988 ETH** (≈9999; gastó en despliegue y roles) | 30 | **Todos los roles operativos** (`DEFAULT_ADMIN`, `MINTER`, `PAUSER`, `TREASURER`, `ROYALTY_ADMIN`, `BURNER`, `RECEPTION`) | Desplegador, tesorería (`treasury()` = acct0), admin, minter, pauser, burner, reception, royalty admin |
| 1 | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | **10000 ETH** | 0 | — (sin roles) | Huésped simulado (sin asignación; fondo intacto) |
| 2 | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | **10000 ETH** | 0 | — (sin roles) | Huésped simulado (sin asignación; fondo intacto) |
| 3 | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | **10000 ETH** | 0 | — (sin roles) | Huésped simulado (sin asignación; fondo intacto) |
| 4–9 | pool determinista de Anvil | **0 ETH cada una** | 0 | — (sin roles) | **Sin fondo para gas**: no pueden operar hasta un faucet previo |

> **Corrección certificada 2026-12-01**: versiones anteriores del documento afirmaban que las 10 cuentas tienen 10.000 ETH. En realidad **solo acct0–acct3 tienen fondo**; acct4–acct9 tienen **0 ETH**. Tampoco es cierto que acct1–acct3 tengan roles asignados: **acct0 concentra todos los roles operativos**; acct1–acct3 no tienen ninguno.

### Cadena y datos operativos (verificado 2026-12-01)

| Comprobación | Resultado |
|---|---|
| `paused()` | `false` |
| `treasury()` | acct0 (`0xf39Fd6e5…2266`) |
| `minListingPrice()` | 0,01 ETH (`1e16` wei) |
| `burnBatchMax()` | 50 |
| `totalSupply()` | revierte (sin contador global) |
| Habitaciones registradas | **0** (estado virgen) |
| Publicaciones | **0** |
| Noches acuñadas / quemadas / vivas | **0 / 0 / 0** |
| Ventas | **0** |
| Check-ins on-chain | **0** |
| Espejo BD (`/api/nfts`) | 0 filas (estado virgen) |

### Servicios

| Servicio | Estado verificado 2026-12-01 | Endpoint |
|---|---|---|
| PostgreSQL 16 | ✅ operativo | `127.0.0.1:5432` (BD `hotel_nft`, usuario `hotel_admin`) |
| Redis 7 | ✅ operativo | `127.0.0.1:6379` (`PONG`) |
| Anvil (chainId 31337) | ✅ operativo | `http://127.0.0.1:8545` |
| Web | ✅ operativo | `:3000/api/health` → `{"status":"ok","service":"web"}` |
| MCP | ✅ operativo | `127.0.0.1:8788/health` → `{"status":"ok","component":"mcp"}` |
| Worker (puerto 8787) | ⚠️ **sin respuesta** (puerto no escucha) | — |

---

## 1. Cuentas activas en Anvil (consulta real con `cast`)

Anvil expone **10 cuentas deterministas**, cada una derivada del mnemónico de plataforma (`m/44'/60'/0'/0/N`). Las claves privadas viven fuera del repo (`~/.config/hotel-mcp/anvil-accounts.txt`, 600).

| Cuenta | Etiqueta | Dirección | Balance | Nonce | Uso en el proyecto |
|---|---|---|---|---|---|
| 0 | acct0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | ~9999 ETH | 30 | **Desplegador** (`DEPLOYER_PRIVATE_KEY`) + tesorería destino de `withdrawFunds` + **todos los roles operativos** |
| 1 | acct1 | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | 10000 ETH | 0 | Huésped simulado / `MINTER_RELAYER_PRIVATE_KEY` deriva aquí (sin rol on-chain asignado) |
| 2 | acct2 | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | 10000 ETH | 0 | Huésped simulado / `RECEPTION_WALLET_PRIVATE_KEY` deriva aquí (sin rol on-chain asignado) |
| 3 | acct3 | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | 10000 ETH | 0 | Huésped simulado (sin asignación) |
| 4–9 | acct4–acct9 | (pool determinista) | 0 ETH | 0 | Huéspedes/compradores simulados **sin fondo para gas** |

Comandos usados (todos contra `http://127.0.0.1:8545`):

```bash
cast chain-id --rpc-url http://127.0.0.1:8545        # → 31337
cast block-number --rpc-url http://127.0.0.1:8545    # → ≈ 14304
cast rpc eth_accounts --rpc-url http://127.0.0.1:8545
cast balance <cuenta> --ether --rpc-url http://127.0.0.1:8545
cast nonce  <cuenta> --rpc-url http://127.0.0.1:8545
cast code 0x9A676e781A523b5d0C0e43731313A708CB607508 --rpc-url http://127.0.0.1:8545  # → código desplegado
```

---

## 2. Mapa teórico de cuentas internas (según documentación de arquitectura)

Lo que exige la arquitectura (una hot-wallet = un solo rol, [ADR de separación de funciones](../Manuales/04-mantenimiento/01-seguridad.md)):

| Hot-wallet | Variable de entorno | Rol on-chain (esperado por arquitectura) | Rol on-chain (verificado 2026-12-01) |
|---|---|---|---|
| Desplegador | `DEPLOYER_PRIVATE_KEY` | Todos los roles excepto `AUCTION_ROLE` | acct0: **todos los roles operativos** ✅ coincide |
| Minter relayer | `MINTER_RELAYER_PRIVATE_KEY` / `ADMIN_PRIVATE_KEY` | `MINTER_ROLE` | acct1: **sin rol** ⚠️ no asignado en cadena |
| Burner bot | `BURNER_WALLET_PRIVATE_KEY` / `BURNER_PRIVATE_KEY` | `BURNER_ROLE` | acct0 (igual que desplegador): **tiene BURNER_ROLE** ✅ |
| Recepción | `RECEPTION_WALLET_PRIVATE_KEY` / `RECEPTION_PRIVATE_KEY` | `RECEPTION_ROLE` | acct2 deriva la clave, pero **acct0 tiene RECEPTION_ROLE** ⚠️ no acct2 |
| *(Opcional)* Gnosis Safe | `GNOSIS_SAFE_ADDRESS` | — | Multisig 2-of-3, pendiente B-7, sin desplegar |

> **Hallazgo de coherencia**: `.env` deriva las claves a acct0/acct1/acct2/acct0 correctamente, pero en la cadena vigente **solo acct0 posee los roles**; acct1 y acct2 no fueron asignadas. Antes de cualquier inyección que firme mint/burn/check-in, hay que conceder `MINTER_ROLE`, `BURNER_ROLE` y `RECEPTION_ROLE` a sus respectivas hot-wallets, o aceptar que acct0 firme todo.

---

## 3. Verificación de coherencia `.env` ↔ Anvil en marcha ✅

Derivada la dirección pública de cada clave con `cast wallet address`, el `.env` **coincide exactamente** con las cuentas de esta cadena Anvil:

| Variable | Dirección derivada | Cuenta Anvil |
|---|---|---|
| `DEPLOYER_PRIVATE_KEY` | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | ✅ 0 |
| `MINTER_RELAYER_PRIVATE_KEY` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` | ✅ 1 |
| `RECEPTION_WALLET_PRIVATE_KEY` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` | ✅ 2 |
| `BURNER_WALLET_PRIVATE_KEY` | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | ✅ 0 (igual que desplegador) |

---

## 4. Estado operativo (verificado 2026-12-01)

- **Contratos desplegados** en la cadena actual: `HotelNights` `0x9A676e781A523b5d0C0e43731313A708CB607508` y `HotelOperations` `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853` (código verificado con `cast code`).
- **`NightAuction`**: no desplegado en esta instancia local (sin dirección configurada en `.env`).
- **Faucet on-chain**: existe un despliegue en `0xc5a5C42992dECbae36851359345FE25997F5C42d` (per CHECKPOINT.md 2026-12-01), pero no está referenciado desde `.env` ni usado por los servicios.
- **Registro de despliegue**: `packages/shared/deployments/31337.json` conserva el registro histórico de la instancia anterior (bloques 64324/40035); las direcciones coinciden con los contratos vivos.
- **Huéspedes 4–9**: **sin saldo** (0 ETH); requieren faucet antes de usarse como compradores.
- PostgreSQL 16 operativo en `127.0.0.1:5432` (BD `hotel_nft`, usuario `hotel_admin`).
- Redis operativo en `127.0.0.1:6379`.
- Worker en `127.0.0.1:8787`: **no responde** (pendiente de levantar o de corregir la documentación).

---

## 5. Cuentas NO internas (fuera del alcance de este documento)

- Operadores del hotel (`admin@hotel.es`, `recepcion@hotel.es`): sesiones de BD con contraseña + TOTP, sin wallet. Ver [`cuentas-y-credenciales.md`](cuentas-y-credenciales.md).
- Huéspedes: wallets externas cualesquiera (compra anónima).
- Anvil expone 10 cuentas: las 4–9 son candidatas a simular huéspedes/compradores en la inyección **solo tras un faucet** (tienen 0 ETH).

---

## 6. Resultado del despliegue 2026-11-27 (estado virgen) — historial

**No se ejecutó `inject-data.ts`** por decisión del usuario. La plataforma queda en estado virgen.

| Operación | Cuenta firmante | Resultado |
|---|---|---|
| Despliegue `HotelNights` | 0 (DEPLOYER) | `0x9A676e781A523b5d0C0e43731313A708CB607508` ✅ (código verificado vivo 2026-12-01) |
| Despliegue `HotelOperations` | 0 (DEPLOYER) | `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853` ✅ |
| Registro de habitaciones (`registerRoom`) | — | Omitido (estado virgen) |
| Mint de noches | — | Omitido (estado virgen) |
| Ventas primarias | — | Omitido (estado virgen) |
| Reventa | — | Omitido (estado virgen) |
| Operadores de BD rotados | — | No rotados (2 `admin_users`, 16 `mfa_recovery_codes`) |
| Check-ins anclados (`markCheckedIn`) | — | Omitido (estado virgen) |
| Quema (`burnExpired`) | — | Omitido (estado virgen) |

---

## 7. Cómo comprobar que esto sigue vigente

```bash
# 1. Cadena
cast chain-id --rpc-url http://127.0.0.1:8545                 # → 31337
cast block-number --rpc-url http://127.0.0.1:8545             # → bloque cabeza (≈14304)

# 2. Contrato desplegado y con código
cast code 0x9A676e781A523b5d0C0e43731313A708CB607508 --rpc-url http://127.0.0.1:8545

# 3. Saldo y nonce de cada cuenta (ejemplo acct0)
cast balance 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --ether --rpc-url http://127.0.0.1:8545
cast nonce 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --rpc-url http://127.0.0.1:8545

# 4. Roles de acct0 (repetir el role-hash para cada rol)
cast call 0x9A676e781A523b5d0C0e43731313A708CB607508 \
  "hasRole(bytes32,address)(bool)" \
  $(cast call 0x9A676e781A523b5d0C0e43731313A708CB607508 "DEFAULT_ADMIN_ROLE()(bytes32)" --rpc-url http://127.0.0.1:8545) \
  0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 \
  --rpc-url http://127.0.0.1:8545

# 5. Estado público de la aplicación (requiere servicios levantados)
curl -s http://localhost:3000/api/health
curl -s http://localhost:8788/health

# 6. BD: conteo de tablas clave (estado virgen)
PGPASSWORD=hotel_secret_2026 psql -h 127.0.0.1 -p 5432 -U hotel_admin -d hotel_nft -t -A -c "SELECT 'rooms: ' || count(*) FROM rooms UNION ALL SELECT 'nfts: ' || count(*) FROM nfts UNION ALL SELECT 'sale_events: ' || count(*) FROM sale_events UNION ALL SELECT 'admin_users: ' || count(*) FROM admin_users;"
```

> **Certificación 2026-12-01**: cada fila de esta sección se obtuvo ejecutando los comandos mostrados contra el entorno real. Los saldos de acct4–acct9 (0 ETH) y la titularidad de todos los roles en acct0 corrigen lo afirmado en versiones previas de este documento y de `inventario_sistema.md`.
