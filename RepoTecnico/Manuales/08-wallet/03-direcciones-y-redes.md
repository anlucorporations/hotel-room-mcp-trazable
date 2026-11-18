# Direcciones y redes: tabla de referencia para la wallet

> Manual técnico de referencia. Reúne las **direcciones correctas** y los **datos de red** que hay que usar al registrar la cartera y al configurar la aplicación. Válido para huéspedes (`01-huesped-conexion-wallet.md`) y operadores (`02-operadores-alta-wallet.md`).

## Tema: red a usar en este manual (Anvil, 31337)

### Sección: Parámetros de la red personalizada

Esta es la **red elegida para este manual**. Regístrala en la cartera con estos valores exactos:

| Campo de la cartera | Valor exacto |
|---|---|
| Nombre de la red | `Anvil Hotel Marina del Sol` |
| URL de RPC | `http://127.0.0.1:8545` (desarrollo) · `https://hotel-anvil-proxy-173076294289.europe-west1.run.app` (despliegue, proxy del Anvil global en `100.85.239.67:8545`) |
| ID de cadena (Chain ID) | `31337` |
| ID hexadecimal (`eth_chainId`) | `0x7a69` |
| Símbolo de moneda | `ETH` |
| Decimales | `18` |
| URL del explorador | *(vacío)* |

Referencias de código:

- `chainId` 31337: `packages/shared/src/constants.ts:13` (`CHAIN_ID`).
- Nombre de red: `packages/shared/src/constants.ts:14` («Anvil Hotel Marina del Sol»).
- RPC local: `packages/shared/src/constants.ts:18` (`ANVIL_RPC_URL = "http://127.0.0.1:8545"`) y `apps/web/src/config/chain.ts:13`.
- Definición `anvilChain`: `packages/shared/src/network.ts:28-35`.
- Conversión a hex para la cartera: `apps/web/src/lib/wallet-chain.ts:29` (`numberToHex`).
- En desarrollo y en el despliegue se usa la **misma cadena 31337**: la red se distingue solo por la
  URL del RPC (`apps/web/src/config/chain.ts:83`–`:92`). El script de ensayo
  `scripts/dev/f8-rehearsal.sh:39` y las constantes ya coinciden en `31337`.

Para arrancar el nodo local con esta cadena (referencia, no se modifica nada aquí):

```bash
anvil --chain-id 31337 --port 8545
```

---

## Tema: tabla de direcciones correctas

### Sección: Contratos y cuentas de dev

| Elemento | Dirección | Uso | Fuente |
|---|---|---|---|
| **HotelNights** (contrato desplegado) | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` | Contrato de noches al que apunta la aplicación (bloque 112677) | `packages/shared/deployments/31337.json` |
| **Faucet de pruebas** | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` | Grifo de ETH de pruebas (100 ETH, **verificado** con `cast code`; `amount()` = 30 ETH, re-verificado 2026-11-18) | `packages/shared/deployments/31337.json` (`faucet`) |
| **NightAuction** (subastas, C2) | `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e` | Subastas premium; `AUCTION_ROLE` concedido en HotelNights | `packages/contracts/deployments/31337-auction.json` |
| **Owner / treasury** (dueño del contrato) | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | Dueño del contrato y tesorería | `cast call <Hotel> "owner()(address)"`, verificado 2026-11-18 contra `100.85.239.67:8545` |
| **Admin de NightAuction** | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | Administrador del contrato de subastas | `packages/contracts/deployments/31337-auction.json` (`admin`) |

> La dirección `HotelNights` de dev la **inyecta** la variable `NEXT_PUBLIC_CONTRACT_ADDRESS`; si no está definida se usa `DEV_CONTRACT` (`apps/web/src/config/chain.ts:15-16`).

### Sección: Dirección del faucet — verificada (2026-11-15)

El archivo `packages/shared/deployments/31337.json` contiene el despliegue vigente:

```json
{
  "chainId": 31337,
  "address": "0xC28A41F67436047D26bEa3C167eEd56A9cA80866",
  "deploymentBlock": 112677,
  "faucet": "0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476"
}
```

- `address` (`0xC28A41F67436047D26bEa3C167eEd56A9cA80866`) es la dirección del **contrato de noches**.
- `faucet` (`0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476`) es la dirección del **grifo** (100 ETH).

**Estado: confirmado.** El 2026-11-15 el Anvil de `vm-blockchain` fue reiniciado (la cadena anterior, con el despliegue del 10-Nov en el bloque 32457, dejó de servirse) y se redesplegaron `HotelNights` + faucet + `NightAuction` con la misma topología de cuentas (admin/minter/pauser/royalty = acct1, quemador = acct2, recepción = acct3, tesorería/desplegador = acct0 con el admin revocado). Verificado con `cast`:

```bash
cast code 0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476 --rpc-url http://100.85.239.67:8545
```

Devuelve bytecode (no `0x`). Las discrepancias D-1 y D-2 de este manual quedan resueltas.

> **Re-verificación 2026-11-18** contra `http://100.85.239.67:8545` (Anvil global, chain-id 31337):
> `owner()` del contrato Hotel = `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF`; el faucet tiene código,
> saldo **100 ETH** y `amount()` = **30 ETH**; `NightAuction.hotel()` apunta al Hotel `0xC28A…0866`.
> El 2026-11-17, además, las 10 cuentas del mnemonic de la plataforma (`blockchain-anvil-mnemonic`,
> HD-path `m/44'/60'/0'/0/i`) se repusieron a 10.000 ETH con `anvil_setBalance`, **sin reset del
> nodo** (los contratos quedaron intactos). Registro: `RepoTecnico/BaseOperaciones/cuentas_anvil.md`
> (sección «Registro de reinicio de saldos»). No hay faucet HTTP: fuera de la web, el ETH de prueba
> se entrega con `cast send` (una clave del pool) o `anvil_setBalance`.

### Sección: Roles verificados on-chain (2026-11-18)

Mapeo completo de las **10 cuentas operativas** de la plataforma, verificado con `cast` contra el
Anvil global (`http://100.85.239.67:8545`, chainId 31337, contrato Hotel
`0xC28A41F67436047D26bEa3C167eEd56A9cA80866`):

| Cuenta | Dirección | Rol on-chain | Verificación |
|---|---|---|---|
| **acct0** | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | **TREASURER_ROLE** · desplegador/tesorería · **`owner()` del contrato** | `cast call "owner()(address)"` + `hasRole` |
| **acct1** | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | **DEFAULT_ADMIN_ROLE + MINTER_ROLE + PAUSER_ROLE** (y también TREASURER_ROLE, verificado) | `hasRole` por rol |
| **acct2** | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | **BURNER_ROLE** | `hasRole` |
| **acct3** | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | **RECEPTION_ROLE** | `hasRole` |
| **acct4–9** | `0xf100d77F…C828`, `0x2AeC…1f40`, `0xcE6E…C7EC`, `0x4d84…AE3a`, `0x63D6…bFe6`, `0x7fE1…EA51` | **Huéspedes simulados** (sin rol en el contrato) | `hasRole` = `false` |

Matiz verificado: además del mapeo principal, `acct1` **también** porta `TREASURER_ROLE`
(`hasRole(TREASURER_ROLE, acct1) = true`); el resto de combinaciones consultadas dio `false`.

**Saldos verificados (2026-11-18, tarde):** cada cuenta se repuso a **10 ETH** (la cifra «10.000 ETH»
citada arriba corresponde, verificada on-chain, a **10 ETH** por cuenta). Al re-verificar, acct1 y
acct5–9 conservan **10 ETH** exactos; acct0 ≈ 9,999 ETH, acct2 ≈ 9,999 ETH, acct3 ≈ 10 ETH y
acct4 = 9 ETH (gastos mínimos de gas). Las cuentas del **mnemonic clásico de Anvil** («test…junk»,
p. ej. `0xf39F…2266`) tienen **0 ETH** en esta cadena: la plataforma no las usa (ver la aclaración
de mnemonic siguiente).

### Sección: Mnemonic de la plataforma frente al mnemonic clásico de Anvil

- **Cuentas operativas de la plataforma.** Derivan del mnemonic desplegado en
  `/etc/secure/anvil.env` (vm-blockchain, HD-path `m/44'/60'/0'/0/i`). La copia operativa **fuera del
  repo** está en `~/.config/hotel-mcp/anvil-accounts.txt` (índices `acct0`…`acct9` con su dirección
  y clave). **El documento de credenciales con claves y contraseñas está EXCLUIDO del repo: nunca
  copiar esas claves en los manuales.**
- **Mnemonic clásico de Anvil («test…junk»).** Solo es válido en **desarrollo local** (un
  `anvil --chain-id 31337` recién arrancado reparte ETH a sus 10 cuentas clásicas, entre ellas
  `0xf39F…2266`): allí sigue siendo válido y útil. En el **Anvil global** (cadena vigente) esas
  cuentas clásicas están a **0 ETH** y **ninguna** de ellas porta rol del contrato: no las uses
  para operar la plataforma.
- Registro completo del mapeo y del reinicio de saldos:
  `RepoTecnico/BaseOperaciones/cuentas_anvil.md`.

### Sección: Dónde se configuran las direcciones

| Variable | Qué fija | Referencia |
|---|---|---|
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | Dirección de HotelNights | `apps/web/src/config/chain.ts:15-16` |
| `NEXT_PUBLIC_FAUCET_ADDRESS` | Dirección del faucet (solo dev/test; si falta, el botón se oculta) | `apps/web/src/config/chain.ts:31-32`; `.env.example:130` |
| `NEXT_PUBLIC_RPC_URL` | RPC (por defecto local) | `apps/web/src/config/chain.ts:13` |
| `NEXT_PUBLIC_CHAIN_ID` | `chainId` de la red (31337 en todo el proyecto; el valor por defecto es el de `CHAIN_ID`) | `apps/web/src/config/chain.ts:66` |
| `NEXT_PUBLIC_DEPLOYMENT_BLOCK` | Bloque de inicio de escaneo de logs (0 válido solo en Anvil) | `apps/web/src/config/chain.ts:42` |
| `HOTEL_OPERATIONS_CONTRACT_ADDRESS` | Contrato `HotelOperations` (roles de operadores, lado servidor) | `apps/web/src/lib/chain-admin.ts:28-31` |
| `RPC_URL` | RPC del servidor para verificar transacciones (la web usa `activeChain`, la misma cadena 31337) | `apps/web/src/lib/chain-admin.ts:22-26` |

---

## Tema: red Besu de Codecrypto (HISTÓRICO · retirada)

> **Nota (2026-11-18):** la red Besu de Codecrypto (`81234`, RPC `besu.alumnos.codecrypto.academy`)
> quedó **retirada del código y de la operación** en la release `v4-txblv-6` (commit `ca31733`):
> no hay ninguna constante `BESU_*` ni rama de red en el código, y el proyecto se despliega siempre
> contra el Anvil global (31337). Esta sección se conserva **solo como historia** para no perder las
> direcciones antiguas; **no registres esta red en la cartera**.

| Elemento | Dirección / valor | Fuente (histórica) |
|---|---|---|
| RPC Besu | `https://besu.alumnos.codecrypto.academy` | `RepoTecnico/entornos_globales.md:81` |
| `chainId` Besu | `81234` | historia (las constantes `BESU_*` ya no existen en `packages/shared/src/constants.ts`) |
| HotelNights (C2, entonces vigente) | `0xF8b1d4d0A2Dd9Dd53200A4C6783a69c15E3a25F4` | `RepoTecnico/entornos_globales.md:81` |
| HotelNights (C1, anterior/rollback) | `0x676F5F71DAE1C83Dc31775E4c61212bC9e799d9C` | `docs/RUNBOOK.md:89` |

---

## Tema: direcciones de ejemplo que NO debes usar

Los manuales de huésped usan direcciones **ilustrativas** para mostrar formatos. **No son reales** y no deben copiarse en la cartera ni en la configuración:

| Ejemplo | Dónde aparece |
|---|---|
| `0x1234…abcd` | `RepoTecnico/Manuales/06-huesped/02-preparar-tu-cartera.md:26`, `14-historico-de-ventas.md:26` |
| `0x12ab…9f3c` | `RepoTecnico/Manuales/06-huesped/*` (ejemplos) |
| `0x7d41…a2b8` | `RepoTecnico/Manuales/06-huesped/*` (ejemplos) |

---

## Tema: discrepancias encontradas

**Actualización 2026-11-18:** todas las discrepancias que planteó este manual quedaron **resueltas**
en la release `v4-txblv-6` (la cadena quedó unificada en el Anvil 31337) y por las verificaciones
on-chain de 2026-11-18. Se conserva el detalle original como historia.

### D-1 · Dirección del faucet ambigua — **RESUELTA**

- Estado original (histórico): el registro declaraba `faucet: 0xEA32…a030` sin poder verificarlo.
- Hoy: `packages/shared/deployments/31337.json` declara
  `faucet: 0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` y **está verificado on-chain** (código
  desplegado, saldo 100 ETH, `amount()` = 30 ETH, consulta 2026-11-18 con `cast`).

### D-2 · `chainId` del despliegue 31337 frente a 81234 — **RESUELTA**

- Estado original (histórico): el registro decía 31337 y el resto del código decía 81234.
- Hoy: **toda la aplicación usa 31337** (`packages/shared/src/constants.ts:13`,
  `apps/web/src/config/chain.ts:66`); el registro `31337.json` y el código coinciden. La red Besu
  `81234` está retirada del código (release `v4-txblv-6`).

### D-3 · HotelNights de Besu: dos direcciones documentadas — **HISTÓRICA (red retirada)**

- `docs/RUNBOOK.md:89` y `RepoTecnico/despliegue_gcp.md:3058` dan `0x676F5F71DAE1C83Dc31775E4c61212bC9e799d9C` (C1).
- `RepoTecnico/entornos_globales.md:81` indica un redeploy **C2** posterior con `0xF8b1d4d0A2Dd9Dd53200A4C6783a69c15E3a25F4` (bloque `5655376`).
- Ya no es relevante para la operación: la red Besu quedó **retirada** (`v4-txblv-6`). El contrato
  vigente del proyecto es el `0xC28A…0866` del Anvil global (`31337.json`).

### D-4 · Nombre del ejemplo de red en el manual de huésped — **RESUELTA**

- Estado original (histórico): el manual de huésped decía «Codecrypto Besu» y el registro «Codecrypto
  Besu (Anvil dev)».
- Hoy: los manuales usan el nombre vigente del código, «Anvil Hotel Marina del Sol»
  (`packages/shared/src/constants.ts:14`, `packages/shared/src/network.ts:30`).

### D-5 · Texto de comentario sobre el RPC de Anvil — **RESUELTA**

- Estado original (histórico): `constants.ts` decía `--chain-id 81234` y el ensayo F8 usaba 31337.
- Hoy: las constantes y el ensayo F8 coinciden en **31337**
  (`packages/shared/src/constants.ts:13`, `scripts/dev/f8-rehearsal.sh:39`).

---

## Resumen para registrar en la cartera

| Qué | Valor |
|---|---|
| Red | `Anvil Hotel Marina del Sol` |
| RPC | `http://127.0.0.1:8545` (desarrollo) · `https://hotel-anvil-proxy-173076294289.europe-west1.run.app` (despliegue) |
| chainId | `31337` (`0x7a69`) |
| Moneda | `ETH` (18 decimales) |
| HotelNights (despliegue vigente) | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` (bloque 112677) |
| Faucet (despliegue vigente) | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` (100 ETH; verificado 2026-11-18) |
| NightAuction (despliegue vigente) | `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e` (bloque 112785) |
| Owner / treasury (verificado) | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` |
| HotelNights (Anvil local recién arrancado) | `0x5FbDB2315678afecb367f032d93F642f64180aa3` (solo dev, sin `NEXT_PUBLIC_CONTRACT_ADDRESS`) |
