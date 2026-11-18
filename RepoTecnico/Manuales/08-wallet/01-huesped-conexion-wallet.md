# Huésped: conectar la cartera, la red y el dinero de prueba

> Manual técnico para el **huésped**. Explica cómo se conecta la cartera digital al sitio, cómo se comprueba la red y cómo se obtiene el ETH de prueba (Anvil, `chainId 31337`: Anvil local en desarrollo y Anvil global de `vm-blockchain` en el despliegue).

## Alcance y red de este manual

La cadena del proyecto es **una sola**: el Anvil, **`chainId 31337`**. En desarrollo el RPC es el
Anvil local (`http://127.0.0.1:8545`); en el despliegue txbarlovento el RPC es el Anvil global de
`vm-blockchain`, servido al navegador por el proxy público
`https://hotel-anvil-proxy-173076294289.europe-west1.run.app`. La red se distingue por la URL del
RPC, no por el `chainId` (`apps/web/src/config/chain.ts:83`–`:85`).

| Campo | Valor |
|---|---|
| Red a registrar en la cartera | Red personalizada «Anvil Hotel Marina del Sol» |
| `chainId` | `31337` (`packages/shared/src/constants.ts:13`) |
| RPC (desarrollo) | `http://127.0.0.1:8545` (`packages/shared/src/constants.ts:18`) |
| RPC (despliegue txbarlovento) | `https://hotel-anvil-proxy-173076294289.europe-west1.run.app` (proxy del Anvil global en `100.85.239.67:8545`) |
| Símbolo | `ETH` (18 decimales) |
| Contrato HotelNights (despliegue vigente) | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` (`packages/shared/deployments/31337.json:2`) |
| Faucet vigente | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` (`packages/shared/deployments/31337.json:7`) |
| Contrato HotelNights (Anvil local recién arrancado) | `0x5FbDB2315678afecb367f032d93F642f64180aa3` (`apps/web/src/config/chain.ts:11`, solo si no hay `NEXT_PUBLIC_CONTRACT_ADDRESS`) |

> **Nota histórica:** la red Besu de Codecrypto (`81234`, RPC `besu.alumnos.codecrypto.academy`)
> quedó **retirada** del código y de la operación en la release `v4-txblv-6` (commit `ca31733`).
> Solo se menciona como historia: no registres esa red en la cartera.

Las direcciones de ejemplo que aparecen en el resto de manuales de huésped (`0x1234…abcd`, `0x12ab…9f3c`, `0x7d41…a2b8`) son **ilustrativas**; no son direcciones reales de este entorno.

---

## Tema: conexión de la cartera

### Sección: Requisitos previos

#### Cartera compatible

- Cualquier cartera EVM del navegador que anuncie el proveedor **EIP-1193/EIP-6963** (MetaMask es la de referencia).
- Si el navegador no tiene ninguna cartera, la interfaz muestra «No detectamos una wallet web3.» con el enlace «Instala MetaMask» (`apps/web/src/components/wallet/WalletBar.tsx:28`; `apps/web/messages/es.json:244-245`).
- La detección cuenta también una cartera que solo se anuncia por EIP-6963 sin ocupar `window.ethereum` (`apps/web/src/components/wallet/useOnboarding.ts:69-72`).

#### Servicio local en marcha

- Anvil debe estar escuchando con la cadena **31337** (`anvil --chain-id 31337`): en desarrollo en
  `http://127.0.0.1:8545`, o alcanzable el Anvil global de `vm-blockchain` por el proxy. Sin RPC
  activo la cartera no podrá leer saldo ni enviar transacciones.
- La cadena se distingue por la URL del RPC: si contiene `127.0.0.1` o `localhost` se usa la configuración de Anvil (`apps/web/src/config/chain.ts:83-85`, `:87-92`).

### Sección: Registrar la red personalizada en la cartera

Si la cartera no conoce la red, el propio sitio la añade (ver «Cambio de red» más abajo). Para registrarla **a mano** (recomendado la primera vez), usa estos datos:

#### Datos exactos a introducir

| Campo de la cartera | Valor a introducir |
|---|---|
| Nombre de la red | `Anvil Hotel Marina del Sol` |
| URL de RPC | `http://127.0.0.1:8545` (desarrollo) · `https://hotel-anvil-proxy-173076294289.europe-west1.run.app` (despliegue) |
| ID de cadena (Chain ID) | `31337` |
| Símbolo de moneda | `ETH` |
| URL del explorador | *(vacío: la red no tiene explorador)* |

Referencias de código: nombre y cadena en `packages/shared/src/network.ts:28-35` (`anvilChain`),
constantes en `packages/shared/src/constants.ts:13-18` (`CHAIN_ID`, `NETWORK_NAME`,
`ANVIL_RPC_URL`). El `chainId` que envía el sitio a la cartera va en hexadecimal: `31337` decimal =
`0x7a69`, calculado con `numberToHex` en `apps/web/src/lib/wallet-chain.ts:29`.

### Sección: Conectar la cartera

#### Recorrido del huésped

1. Abre cualquier página pública. El botón del menú de cuenta y billetera está en la cabecera, a la derecha (`apps/web/src/components/layout/SiteHeader.tsx:168`).
2. Fíjate en el punto junto al botón: se enciende cuando hay cartera conectada (`apps/web/src/components/wallet/WalletMenu.tsx:208-210`).
3. Pulsa el botón. Se despliega el panel titulado «Billetera» (`apps/web/src/components/wallet/WalletMenu.tsx:248`; `apps/web/messages/es.json:1112`).
4. Elige **Conectar wallet**. Las entradas del menú cambian según el estado (`apps/web/src/lib/wallet-menu-items.ts:52`).
5. Si hay varias carteras, elige una en la lista «Elige tu billetera» (`apps/web/src/components/wallet/WalletChooser.tsx:28`; `apps/web/messages/es.json:243`).
6. Acepta el permiso en la cartera. La barra muestra «Conectado: 0x…» y el menú pasa a ofrecer **Desconectar wallet** (`apps/web/src/components/wallet/WalletBar.tsx:76`; `apps/web/messages/es.json:251`).

#### Por qué se prefiere un conector concreto

Al conectar se reutiliza el conector ya configurado y se prefiere MetaMask; si no está disponible, se usa el inyectado de respaldo (`apps/web/src/components/wallet/useOnboarding.ts:86`; `apps/web/src/lib/wallet-connectors.ts`).

#### Aviso para el operador: hallazgo abierto H-1 (2026-11-18)

> **Si la cartera de un huésped no aparece en el selector «Elige tu billetera», es un hallazgo
> ABIERTO de la batería de cartera, no un problema de su instalación.** El selector nunca ofrece la
> opción de cartera inyectada: el conector Coinbase declarado por la web se auto-anuncia por
> EIP-6963 y `visibleWalletConnectors`
> (`apps/web/src/lib/wallet-connectors.ts:132-141`) oculta el respaldo inyectado «por
> descubrimiento», con o sin `window.ethereum`. En la práctica: una **MetaMask normal sí conecta**
> (se anuncia por sí misma en la lista); lo que falla es conectar una **cartera inyectada sin
> anuncio** (webviews móviles, carteras antiguas). Mientras la corrección sigue **pendiente de
> confirmar**, la vía de escape operativa es: conectar con **MetaMask normal** en el navegador, o
> por **WalletConnect** si está habilitado (`NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`). Detalle
> técnico: CU-17 §7 y CU-40 §7 (`RepoTecnico/Manuales/05-casos-de-uso/`) e
> `05_informe_anomalias.md` (raíz del repo); afecta a REQ-WALLET-03/04.

---

## Tema: la red correcta

### Sección: Comprobación de red

#### Cómo decide el sitio si estás bien conectado

- La red de la cartera se compara con la red activa de la aplicación (`apps/web/src/components/wallet/useOnboarding.ts:67`: `isWrongNetwork = connected && chainId !== activeChain.id`).
- La red activa se resuelve en `apps/web/src/config/chain.ts:88-105` (`resolveChain`): con RPC local usa `anvilChain` con el RPC configurado.

#### Mensaje de red equivocada

Si no coincide aparece **«Estás en la red equivocada.»** con el botón **Cambiar de red** (`apps/web/src/components/wallet/WalletBar.tsx:52`; `apps/web/messages/es.json:248-249`).

### Sección: Cambio y alta automática de red

#### Sub-sección: flujo `ensureWalletChain`

1. El sitio pide a la cartera `eth_chainId`. Si ya es `31337`, no hace nada (`apps/web/src/lib/wallet-chain.ts:55-60`).
2. Si la cartera no conoce la red, `wallet_switchEthereumChain` devuelve el código **4902**. El sitio entonces **añade** la red con `wallet_addEthereumChain` y reintenta el cambio (`apps/web/src/lib/wallet-chain.ts:6-9`, `:55`).
3. Los parámetros enviados son los de `chainParamsFor` (`apps/web/src/lib/wallet-chain.ts:26-35`): `chainId` en hex, nombre, moneda, RPC.

Verás **un solo diálogo** de la cartera para añadir la red nueva. Acéptalo.

#### Sub-sección: mensajes de error al cambiar de red

Se clasifican en `apps/web/src/components/wallet/switchChainError.ts:19`:

- **Red no añadida**: «Tu wallet aún no tiene esta red. Aprueba añadirla cuando MetaMask te lo pida y vuelve a intentarlo.» (`apps/web/messages/es.json:253`).
- **Cancelado por el usuario**: «Has cancelado el cambio de red. Para reservar, cambia a la red de la aplicación.» (`apps/web/messages/es.json:254`).
- **Otro fallo**: «No se pudo cambiar de red. Cámbiala manualmente en tu wallet a la red de la aplicación e inténtalo de nuevo.» (`apps/web/messages/es.json:255`).

---

## Tema: dinero de prueba (ETH de dev)

### Sección: Botón «Conseguir ETH de prueba»

#### Cuándo aparece

El botón solo se pinta si se cumplen **a la vez** (`apps/web/src/components/wallet/FaucetButton.tsx:31-32`):

- El faucet está configurado (`NEXT_PUBLIC_FAUCET_ADDRESS` presente; solo dev/test: `apps/web/src/config/chain.ts:31-32`, `.env.example:130`).
- La cartera está conectada.
- La cartera está en la **red correcta** (no en `isWrongNetwork`).

El faucet vigente del despliegue es el contrato **`0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476`**
(`packages/shared/deployments/31337.json:7`; saldo de 100 ETH y 30 ETH por dispensación, verificado
el 2026-11-18 con `cast`). Si el botón no aparece (variable sin configurar), el operador puede
recargar tu dirección con `cast send` desde una clave del pool o con `anvil_setBalance`; no existe
ningún faucet HTTP.

#### Qué recibes y con qué frecuencia

- **Cantidad**: 30 ETH de dev (`FAUCET_AMOUNT_WEI = 3n * MAX_PRICE_NIGHT_WEI`, `packages/shared/src/constants.ts:67`; `MAX_PRICE_NIGHT_WEI` = 10 ETH en `:66`).
- **Cooldown**: una dispensación cada **24 h** (`FAUCET_COOLDOWN_SECONDS = 86_400`, `packages/shared/src/constants.ts:61`).
- Si pides antes de tiempo, el contrato revierte con un error de cooldown que la interfaz decodifica para mostrar la hora de disponibilidad (`packages/shared/src/domain/faucet.ts:70`; `apps/web/src/components/wallet/useFaucet.ts:134`).

### Sección: Estados del grifo

| Estado | Mensaje al huésped | Referencia |
|---|---|---|
| Listo | «Conseguir ETH de prueba» | `apps/web/messages/es.json:259` |
| Éxito | «¡Listo! Recibiste ETH de prueba en tu wallet.» | `apps/web/messages/es.json:261` |
| Cooldown | «Ya solicitaste ETH hace poco. Vuelve a intentarlo a partir de las {time}.» | `apps/web/messages/es.json:262` |
| Sin fondos | «El faucet se ha quedado sin fondos. Avisa al operador para que lo recargue.» | `apps/web/messages/es.json:263` |
| Error genérico | «No se pudo enviar ETH de prueba. Inténtalo de nuevo en unos segundos.» | `apps/web/messages/es.json:265` |

Los mensajes se anuncian por `aria-live` (`apps/web/src/components/wallet/FaucetButton.tsx:23`).

### Sección: Tras conectar, comprar

Con la red correcta y la cartera conectada, los botones de compra de noches dejan de estar bloqueados (`apps/web/src/components/buy/BuyButton.tsx:132`). Para el flujo de compra consulta los manuales `04-comprar-una-noche.md` y `16-dinero-de-prueba.md`.

---

## Piezas de código implicadas

| Pieza | Referencia |
|---|---|
| Menú de cuenta y billetera | `apps/web/src/components/wallet/WalletMenu.tsx:84`, `:208`, `:248` |
| Entradas del menú según estado | `apps/web/src/lib/wallet-menu-items.ts:52` |
| Selector de billeteras (EIP-6963) | `apps/web/src/components/wallet/WalletChooser.tsx:16`, `:28` |
| Estado de onboarding | `apps/web/src/components/wallet/useOnboarding.ts:31`, `:67`, `:69`, `:86` |
| Barra de cartera | `apps/web/src/components/wallet/WalletBar.tsx:28`, `:52`, `:76` |
| Cambio y alta de red | `apps/web/src/lib/wallet-chain.ts:26`, `:55`; `apps/web/src/components/wallet/switchChainError.ts:19` |
| Configuración de cadena | `apps/web/src/config/chain.ts:13`, `:16`, `:31`, `:87`, `:106` |
| Constantes de red | `packages/shared/src/constants.ts:13`, `:18`, `:61`, `:67` |
| Red `anvilChain` | `packages/shared/src/network.ts:28` |
| Grifo de pruebas | `apps/web/src/components/wallet/FaucetButton.tsx:25`, `:32`; `apps/web/src/components/wallet/useFaucet.ts:56`, `:134` |
| Lógica pura de faucet | `packages/shared/src/domain/faucet.ts:29`, `:41`, `:70` |

## Comprobaciones rápidas

1. `eth_chainId` de la cartera devuelve `0x7a69` (`31337` en hex). Si no, hay que cambiar de red.
2. La barra de cartera muestra la dirección y no «Estás en la red equivocada.».
3. Con el RPC `http://127.0.0.1:8545` respondiendo, la cartera muestra saldo ETH tras el grifo.
