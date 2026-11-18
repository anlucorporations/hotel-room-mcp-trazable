# 00 · PLAN MAESTRO — Batería de pruebas Web3 (QA de interacción con cartera)

> Proyecto: **hotel-room-mcp-trazable** — plataforma de NOCHES TOKENIZADAS (ERC-721 `HotelNights`) + subasta inglesa (`NightAuction`) sobre **Anvil chainId 31337**.
> Documento de: **FASE 4** (planificación de la batería). FASE 0 → `01_analisis_proyecto.md`; FASE 1 → `02_requisitos_ears.md`; FASE 2/3 → `03_features/*.feature` y `04_script_automatizacion/`.
> Fecha: 2026-11-18. **Este documento NO ejecuta nada.** Toda ejecución (FASE 5) requiere la aprobación explícita del responsable en el bloque de la §6.
> Convención: todo lo citado con `ruta:línea` fue verificado leyendo el código el 2026-11-18; lo no confirmable va marcado **[SUPUESTO]**.

---

## 1. Resumen del análisis de FASE 0 y alcance

### 1.1 Qué es el sistema bajo prueba

dApp **Next.js (App Router) en `apps/web`**: noches de hotel tokenizadas (NFT ERC-721 «HMSN») con venta primaria, reventa con royalty ERC-2981 (10 % suite / 5 % simple-doble), subasta inglesa, resguardo de check-in firmado (EIP-712) con QR, check-out off-chain, quema de caducadas por relayer, faucet on-chain y back-office de operadores con TOTP. Contratos vigentes (verificados en `packages/shared/deployments/31337.json` y `packages/contracts/deployments/31337-auction.json`):

| Contrato | Dirección | Bloque | Rol en la batería |
|---|---|---|---|
| HotelNights | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` | 112677 | destino canónico de todas las tx de negocio (D-07) |
| NightAuction | `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e` | 112785 | pujas, retiro de pujador superado, settle |
| Faucet on-chain | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` | — | 30 ETH / cooldown 86 400 s / alerta < 150 ETH; **no hay faucet HTTP** |

Actores: huésped/comprador (cartera EVM), operadores del hotel (recepción, housekeeping, mantenimiento, admin — sesión usuario+contraseña+**TOTP**, no SIWE), owner (`Ownable2Step` informativo), sistema (worker/relayers/monitor con hot-wallets server-side).

### 1.2 Integración de cartera verificada

- `apps/web/src/lib/wallet-connectors.ts:75` — conector `injected({ shimDisconnect: true })` con descubrimiento **EIP-6963 multi-proveedor**; `:76` conector oficial **Coinbase Wallet**; `:14-17,29-33,65-83` conector **WalletConnect v2** solo si `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` no está vacío (sin valor ⇒ sin conector ni UI).
- `wallet-connectors.ts:97,119-127` — MetaMask preferida por rdns `io.metamask`; `:136-141` deduplicación del `injected` declarado cuando hay carteras descubiertas.
- `apps/web/src/lib/wallet-chain.ts:55-78` — cambio de red: `eth_chainId` → `wallet_switchEthereumChain` → (4902) → `wallet_addEthereumChain` → reintento; desenlaces `already|switched|added|rejected|failed`.
- Firma **EIP-712**: resguardo `TicketAuthorization` (`components/my-nights/useTicket.ts:26-98`, TTL 120 s, nonce de servidor) y operaciones «HotelOperations» (`packages/shared/src/operations/typed-data.ts`); firma **EIP-191** de la huella de publicación (`components/admin/rooms/RoomsAdmin.tsx:131,500`).
- Transacciones con **calldata pre-verificado** y destino fijado al contrato canónico (`components/buy/useBuyNight.ts:52-58`); eventos `accountsChanged`/`chainChanged` gestionados por wagmi con invalidación de consultas (`components/wallet/useOnboarding.ts:47-56`).
- **No hay deep-links propios por wallet** (`metamask://`, `trust://`, `cbwallet://`, `phantom://` no existen en `apps/web/src`); la vía móvil es WalletConnect v2.

### 1.3 Alcance de la batería (FASE 4)

Plataformas objetivo: **extension-chrome** (MetaMask/Rabby vía Playwright `--load-extension`), **desktop** (cartera headless EIP-1193 del proyecto e inyección simulada; carteras de escritorio del catálogo cuando existan), **android** (Appium + AVD: Chrome móvil sin extensiones → WalletConnect).

Wallets del catálogo del mercado en el alcance: **metamask, rabby, trust, phantom** — más la **dApp del proyecto como objetivo primario en TODAS las plataformas** (`@wallet:proyecto-dapp`, cartera headless EIP-1193 de `apps/web/scripts/e2e-wallet-buy.mjs` / `helpers/eip1193.mjs` del runner, firma real con viem contra el RPC). El proyecto **NO tiene app/extensión propia**: la «cartera del proyecto» es la web dApp.

Flujos cubiertos (verificados en `apps/web/src` y `packages/contracts`): catálogo y ficha de noche, compra primaria, listado/compra en reventa con royalty 10 %, mis noches, subastas (puja, retiro, settle), check-in con resguardo EIP-712 + QR en `/checkin`, check-out, quema de caducadas (`burnBatch` server-side), mint admin con TOTP, login TOTP, saldo/gas/faucet, conexión/desconexión/cambio de red/cambio de cuenta.

**Fuera de alcance**: pago fiat (`/api/fiat/session`) [SUPUESTO: confirmar], pases móviles Apple/Google Wallet (dependen de certificados no confirmados), mainnet (prohibida por regla dura).

---

## 2. MATRIZ plataformas × wallets × navegadores del catálogo del mercado

Objetivo primario SIEMPRE: la **dApp del proyecto** (`@wallet:proyecto-dapp`) se prueba en cada plataforma desde su navegador: Chrome de escritorio (extension), Chromium de escritorio (desktop), Chrome móvil (android). Esas celdas son `@modo:real` (firma real con viem contra el RPC de Anvil 31337).

Reglas de `@modo:real|simulada` por celda (N/A = la combinación no existe en el catálogo del mercado y no se prueba; no es un fallo):

| Wallet \ Plataforma | extension-chrome (Playwright + Chrome) | desktop (inyección EIP-1193 / cartera de escritorio) | android (Appium + AVD, Chrome móvil) |
|---|---|---|---|
| **MetaMask** | ✅ SÍ — `@modo:real` con **build oficial descomprimido** cargado con `--load-extension` (`E2E_METAMASK_PATH`, fuentes: releases de GitHub de MetaMask). Sin build ⇒ **BLOCKED** (dependencia faltante, nunca FAIL). Solo con instalación desde tienda (no empaquetable) ⇒ `@modo:simulada` con limitación registrada. | ⛔ **N/A** — MetaMask no distribuye cartera de escritorio; en desktop la interoperabilidad se ejercita con la inyección EIP-1193 del proyecto (objetivo primario) o cartera de escritorio genérica (`@wallet:escritorio-o-headless`). | ✅ SÍ — `@modo:simulada` (Appium/AVD): Chrome móvil no soporta extensiones ⇒ vía **WalletConnect**; los deep-links `metamask://` no existen en el código [SUPUESTO confirmado en FASE 0 §7]. La app móvil real no es automatizable desde tienda ⇒ simulada + limitación. |
| **Rabby** | ✅ SÍ — `@modo:real` con **build chrome descomprimido** de RabbyHub (`E2E_RABBY_PATH`). Sin build ⇒ BLOCKED; solo-tienda ⇒ `@modo:simulada` (rdns `io.rabby` [SUPUESTO]). | ✅ SÍ — Rabby Desktop existe en el catálogo [SUPUESTO: disponibilidad del build]; `@modo:real` si el build es accesible, si no `@modo:simulada` con inyección EIP-1193. | ⛔ **N/A** — Rabby no entra en la matriz Android definida para esta batería (su app móvil existe en el mercado [SUPUESTO] pero queda fuera del alcance acordado; el camino genérico WC queda cubierto por trust/phantom-móvil y metamask-móvil). |
| **Trust** | ✅ SÍ — extensión Chromium existente, pero automatización desde tienda oficial no garantizada ⇒ `@modo:simulada` por EIP-6963 genérico (rdns `com.trustwallet.app` [SUPUESTO]) con limitación registrada. | ⛔ **N/A** — Trust no tiene cartera de escritorio del catálogo. | ✅ SÍ — `@modo:simulada` (WalletConnect); Appium/AVD ausente ⇒ **BLOCKED declarado** hasta proveer Appium. |
| **Phantom** | ✅ SÍ — extensión Chromium; soporte EVM vía EIP-6963 genérico ⇒ `@modo:simulada` (rdns `app.phantom` [SUPUESTO]) con limitación registrada. | ⚠️ SÍ con reserva — Phantom Desktop existe pero su soporte **EVM es parcial** [SUPUESTO: versión/habilitación no confirmada] ⇒ `@modo:simulada` con limitación EVM explícita; si el entorno no permite el flujo ⇒ BLOCKED. | ✅ SÍ — `@modo:simulada` (WalletConnect); EVM parcial también en móvil; Appium ausente ⇒ **BLOCKED declarado**. |
| **proyecto-dapp** (objetivo primario) | ✅ `@modo:real` en todas las celdas — cartera headless EIP-1193 con cuentas del mnemonic determinista de Anvil (`04_script_automatizacion/helpers/eip1193.mjs`). | ✅ `@modo:real` (headless real por construcción). | ✅ objetivo primario, ejecución **BLOCKED** hasta disponer de Appium+AVD (Chrome móvil no soporta extensiones). |
| **walletconnect / \*-movil** (vía genérica WC) | ✅ `@modo:simulada` (el par WC móvil no es automatizable sin dispositivo; limitación registrada). Requiere `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` inyectado en el build; sin él ⇒ **BLOCKED**. | ✅ `@modo:simulada` idem. | ✅ camino natural en Android; ejecución BLOCKED sin Appium; sin projectId ⇒ BLOCKED. |

Reglas duras transversales: **NUNCA mainnet** ni fondos reales; dependencia faltante ⇒ **BLOCKED** (no FAIL); wallet del mercado no automatizable desde tienda ⇒ `@modo:simulada` + registro de limitación; un escenario marcado solo `@modo:real` cuya wallet no admite modo real ⇒ **BLOCKED** por dependencia (así lo resuelve `04_script_automatizacion/runner.mjs:121-170`).

---

## 3. Contadores reales (leídos de los ficheros el 2026-11-18)

### 3.1 Requisitos (FASE 1, `02_requisitos_ears.md`)

| Contador | Valor | Verificación |
|---|---|---|
| **REQ-WALLET totales** | **44** | `grep -o "REQ-WALLET-[0-9][0-9]" 02_requisitos_ears.md \| sort -u \| wc -l` → 44: 01–40 (FASE 1, bloques A–I) + apéndice parte B (FASE 2): **41** rechazo de firma de tx, **42** settle de subasta, **43** check-out off-chain, **44** firma EIP-191 de publicación |
| Cláusulas EARS (01–40) | 126 (UBI 16 · EVT 33 · EST 15 · NOD 49 · OPT 13) | script de `02_requisitos_ears.md` §5 |

### 3.2 Escenarios (FASE 2/3, `03_features/`)

| Contador | Valor |
|---|---|
| **Ficheros .feature** | **12** (11 de FASE 2 + `12-faucet-y-respaldo` añadido por el Lead el 2026-11-18 para cerrar el hueco de §3.4) |
| **Escenarios declarados** | **72** = 42 «Esquema del Escenario» + 30 «Escenario» |
| Bloques «Ejemplos» | 72 |
| Filas de datos de Ejemplos | 158 |
| **Instancias tras expandir** | **182** (30 simples + 152 filas) |
| Prioridades (a nivel de caso expandido) | alta 101 · media 70 · baja 15 |
| Modos (a nivel de caso; un caso puede admitir ambos) | real 172 · simulada 121 |

Por fichero (declarados / instancias): `01-conexion` 11/28 · `02-red` 6/21 · `03-walletconnect` 4/12 · `04-firmas` 3/15 · `05-compra-primaria` 7/17 · `06-reventa` 7/20 · `07-subastas` 6/12 · `08-checkin-checkout` 5/11 · `09-burn` 6/9 · `10-admin-mint` 6/13 · `11-saldo-y-gas` 6/14 · `12-faucet-y-respaldo` 5/10. *(Recuento del parser propio `helpers/gherkin.mjs`; es la fuente de verdad del runner.)*

### 3.3 Escenarios por plataforma × wallet (tags de `03_features/`, escenario declarado × combinación)

Combinaciones declaradas por plataforma: **extension-chrome 134 · desktop 157 · android 35** (total 326 pares escenario×wallet; los tags `@plataforma:todas` se expanden a las tres). Recalculado el 2026-11-18 tras añadir el módulo 12. En planificación del runner (combinación de entorno plataforma×cartera×modo): **1009 ejecuciones → 518 ejecutables (PASS|FAIL), 476 BLOCKED por dependencias documentadas y 15 N/A por diseño server-side** (`runner.mjs --dry-run` del 2026-11-18).

Por wallet (pares declarados): `proyecto-dapp` 94 · `metamask` 76 · `rabby` 54 · `trust` 19 · `phantom` 19 · `walletconnect` 10 · `ninguna` 6 · `relayer-server-side` 5 · `injected-headless` 4 · `*-movil` (rabby/trust/phantom-móvil 3+1 cada una, `metamask-movil` 1) · `relayer-admin` 2 · `recepcion-hot-server-side` 2 · `escritorio-o-headless` 1 · `burner-hot-server-side` 1.

Celdas destacadas de la matriz declarada (plataforma, wallet → pares):

| Plataforma | metamask | rabby | trust | phantom | proyecto-dapp | walletconnect |
|---|---|---|---|---|---|---|
| extension-chrome | 34 | 25 | 10 | 10 | 33 | 3 |
| desktop | 33 | 23 | 9 | 9 | 52 | 3 |
| android | 9 | 6 | (vía \*-móvil) | (vía \*-móvil) | 9 | 4 |

*(los pares android×metamask/rabby provienen de tags `@plataforma:todas`; en ejecución el runner los remite a WalletConnect y, sin Appium, a BLOCKED — `runner.mjs:132-139`.)*

### 3.4 Trazabilidad bidireccional REQ ↔ escenario

- **REQ con escenario: 44 de 44 (cobertura completa).** La matriz viva está en
  [`03_features/matriz_trazabilidad.md`](./03_features/matriz_trazabilidad.md), generada con el
  parser propio (REQ → casos y caso → REQ, con ID `<REQ>_E<n>` por requisito y fichero).
- **Hueco original cerrado el 2026-11-18 por el Lead**: los REQ-WALLET-37 (dispensación del
  faucet on-chain), 38 (faucet condicionado/alerta de saldo bajo) y 39 (respaldo/recuperación)
  carecían de escenario tras la FASE 2; se añadió
  [`03_features/12-faucet-y-respaldo.feature`](./03_features/12-faucet-y-respaldo.feature)
  (5 escenarios / 10 instancias) con los oráculos de `02_requisitos_ears.md` §Bloques G–H
  (preparación de estado con `anvil_setBalance` del CONTRATO Faucet, nunca `anvil_reset`).

---

## 4. Requisitos del entorno

### 4.1 Cadena (Anvil 31337 — NUNCA mainnet)

| Requisito | Valor |
|---|---|
| Anvil global de `vm-blockchain` (Tailscale) | `http://100.85.239.67:8545` — `E2E_RPC_URL` por defecto del runner |
| Proxy público para el NAVEGADOR | `https://hotel-anvil-proxy-173076294289.europe-west1.run.app` (la dApp y la cartera del navegador operan contra él; el runner firma/difunde directo al RPC) |
| Anvil local (alternativa dev/CI) | misma cadena 31337, registros `packages/shared/deployments/31337.json` (+ `31337-auction.json` para la subasta) |
| Cadena | chainId 31337 (`0x7a69`), baseFee 0, fees EIP-1559 explícitos o `gasPrice ≥ 1000 wei` (`packages/shared/src/constants.ts:19-23`) |
| Contratos vigentes | HotelNights `0xC28A…0866` (bloque 112677) · NightAuction `0x74Cf…9b1e` (112785) · Faucet `0x25C1…b476` |

### 4.2 Cuentas y mnemonic

- `E2E_TEST_SEED_PHRASE` = **mnemonic determinista del Anvil del proyecto** (secreto `blockchain-anvil-mnemonic`; HD `m/44'/60'/0'/0/i`, 10 cuentas con ~10.000 ETH tras el reset de 2026-11-17, documentado en `RepoTecnico/BaseOperaciones/cuentas_anvil.md`). Cuentas de prueba públicas: índice 0 = operadora con todos los roles (DEFAULT_ADMIN+MINTER+BURNER+TREASURER+RECEPTION+PAUSER), 1 = MINTER, 2 = BURNER, 3 = RECEPTION, 4–9 = huéspedes.
- El mnemonic termina en **junk** (variante «12×test» NO es BIP39 válida — verificado con cast 1.9.0/viem 2.52, `04_script_automatizacion/README.md`).
- Las claves son vectores públicos de prueba de testnet: prohibido usarlas fuera de Anvil.

### 4.3 Tooling y dependencias (estado real verificado)

| Dependencia | Estado | Impacto |
|---|---|---|
| Node ESM + `viem` (raíz del monorepo) | ✅ disponible | runner sin dependencias nuevas |
| **Playwright** (`@playwright/test` en `apps/web`) | ✅ disponible | extension-chrome y desktop ejecutables (tras aprobación) |
| Builds descomprimidos de MetaMask/Rabby | ❌ no presentes en el repo (hoy) | escenarios `@wallet:metamask|rabby` ⇒ **BLOCKED** hasta proveer `E2E_METAMASK_PATH`/`E2E_RABBY_PATH` |
| **Appium + AVD (Android)** | ❌ `appium` no está en PATH ni en dependencias | TODA ejecución `@plataforma:android` ⇒ **BLOCKED declarado** (dependencia faltante, nunca FAIL) |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` inyectado en el build objetivo | [SUPUESTO] presente en el build del proxy Cloud Run; en local no hay `.env` con valor | sin projectId ⇒ escenarios WC ⇒ BLOCKED |
| `NEXT_PUBLIC_FAUCET_ADDRESS` inyectado | [SUPUESTO] presente en el build objetivo | sin él ⇒ faucet N/A (no FAIL) |
| `RELAYER_WALLET_PRIVATE_KEY` (quema) | [SUPUESTO] configurado en el entorno de pruebas | sin él ⇒ 503 `RELAYER_NOT_CONFIGURED` ⇒ BLOCKED |
| Operadores TOTP aprovisionados | [SUPUESTO] vía `provision:admin` del paquete shared | sin TOTP ⇒ escenarios admin BLOCKED |

### 4.4 NODO COMPARTIDO CON PRODUCCIÓN — reglas de estado

- **PROHIBIDO `anvil_reset` global** (borraría los contratos vigentes de los 3 usuarios del nodo). El runner nunca lo llama (`04_script_automatizacion/runner.mjs:23-24`); cualquier script que lo necesite exige orden explícita del responsable.
- Estado por escenario con **snapshots**: `anvil_snapshot` → `anvil_revert <id>`; snapshot post-reset documentado en `/home/lucci/gcp-tmp/anvil-snapshot-post-reset.json`. `anvil_revert` tras snapshot puede invalidar txs pendientes de terceros: usar en ventanas acordadas.
- Permisado y recomendado por escenario: `anvil_setBalance`, `anvil_mine`, `anvil_setLoggingEnabled false`.
- Si se redespliegan contratos, re-leer los registros de `deployments/31337*.json` antes de ejecutar (el plan deja de apuntar a las direcciones vigentes).

---

## 5. Riesgos y supuestos [SUPUESTO] por confirmar

Leídos de `01_analisis_proyecto.md` §9 y `02_requisitos_ears.md` §3:

1. **Mnemonic**: se asume que el secreto `blockchain-anvil-mnemonic` es el mnemonic determinista de Anvil y que `E2E_TEST_SEED_PHRASE` se carga con él. Confirmar antes de FASE 5.
2. **WalletConnect activo en el build objetivo**: el projectId del piloto está como valor por defecto en `infra/gcp/gcp-env.sh:57` para builds GCP, pero no en `.env` local. Verificar en runtime (¿aparece la opción WC en el chooser?); si no, REQ-WALLET-10…12 ⇒ BLOCKED.
3. **Faucet inyectado**: sin `NEXT_PUBLIC_FAUCET_ADDRESS`, REQ-WALLET-37/38 van N/A en ese build (no FAIL).
4. **Relayer de quema configurado**: sin `RELAYER_WALLET_PRIVATE_KEY`, REQ-WALLET-32 ⇒ BLOCKED (503 `RELAYER_NOT_CONFIGURED`).
5. **rdns canónicos** de Rabby (`io.rabby`), Trust (`com.trustwallet.app`) y Phantom (`app.phantom`): el código solo fija `io.metamask` (`wallet-connectors.ts:97`); el resto son los rdns del mercado [SUPUESTO].
6. **Phantom Desktop con EVM parcial**: habilitación/versión no confirmada ⇒ celdas desktop×phantom en `@modo:simulada` con limitación.
7. **Pases móviles y correo del resguardo**: dependen de VAPID/SMTP/certificados Apple/Google; si faltan ⇒ escenarios OPT de REQ-WALLET-35 ⇒ BLOCKED.
8. **Estado de la red vivo**: se asume que Anvil global y el proxy están operativos y los contratos siguen siendo los de los bloques 112677/112785 al momento de ejecutar.
9. ~~**Cobertura REQ 37/38/39 sin escenario**~~ **RESUELTO (2026-11-18)**: el módulo `12-faucet-y-respaldo.feature` cierra la cobertura a 44/44 (§3.4 y matriz de trazabilidad).
10. **Riesgo operativo del nodo compartido**: `anvil_revert` de snapshots puede invalidar txs de terceros; coordinar ventanas con el dueño del nodo.
11. **Pago fiat y pases móviles** fuera de alcance [SUPUESTO]: confirmarlo con el responsable antes de FASE 5.

---

## 6. APROBACIÓN EXPLICITA PARA FASE 5 (ejecución en navegadores/emuladores)

> Sin al menos una casilla marcada, el runner **se niega a ejecutar** (salida 3, estado BLOCKED; `04_script_automatizacion/runner.mjs:86-97`). Solo `--dry-run` es válido sin aprobación. Cada casilla autoriza SU plataforma; las no marcadas quedan **NOT_RUN/BLOCKED**.

- [x] Autorizo ejecutar la batería en **extension-chrome** (Playwright Chromium con `--load-extension`; MetaMask/Rabby requieren sus builds descomprimidos).
- [x] Autorizo ejecutar la batería en **desktop** (inyección EIP-1193 headless del proyecto y carteras de escritorio).
- [ ] Autorizo ejecutar la batería en **android** (Appium + AVD; requiere proveer Appium/AVD previamente).

| Campo | Valor |
|---|---|
| Responsable (nombre y rol) | Responsable del proyecto (orden en sesión DSH: «ejecuta la bateria de pruebas», 2026-11-18) |
| Firma | Orden registrada en el chat de la sesión (Web GUI) |
| Fecha de aprobación | 18 / 11 / 2026 |
| Alcance autorizado (casillas marcadas) | extension-chrome · desktop (android sin Appium ⇒ BLOCKED documentado) |
| Observaciones | Objetivo de esta pasada: dApp en producción (`E2E_WEB_URL`), donde las tx se BLOQUEAN en el runner antes de firmar (sin handlers de firma ⇒ cero mutación de cadena). MetaMask/Rabby reales BLOCKED sin builds descomprimidos; Trust/Phantom/WC en @modo:simulada. |

---

## 7. RESULTADOS (estado viviente)

> Corrida FASE 5 autorizada el 2026-11-18 (casillas extension-chrome y desktop marcadas en §6).
> **COMPLETADA: 2026-11-18 17:36 (UTC-4) · 1009/1009 ejecuciones**. Registro vivo:
> `05_resultados/resultados.ndjson`; parciales de depuración NO cuentan.

**Totales finales**: PASS 0 · FAIL 34 ·
BLOCKED 960 · N/A 15 ·
NOT_RUN 0.

| Plataforma × Cartera | PASS | FAIL | BLOCKED | N/A |
|---|---:|---:|---:|---:|
| android × metamask-movil | 0 | 0 | 4 | 0 |
| android × phantom-movil | 0 | 0 | 4 | 0 |
| android × rabby-movil | 0 | 0 | 4 | 0 |
| android × trust-movil | 0 | 0 | 4 | 0 |
| android × walletconnect | 0 | 0 | 5 | 0 |
| desktop × burner-hot-server-side | 0 | 0 | 0 | 1 |
| desktop × escritorio-o-headless | 0 | 0 | 3 | 0 |
| desktop × injected-headless | 0 | 1 | 0 | 0 |
| desktop × metamask | 0 | 0 | 126 | 0 |
| desktop × ninguna | 0 | 0 | 3 | 0 |
| desktop × phantom | 0 | 5 | 43 | 0 |
| desktop × phantom-movil | 0 | 0 | 3 | 0 |
| desktop × proyecto-dapp | 0 | 6 | 151 | 0 |
| desktop × rabby | 0 | 0 | 96 | 0 |
| desktop × rabby-movil | 0 | 0 | 3 | 0 |
| desktop × recepcion-hot-server-side | 0 | 0 | 0 | 4 |
| desktop × relayer-admin | 0 | 0 | 0 | 1 |
| desktop × relayer-server-side | 0 | 0 | 0 | 7 |
| desktop × trust | 0 | 5 | 43 | 0 |
| desktop × trust-movil | 0 | 0 | 3 | 0 |
| desktop × walletconnect | 0 | 0 | 8 | 0 |
| extension-chrome × injected-headless | 0 | 1 | 0 | 0 |
| extension-chrome × metamask | 0 | 0 | 126 | 0 |
| extension-chrome × ninguna | 0 | 0 | 3 | 0 |
| extension-chrome × phantom | 0 | 5 | 47 | 0 |
| extension-chrome × phantom-movil | 0 | 0 | 3 | 0 |
| extension-chrome × proyecto-dapp | 0 | 6 | 116 | 0 |
| extension-chrome × rabby | 0 | 0 | 101 | 0 |
| extension-chrome × rabby-movil | 0 | 0 | 3 | 0 |
| extension-chrome × relayer-admin | 0 | 0 | 0 | 1 |
| extension-chrome × relayer-server-side | 0 | 0 | 0 | 1 |
| extension-chrome × trust | 0 | 5 | 47 | 0 |
| extension-chrome × trust-movil | 0 | 0 | 3 | 0 |
| extension-chrome × walletconnect | 0 | 0 | 8 | 0 |

**Hallazgo real de la corrida (H-1, severidad media, dApp)**: el selector de cartera nunca ofrece
la opción inyectada — el auto-anuncio EIP-6963 del conector Coinbase ya declarado hace que
`visibleWalletConnectors` oculte el respaldo inyectado (`wallet-connectors.ts:132-141`), con o sin
cartera real. **Los 34 FAIL corresponden todos a este hallazgo** (REQ de
conexión inyectada); ninguna lógica de negocio falló (los flujos con firma quedaron BLOCKED de
forma segura antes de tocar la cadena). Detalle no técnico y recomendación:
`05_informe_anomalias.md` §H-1. Estado viviente: `06_estado_ejecucion.md`.
