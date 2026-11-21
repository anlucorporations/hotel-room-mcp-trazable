# Cuentas del entorno · Anvil global GCP (chain-id 31337)

> ### ⚠️ Anvil reiniciado el 2026-11-19 (~19:07 UTC): el estado de abajo ya NO es vigente
> El reinicio de `anvil.service` (sin `--state`) borró los contratos. Verificado tras el reinicio:
> cadena en bloque 0xe, **HotelNights, NightAuction y faucet sin código**, nonces 0 en las 10 cuentas.
> Volcado previo: `vm-blockchain:~/anvil-backups/state-20261119-190734.hex`. Hay que redesplegar los
> contratos y actualizar esta sección. Lo que sigue (estado anterior) queda como historia.
>
> ### (Anterior) Estado vigente (2026-11-19, verificado on-chain)
> Cadena **Anvil global** de `vm-blockchain`, **chain-id 31337** (`0x7a69`), bloque **248 714**.
> Contrato **`HotelNights` `0xC28A41F67436047D26bEa3C167eEd56A9cA80866`** (bloque 112677),
> **`NightAuction` `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e`** (bloque 112785) y faucet on-chain
> `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476`. RPC de consulta:
> `https://hotel-anvil-proxy-173076294289.europe-west1.run.app`.
>
> **El resto del documento conserva la historia** del Anvil local (81234) y del despliegue anterior
> `0xc66a…`; no debe usarse como estado operativo. La sección §0 resume lo vigente.

## 0. Estado vigente (2026-11-19)

### Cuentas y saldos

| # | Dirección | Saldo actual | Rol on-chain vigente | Uso |
|---|---|---|---|---|
| 0 | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | **100 ETH** | `TREASURER_ROLE` | Tesorería (`treasury()`) |
| 1 | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | **100 ETH** | `DEFAULT_ADMIN_ROLE`, `MINTER_ROLE`, `PAUSER_ROLE`, `TREASURER_ROLE`, `ROYALTY_ADMIN_ROLE` | Admin / acuñación / pausa / tesorería / royalty |
| 2 | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | **100 ETH** | `BURNER_ROLE` | Quema programada |
| 3 | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | **100 ETH** | `RECEPTION_ROLE` | Check-in (`markCheckedIn`) |
| 4 | `0xf100d77F47B9ffF6a42C8b69Fe28295100B2C828` | **100 ETH** | — | Huésped; 2 noches (`10120261216`, `21020270120`) |
| 5 | `0x2AeC7ad2C612BF3F4F09DD8d845DBaE673621f40` | **10 ETH** | — | Huésped; 1 noche (`10820261223`) |
| 6 | `0xcE6E11e1260a16e1F92eA4F7DABF5D8b2f10C7EC` | **10 ETH** | — | Huésped; 1 noche (`11820261230`) |
| 7 | `0x4d847937C12B289c2e3D6F3F08564c5ed008AE3a` | **10 ETH** | — | Huésped; 1 noche (`12420270106`) |
| 8 | `0x63D6F5fCf959e1464544Be8cBB71D19c710EbFe6` | **10 ETH** | — | Huésped; 1 noche (`20220270113`) |
| 9 | `0x7fE1B8BBFb363208104F396CDA095aA44ef1EA51` | **10 ETH** | — | Huésped; 0 noches (vendió `21020270120` en reventa) |

> Los saldos de acct0–acct4 ya no son 10 ETH: se han añadido fondos (faucet on-chain /
> `anvil_setBalance`) y el resultado es 100 ETH. Las claves son las del mnemónico de plataforma, fuera del repo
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

- Web `web:v4-txblv-10` (`hotel-mcp-web-00021-buy`, 100 %); `/health/ready` 200 (PostgreSQL, Redis y
  RPC UP).
- Worker `worker:v4-txblv-6` (`hotel-mcp-worker-00025-mez`); `/health` 200, `lag 0`,
  `aggregateLag 0`, `emailDegraded false`, quema diaria activa (`NO_TOKENS`).
- MCP `mcp:v4-txblv-6` (`hotel-mcp-mcp-00006-guz`); `/health` 200, bloque 248 714.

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
| 0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | 10.000 ETH | 0 | **Desplegador** (`DEPLOYER_PRIVATE_KEY`) + tesorería destino de `withdrawFunds` |
| 1 | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | 10.000 ETH | 0 | Hot-wallet MINTER (`MINTER_RELAYER_PRIVATE_KEY`); `MINTER_ROLE` **concedido el 2026-10-05** en el contrato vigente |
| 2 | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | 10.000 ETH | 0 | Hot-wallet BURNER (`BURNER_BOT_PRIVATE_KEY`); `BURNER_ROLE` **concedido el 2026-10-05** en el contrato vigente |
| 3 | `0x90F79bf6EB2c4f870365e785982E1f101e93b906` | 10.000 ETH | 0 | Hot-wallet RECEPTION (`RECEPTION_WALLET_PRIVATE_KEY`); rol tras redespliegue |
| 4–9 | *(resto del pool determinista)* | 10.000 ETH | 0 | **Huéspedes/compradores simulados** (aprobado, Paso 4) |

Comandos usados:

```bash
cast chain-id --rpc-url http://localhost:8545        # → 81234
cast rpc eth_accounts --rpc-url http://localhost:8545
cast balance <cuenta> --ether --rpc-url …            # → 10000 ETH
cast nonce  <cuenta> --rpc-url …                     # → 0
cast code 0x5fbdb2315678afecb367f032d93f642f64180aa3 --rpc-url …  # → 0x (sin código, §4)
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

| Variable | Clave (prefijo) | Dirección derivada | Cuenta Anvil |
|---|---|---|---|
| `DEPLOYER_PRIVATE_KEY` | `ac0974be…` | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | ✅ 0 |
| `MINTER_RELAYER_PRIVATE_KEY` | `59c6995e…` | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | ✅ 1 |
| `BURNER_BOT_PRIVATE_KEY` = `BURNER_WALLET_PRIVATE_KEY` | `5de4111a…` | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | ✅ 2 |
| `RECEPTION_WALLET_PRIVATE_KEY` | `7c852118…` | `0x90F79bf6EB2c4f870365e785982E1f101e93b906` | ✅ 3 |

> **Corrección documental aplicada.** La documentación previa
> ([01-variables-de-entorno.md:37-39](../Manuales/02-instalacion/01-variables-de-entorno.md))
> mostraba los *prefijos de las claves privadas* (`0x59c6995e…690d`, etc.) como si
> fueran *direcciones*, lo que inducía a error: la dirección real de la cuenta 1 es
> `0x7099…79C8`, no `0x59c6…690d`. El manual ya está corregido. **No hubo que
> tocar `.env`** (decisión A resuelta sin cambios).

## 4. Estado operativo (tras la inyección · 2026-02-27)

- **Contrato desplegado** en la cadena actual: `0x5FbD…0aa3` (bloque 20), roles
  verificados con `cast`: tesorería en cuenta 0; DEFAULT_ADMIN/MINTER/PAUSER/TREASURER
  en cuenta 1; BURNER en cuenta 2; RECEPTION en cuenta 3; **desplegador revocado**.
- **Faucet** desplegado y financiado con 100 ETH: `0x0165…Eb8F`.
- **Huéspedes 4–9** financiados con 20 ETH de gas cada uno.
- Redis 7.0.15 operativo en `:6379` (sin root: `.deb` extraído en `/tmp/redis7`,
  lanzador `/tmp/redis7/start-redis.sh`).
- PostgreSQL 16 operativo en `:5432` (mismo método: `/tmp/pg16`; cluster
  `/tmp/pgdata`; rol `hotel_admin` + BD `hotel_nft_dev` creados según B-1).
- ⚠️ **Estos servicios no sobreviven a un apagón del entorno**: tras reinicio hay
  que volver a levantar anvil/redis/postgres y redesplegar (`pnpm deploy:local`
  con las variables de roles del despliegue + `pnpm sync`).

## 5. Cuentas NO internas (fuera del alcance de este documento)

- Operadores del hotel (`admin@hotel.es`, `recepcion@hotel.es`): sesiones de BD
  con contraseña + TOTP, sin wallet. Ver
  [casos_uso_incremento.md](../incremento_v3/casos_uso_incremento.md).
- Huéspedes: wallets externas cualesquiera (compra anónima).
- Anvil expone 10 cuentas: las 4–9 sobrantes son candidatas a simular
  huéspedes/compradores en la inyección (Paso 5).

## 6. Resultado de la inyección (2026-02-27 · Pasos 4–6)

| Operación | Cuenta firmante | Resultado |
|---|---|---|
| Registro de habitaciones (`registerRoom`) | 1 (DEFAULT_ADMIN) | 50/50 ✅ |
| Mint de 6 noches (simple/doble/suite) | 1 (MINTER) | 6 ✅ |
| Ventas primarias | huéspedes 4–9 | 6 ✅ |
| Reventa 0.15 ETH (cuenta 7 → cuenta 4) | 7 lista, 4 compra | 1 ✅ |
| Royalty de reventa (5 % habitación doble) | — | 0.0075 ETH retenidos; vendedor acumula 0.1425 ETH en `pendingWithdrawals` ✅ |
| Check-ins anclados (`markCheckedIn`) | 3 (RECEPTION) | 2 ✅ |
| Quema (`burnExpired`) | 2 (BURNER) | ⏸ omitida: requiere noches caducadas (tiempo de cadena); pendiente en demo |

Adaptación del guion: `packages/contracts/scripts/dev-accounts.ts` (pool por índice
0–9) e `inject-data.ts` (matriz de roles y huéspedes 4–9); manuales `docs/inyeccion-datos.md`
y `RepoTecnico/Manuales/01-arquitectura/01-monorepo.md` alineados. Credenciales de
operadores entregadas fuera del repositorio (`/tmp/operadores-inyeccion-local.txt`).

---

## Quema programada — estado verificado (2026-10-05)

**Antes de este ciclo la quema NO se ejecutaba en el despliegue**: el worker no tenía ninguna
variable de quema, así que `startBurnSchedulerIfConfigured` devolvía `null` y el planificador ni
siquiera arrancaba (solo quedaba un aviso en los logs).

| Pieza | Estado |
|---|---|
| `BURNER_ROLE` | Concedido a la **cuenta 2** (hot-wallet documentada) el 2026-10-05, tx `0x10a4fcff…` (bloque 486). Antes lo tenía el desplegador |
| Clave del quemador | Secreto `hotel-burner-private-key` (Secret Manager) con `secretAccessor` para `hotel-mcp-run@` y `ci-deployer@` |
| Worker | `BURNER_WALLET_PRIVATE_KEY` (secreto) + `BURN_HOUR_LOCAL=12`, `BURN_TIMEZONE=Europe/Madrid`, `BURNER_MIN_BALANCE_NATIVE=1` |
| Cadencia | **Diaria a las 12:00 Europe/Madrid** (hora de salida), con cerrojo `hotel:burn:day:<día>`; `BURN_INTERVAL_MS` solo se usó para verificar y se retiró |
| Evidencia del ciclo | 2026-10-05 19:42:44 · `planificador de quema: ciclo terminado` → `reason: NO_TOKENS` · `[Burner] No hay noches impagas caducadas pendientes de quema.` |
| Operador | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` (cuenta 2), saldo 10.000 ETH (umbral 1) |

**Candidatas a quema**: `nfts` con `status = 'AVAILABLE'` y `check_in_date < hoy` (el reloj del ciclo
es el **de la cadena**, que es el que decide la caducidad en el contrato). Las 7 noches caducadas que
existían (2026-09-28 → 2026-10-04) **ya estaban quemadas**; hoy no hay ninguna viva con fecha pasada.

> **Pendiente de gobierno**: el desplegador (cuenta 0) **sigue conservando** `BURNER_ROLE` (y el resto).
> Lo correcto según el diseño es revocárselo y dejar el rol solo en la hot-wallet dedicada; no se hizo
> en este ciclo para no tocar otros flujos (mint, pausa, tesorería) a la vez.

---

## Estado verificado en la cadena anterior (2026-10-05) — histórico

> **Superado por el despliegue `0xC28A…0866` del 2026-11-15.** Se conserva como historia.

Consulta directa por RPC contra `https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app`
(**chain-id 31337**, contrato `0xc66ab83418c20a65c3f8e83b3d11c8c3a6097b6f`).

### Roles por cuenta (on-chain, tras la alineación del 2026-10-05)

| Cuenta | Dirección | Roles | Papel |
|---|---|---|---|
| **0** | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `DEFAULT_ADMIN`, `MINTER`, `BURNER`, `TREASURER`, `RECEPTION`, `PAUSER` · **y es `treasury()`** | **Desplegador y cartera OPERADORA del panel** |
| **1** | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `MINTER` | Hot-wallet de acuñación |
| **2** | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `BURNER` | Hot-wallet de quema (clave en el secreto `hotel-burner-private-key`) |
| **3** | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `RECEPTION` | Hot-wallet de recepción (`markCheckedIn`) |
| 4–9 | `0x15d34A…`, `0x996550…`, `0x976EA7…`, `0x14dC79…`, `0x23618e…`, `0xa0Ee7A…` | **ninguno** | Huéspedes/compradores simulados |

Cambios de la alineación (firmados por la cuenta 0, que es `DEFAULT_ADMIN`):

| Cambio | Tx | Bloque |
|---|---|---|
| `MINTER_ROLE` → cuenta 1 | `0xfc912ccd4d…` | 488 |
| `RECEPTION_ROLE` → cuenta 3 | `0xb2ee17ed67…` | 489 |
| `RECEPTION_ROLE` retirado de la cuenta 1 | `0x91de51d96c…` | 490 |
| `BURNER_ROLE` → cuenta 2 (ciclo anterior) | `0x10a4fcff06…` | 486 |

### ¿Quién firma de verdad? (evidencia on-chain)

El panel de administración firma con la **cartera conectada en el navegador** (`useAdminWrite` →
`writeContract`); **no hay relayer en la web** (`MINTER_RELAYER_PRIVATE_KEY` solo se usa en los E2E de
`packages/contracts/scripts/e2e`). Por eso, en este despliegue **todo lo ha firmado la cuenta 0**:

| Operación | Eventos | Firmante |
|---|---|---|
| `mint` (MINTER) | 97 | **cuenta 0** |
| `burnExpired` (BURNER) | 7 | **cuenta 0** |
| `registerRoom` (DEFAULT_ADMIN) | 50 | **cuenta 0** |

> **Consecuencia práctica:** revocar de la cuenta 0 los roles que el panel usa (`MINTER`, `BURNER`,
> `RECEPTION`, `PAUSER`, `TREASURER`) **rompería el panel** para quien conecte esa cartera: las
> operaciones revertirían con `AccessControlUnauthorizedAccount`. Por eso la alineación de roles se
> hizo **aditiva** (cada hot-wallet con su rol) y **no** se retiró nada de la cuenta 0.
>
> Para llegar al **mínimo privilegio estricto** (el desplegador sin roles operativos) hace falta una de
> estas dos cosas, en este orden:
> 1. **Que el operador importe en su cartera las claves de las hot-wallets** y conecte la que toca en
>    cada pantalla (mint → cuenta 1, quemar → cuenta 2, check-in → cuenta 3).
> 2. **Un relayer en servidor** que firme las operaciones privilegiadas (como ya hacen los E2E con
>    `MINTER_RELAYER_PRIVATE_KEY`), y entonces sí revocar de la cuenta 0.

### Noches vivas por dueño (histórico 2026-10-05)

> **No vigente**: el inventario de esa cadena fue reemplazado. El reparto actual (6 noches vivas)
> está en §0.

| Dueño | Noches | Lectura |
|---|---|---|
| Cuenta 0 (tesorería) | **83** | Inventario del hotel sin vender |
| Cuenta 2 (BURNER) | **5** (10120261027, 10820261103, 11820261110, …) | Actuó de comprador en la inyección |
| Cuenta 3 (RECEPTION) | **2** (12420261117, 21020261201) | Actuó de comprador en la inyección |
| Cuentas 4–9 | 0 | Los huéspedes documentados no tienen inventario |

> Las claves privadas de las 10 cuentas son las **deterministas de Anvil** (públicas y conocidas); en
> el repo viven en `.env` (`DEPLOYER_…`, `MINTER_RELAYER_…`, `BURNER_WALLET_…`, `RECEPTION_WALLET_…`) y
> solo la del quemador está además en GCP Secret Manager. `GNOSIS_SAFE_ADDRESS` **no** está definido.

---

## Registro de reinicio de saldos (2026-11-17)

- Nodo: **Anvil GCP** (`vm-blockchain`, `100.85.239.67:8545`, chain-id **31337**).
- Operación: `anvil_setBalance` sobre las 10 cuentas del mnemonic de la plataforma
  (`blockchain-anvil-mnemonic`, REF-SEC-01/22), HD-path `m/44'/60'/0'/0/i`.
- Motivo: pedido del dueño («reinicia los saldos de las cuentas de anvil en gcp»).
- **Corrección de cifra (2026-11-18, verificado con `cast` contra el RPC público)**: el saldo
  vigente entonces era **10 ETH por cuenta** (acct0 `9,999286…`, acct1 `10,000000…`, acct2
  `9,999839…`), no «10.000 ETH» como se registró inicialmente en este apartado.
- **Actualización (2026-11-19)**: tras las recargas (faucet on-chain / `anvil_setBalance`), acct0–acct4
  tienen **100 ETH** y acct5–acct9 **10 ETH**; el detalle vigente está en §0.
- **Sin reset del nodo**: los contratos Hotel (`0xC28A…0866`) y Auction (`0x74Cf…b1e`)
  quedaron intactos y operativos (verificado por código desplegado).
- Snapshot posterior: `/home/lucci/gcp-tmp/anvil-snapshot-post-reset.json` (56 MB, 600).

---

## Verificación 2026-11-19

Consulta con `cast` contra el RPC público de la cadena 31337 (bloque 248 714):

| Cuenta | Saldo | Nonce | Resultado |
|---|---|---|---|
| acct0 `0xb4eCE9…00DF` | 100 ETH | 102 | coincide |
| acct1 `0x9423e3…5cEF` | 100 ETH | 161 | coincide |
| acct2 `0x89Dd06…4eBe` | 100 ETH | 24 | coincide |
| acct3 `0xc4d475…FB41` | 100 ETH | 7 | coincide |
| acct4 `0xf100d7…C828` | 100 ETH | 37 | coincide |
| acct5 `0x2AeC7a…1f40` | 10 ETH | 5 | coincide |
| acct6 `0xcE6E11…0C7EC` | 10 ETH | 4 | coincide |
| acct7 `0x4d8479…8AE3a` | 10 ETH | 1 | coincide |
| acct8 `0x63D6F5…bFe6` | 10 ETH | 1 | coincide |

Dueños de las noches vivas (`ownerOf`): acct4 (2 noches), acct5, acct6, acct7 y acct8 (1 cada una). Coincide con la tabla de titulares.
