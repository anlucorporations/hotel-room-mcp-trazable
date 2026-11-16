# Direcciones y redes: tabla de referencia para la wallet

> Manual técnico de referencia. Reúne las **direcciones correctas** y los **datos de red** que hay que usar al registrar la cartera y al configurar la aplicación. Válido para huéspedes (`01-huesped-conexion-wallet.md`) y operadores (`02-operadores-alta-wallet.md`).

## Tema: red a usar en este manual (dev / Anvil local)

### Sección: Parámetros de la red personalizada

Esta es la **red elegida para este manual**. Regístrala en la cartera con estos valores exactos:

| Campo de la cartera | Valor exacto |
|---|---|
| Nombre de la red | `Codecrypto Besu (Anvil dev)` |
| URL de RPC | `http://127.0.0.1:8545` |
| ID de cadena (Chain ID) | `81234` |
| ID hexadecimal (`eth_chainId`) | `0x13d52` |
| Símbolo de moneda | `ETH` |
| Decimales | `18` |
| URL del explorador | *(vacío)* |

Referencias de código:

- `chainId` 81234: `packages/shared/src/constants.ts:12` (`CHAIN_ID`).
- Nombre de red: `packages/shared/src/constants.ts:13`.
- RPC local: `packages/shared/src/constants.ts:23` (`ANVIL_RPC_URL = "http://127.0.0.1:8545"`) y `apps/web/src/config/chain.ts:13`.
- Definición `anvilChain` con nombre «… (Anvil dev)»: `packages/shared/src/network.ts:36-43`.
- Conversión a hex para la cartera: `apps/web/src/lib/wallet-chain.ts:29` (`numberToHex`).

Para arrancar el nodo local con esta cadena (referencia, no se modifica nada aquí):

```bash
anvil --chain-id 31337 --port 8545
```

> El repositorio tiene también un script de ensayo que arranca Anvil con `--chain-id 31337` (`scripts/dev/f8-rehearsal.sh:39`). Ese **no** es el `chainId` de este manual: ver la sección de discrepancias.

---

## Tema: tabla de direcciones correctas

### Sección: Contratos y cuentas de dev

| Elemento | Dirección | Uso | Fuente |
|---|---|---|---|
| **HotelNights** (contrato desplegado) | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` | Contrato de noches al que apunta la aplicación (bloque 112677) | `packages/shared/deployments/31337.json` |
| **Faucet de pruebas** | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` | Grifo de ETH de pruebas (100 ETH, **verificado** con `cast code`) | `packages/shared/deployments/31337.json` (`faucet`) |
| **NightAuction** (subastas, C2) | `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e` | Subastas premium; `AUCTION_ROLE` concedido en HotelNights | `packages/contracts/deployments/31337-auction.json` |
| **Owner / treasury** (cuenta 0 de Anvil) | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | Dueño del contrato y tesorería | Cuenta 0 estándar de Anvil |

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

### Sección: Dónde se configuran las direcciones

| Variable | Qué fija | Referencia |
|---|---|---|
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | Dirección de HotelNights | `apps/web/src/config/chain.ts:15-16` |
| `NEXT_PUBLIC_FAUCET_ADDRESS` | Dirección del faucet (solo dev/test; si falta, el botón se oculta) | `apps/web/src/config/chain.ts:31-32`; `.env.example:130` |
| `NEXT_PUBLIC_RPC_URL` | RPC (por defecto local) | `apps/web/src/config/chain.ts:13` |
| `NEXT_PUBLIC_CHAIN_ID` | `chainId` de la red (por defecto 81234; en producción se inyecta 31337) | `apps/web/src/config/chain.ts:66` |
| `NEXT_PUBLIC_DEPLOYMENT_BLOCK` | Bloque de inicio de escaneo de logs (0 válido solo en Anvil) | `apps/web/src/config/chain.ts:42` |
| `HOTEL_OPERATIONS_CONTRACT_ADDRESS` | Contrato `HotelOperations` (roles de operadores, lado servidor) | `apps/web/src/lib/chain-admin.ts:28-31` |
| `RPC_URL` / `BESU_RPC_URL` | RPC del servidor para verificar transacciones | `apps/web/src/lib/chain-admin.ts:23` |

---

## Tema: red de producción / testnet (NO es la de este manual)

> **Nota:** las siguientes direcciones pertenecen a la **red Besu de Codecrypto** (testnet/producción). **Este manual NO las usa.** Solo se listan para no confundirlas con las de dev.

| Elemento | Dirección / valor | Fuente |
|---|---|---|
| RPC Besu | `https://besu.alumnos.codecrypto.academy` | `packages/shared/src/constants.ts:18` |
| `chainId` Besu | `81234` (mismo que dev; se distingue por la URL) | `packages/shared/src/constants.ts:12` |
| HotelNights (C2 vigente, `0xF8b1…`) | `0xF8b1d4d0A2Dd9Dd53200A4C6783a69c15E3a25F4` | `RepoTecnico/entornos_globales.md:81` |
| HotelNights (C1, anterior/rollback) | `0x676F5F71DAE1C83Dc31775E4c61212bC9e799d9C` | `docs/RUNBOOK.md:89` |

Esta es la **red de la que hablan** los manuales de despliegue (`04-Despliegue/`). Para operar en dev con este manual, **no** se usa.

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

Estas incidencias se documentan para que se resuelvan; **no se han corregido** en el código ni en los manuales existentes.

### D-1 · Dirección del faucet ambigua (pendiente de confirmar)

- `packages/shared/deployments/31337.json` declara `faucet: 0xEA3243BABecD91ab0D0Dc4D8fc7A97828DF7a030`.
- El mismo fichero declara `address: 0xffA2Be06e28A43C9c7fA0329093e1302680bEedD` para el contrato de noches.
- La dirección que pide esta tarea para el faucet es `0xEA32…a030`, pero **no hay forma de verificarla** en el repositorio sin ejecutar `cast code` contra el nodo. **No se ha inventado** cuál es la correcta.

### D-2 · `chainId` del despliegue 31337 frente a 81234

- `packages/shared/deployments/31337.json:2` registra `chainId: 31337`.
- Toda la aplicación usa `chainId 81234` (`packages/shared/src/constants.ts:12`).
- Los comentarios de `apps/web/src/lib/wallet-chain.ts:6` mencionan «la cadena del proyecto (**chainId 31337**)», lo que contradice el resto del código.
- Consecuencia: si la cartera se registra con `31337` la aplicación la marcará como red equivocada.

### D-3 · HotelNights de Besu: dos direcciones documentadas

- `docs/RUNBOOK.md:89` y `RepoTecnico/despliegue_gcp.md:3058` dan `0x676F5F71DAE1C83Dc31775E4c61212bC9e799d9C` (C1).
- `RepoTecnico/entornos_globales.md:81` indica un redeploy **C2** posterior con `0xF8b1d4d0A2Dd9Dd53200A4C6783a69c15E3a25F4` (bloque `5655376`), mientras que `0x676F…` queda como «anterior (C1, rollback)».
- Este manual no usa ninguna de las dos (es la red de producción), pero conviene confirmar cuál está vigente en Besu.

### D-4 · Nombre del ejemplo de red en el manual de huésped

- `RepoTecnico/Manuales/06-huesped/02-preparar-tu-cartera.md:15` dice que la red por defecto es «Codecrypto Besu», mientras que en dev el nombre que se registra es «Codecrypto Besu (Anvil dev)» (`packages/shared/src/network.ts:38`). Es cosmético, pero puede confundir al registrar la red.

### D-5 · Texto de comentario sobre el RPC de Anvil

- `packages/shared/src/constants.ts:22` indica que Anvil se arranca con `--chain-id 81234`, pero `scripts/dev/f8-rehearsal.sh:39` arranca Anvil con `--chain-id 31337`. Son dos usos distintos en el repo; el ensayo F8 no coincide con la red de dev de este manual.

---

## Resumen para registrar en la cartera

| Qué | Valor |
|---|---|
| Red | `Codecrypto Besu (Anvil dev)` |
| RPC | `http://127.0.0.1:8545` |
| chainId | `81234` (`0x13d52`) |
| Moneda | `ETH` |
| HotelNights (dev) | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| Faucet (dev, pendiente de confirmar) | `0xEA3243BABecD91ab0D0Dc4D8fc7A97828DF7a030` |
| Owner / treasury (dev) | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` |
