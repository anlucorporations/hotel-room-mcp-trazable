# 09 · Pruebas — 01 · Batería de pruebas de cartera (`RepoPrueba/`)

> **Qué es**: la batería QA de interacción con carteras (Web3) del proyecto, generada con
> `@bateriaPruebas` y ejecutada en FASE 5 el 2026-11-18. Vive en
> [`RepoPrueba/`](../../../RepoPrueba) (raíz del monorepo) y prueba la **dApp real en producción**
> (`v4-txblv-9`) contra la cadena Anvil 31337.
> **Fecha de referencia**: 2026-11-18. Todo lo citado con `ruta:línea` fue verificado leyendo el
> código/artefactos; lo no confirmable va marcado **[SUPUESTO]** / *pendiente de confirmar*.
> **Resultado de la corrida**: ver [02 · Corrida y hallazgos](02-corrida-hallazgos.md).

## 1. Las cinco fases de la batería

| Fase | Producto | Fichero |
|---|---|---|
| **FASE 0** — análisis | Qué es el sistema, contratos vigentes, actores, alcance y riesgos | [`RepoPrueba/01_analisis_proyecto.md`](../../../RepoPrueba/01_analisis_proyecto.md) |
| **FASE 1** — requisitos | **44 REQ-WALLET** en Gherkin + EARS **con oráculo concreto** por requisito | [`RepoPrueba/02_requisitos_ears.md`](../../../RepoPrueba/02_requisitos_ears.md) |
| **FASE 2/3** — escenarios + runner | 12 ficheros `.feature` + runner automatizado | [`RepoPrueba/03_features/`](../../../RepoPrueba/03_features) · [`04_script_automatizacion/`](../../../RepoPrueba/04_script_automatizacion) |
| **FASE 4** — plan maestro | Plan de ejecución con **casillas bloqueantes** y matriz plataformas × carteras | [`RepoPrueba/00_PLAN_MAESTRO.md`](../../../RepoPrueba/00_PLAN_MAESTRO.md) |
| **FASE 5** — ejecución | Corrida autorizada + NDJSON + capturas + informe de anomalías | `05_resultados/` · [`05_informe_anomalias.md`](../../../05_informe_anomalias.md) · [`06_estado_ejecucion.md`](../../../06_estado_ejecucion.md) |

## 2. Requisitos REQ-WALLET y oráculos (FASE 1)

- **44 requisitos REQ-WALLET** (01–40 en bloques A–I + apéndice **41** rechazo de firma de tx,
  **42** settle de subasta, **43** check-out off-chain, **44** firma EIP-191 de publicación).
- **126 cláusulas EARS** en los REQ 01–40 (UBI 16 · EVT 33 · EST 15 · NOD 49 · OPT 13) — contadas
  con el script del propio `02_requisitos_ears.md` §5.
- Cada requisito lleva su **oráculo**: la observación concreta que distingue PASS de FAIL (p. ej.
  «la opción de cartera anunciada por EIP-6963 aparece como entrada independiente con su rdns»,
  «el recibo del `burnBatch` confirma y `ownerOf` revierte», «el rechazo 4001 deja la dApp
  desconectada y reintenable»).

Flujos cubiertos (verificados contra `apps/web/src` y `packages/contracts`): descubrimiento
EIP-6963, cambio de red (`switch → 4902 → add → retry`), WalletConnect v2, compra primaria,
reventa con royalty ERC-2981 y `claim`, subastas (puja/retiro/settle), check-in EIP-712 + QR,
check-out, quema por relayer, mint admin con TOTP, firma EIP-191, saldo/gas/faucet on-chain y
respaldo (no custodia de claves). **Fuera de alcance**: pago fiat y pases móviles
Apple/Google Wallet [SUPUESTO por confirmar].

## 3. Escenarios y trazabilidad (FASE 2/3)

| Contador | Valor |
|---|---|
| Ficheros `.feature` | **12** (`01-conexion` … `12-faucet-y-respaldo`) |
| Escenarios declarados | **72** (42 «Esquema del Escenario» + 30 «Escenario») |
| **Casos tras expandir Ejemplos** | **182** (30 simples + 152 filas) |
| Prioridades (a nivel de caso) | alta 101 · media 70 · baja 15 |
| Modos admitidos por los casos | real 172 · simulada 121 (un caso puede admitir ambos) |

- **Trazabilidad bidireccional 44/44**: cada REQ-WALLET tiene ≥ 1 escenario y cada caso expandido
  lleva su ID `<REQ>_E<n>` (p. ej. `REQ-WALLET-04_E3`). La matriz viva es
  [`03_features/matriz_trazabilidad.md`](../../../RepoPrueba/03_features/matriz_trazabilidad.md)
  (§1 REQ → casos, §2 caso → REQ), generada con el parser propio.
- El hueco original de los REQ-37/38/39 (faucet y respaldo) se cerró añadiendo
  `12-faucet-y-respaldo.feature` (5 escenarios / 10 instancias).

## 4. El runner (`04_script_automatizacion/`)

Node ESM **sin dependencias nuevas**: reutiliza `viem` (raíz del monorepo) y `@playwright/test`
(`apps/web/node_modules`, v1.60.0).

| Fichero | Papel |
|---|---|
| [`runner.mjs`](../../../RepoPrueba/04_script_automatizacion/runner.mjs) | Parser Gherkin + planificador (prioridad/`@modo`/trazabilidad) + ejecutor Playwright + **puerta de aprobación FASE 5** |
| `helpers/gherkin.mjs` | Parser propio mínimo (Característica/Antecedentes/Esquema/Ejemplos, tags, sustitución de `<placeholders>`) |
| [`helpers/eip1193.mjs`](../../../RepoPrueba/04_script_automatizacion/helpers/eip1193.mjs) | **Cartera EIP-1193 inyectable** (ver §4.2) |
| `helpers/captura.mjs` | **PNG obligatorio por escenario** en `RepoPrueba/capturas/` |
| `helpers/ndjson.mjs` | Resultados NDJSON en `05_resultados/resultados.ndjson` |

### 4.1 Puerta de aprobación (plan maestro, §6)

- Sin la casilla `[x] Autorizo ejecutar` marcada en
  [`00_PLAN_MAESTRO.md`](../../../RepoPrueba/00_PLAN_MAESTRO.md) §6, el runner **se niega a
  ejecutar**: registra un `BLOCKED` en el NDJSON y sale con código **3**
  (`04_script_automatizacion/runner.mjs:86-99` y `:624-635`). Solo `--dry-run` es válido sin
  aprobación (no abre navegadores ni toca la cadena).
- Cada casilla autoriza **SU plataforma**: en la corrida vigente están marcadas
  **extension-chrome** y **desktop**; **android** queda sin marcar (sin Appium ⇒ BLOCKED).
- Códigos de salida: `0` sin FAIL · `1` hay FAIL · `3` denegado/error de configuración.

### 4.2 Cartera EIP-1193 inyectable (viem)

`helpers/eip1193.mjs` implementa una cartera headless que se inyecta en la página como
`window.ethereum`, igual que hace el E2E histórico del proyecto
(`apps/web/scripts/e2e-wallet-buy.mjs`):

- cuentas HD del mnemonic configurado (`m/44'/60'/0'/0/i`, derivación con **viem**);
- `personal_sign`, `eth_signTypedData_v4` (EIP-712), `eth_sendTransaction` **firmado en Node** y
  difundido al RPC real;
- `eth_chainId`, `wallet_switchEthereumChain`, `wallet_addEthereumChain`;
- eventos `accountsChanged`/`chainChanged`;
- **anuncio EIP-6963 opcional** (con o sin rdns) para simular carteras descubiertas vs. inyectadas
  planas.

El navegador opera la dApp contra el **proxy público** del Anvil
(`https://hotel-anvil-proxy-173076294289.europe-west1.run.app`); el runner firma y difunde
directo al RPC (`E2E_RPC_URL`, por defecto el Anvil global `http://100.85.239.67:8545`).

### 4.3 Handlers implementados vs. pendientes (FASE 3/4)

Implementados: navegación + hidratación, menú de cartera, selector (`wallet-option-*`),
estado conectado, estado sin cartera, rechazo de conexión 4001, desconexión, recarga
(`shimDisconnect`), cambio de cuenta externo, HTML inicial SSR, indagación EIP-6963.
**Pendientes** (marcan `BLOCKED`, nunca FAIL): firma de transacciones con **aserción de UI/recibo**,
flujos de negocio paso a paso (compra/reventa/subasta/check-in/burn/admin), diálogos internos de
extensiones reales y el driver Appium/Android.

## 5. Matriz plataformas × carteras (plan maestro §2)

Objetivo primario en TODAS las plataformas: la **dApp del proyecto** (`@wallet:proyecto-dapp`).
Reglas por celda — `N/A` = combinación que no existe y no se prueba (**no es un fallo**);
dependencia faltante ⇒ **BLOCKED**; cartera no automatizable desde tienda ⇒ `@modo:simulada` con
limitación registrada:

| Cartera \ Plataforma | extension-chrome | desktop | android |
|---|---|---|---|
| **MetaMask** | `@modo:real` con build oficial descomprimido (`E2E_METAMASK_PATH`); sin build ⇒ BLOCKED | N/A (no hay cartera de escritorio de MetaMask) | `@modo:simulada` vía WalletConnect (BLOCKED sin Appium) |
| **Rabby** | `@modo:real` con build chrome (`E2E_RABBY_PATH`); sin build ⇒ BLOCKED | `@modo:real` si el build es accesible [SUPUESTO], si no simulada | N/A (fuera del alcance acordado) |
| **Trust** | `@modo:simulada` por EIP-6963 genérico (rdns `com.trustwallet.app` [SUPUESTO]) | N/A | `@modo:simulada` (BLOCKED sin Appium) |
| **Phantom** | `@modo:simulada` (rdns `app.phantom` [SUPUESTO]; EVM parcial [SUPUESTO]) | `@modo:simulada` con limitación EVM explícita | `@modo:simulada` (BLOCKED sin Appium) |
| **proyecto-dapp** (primario) | `@modo:real` — cartera EIP-1193 con viem | `@modo:real` (headless real por construcción) | objetivo primario; ejecución BLOCKED sin Appium+AVD |
| **walletconnect / \*-movil** | `@modo:simulada` (el par WC móvil no es automatizable sin dispositivo) | `@modo:simulada` idem | camino natural en Android; BLOCKED sin Appium |

Combinaciones declaradas por plataforma (pares escenario×wallet): extension-chrome 134 · desktop
157 · android 35 (326 pares). Tras combinar entorno plataforma×cartera×modo el plan de FASE 4 daba
**1009 ejecuciones** (518 ejecutables PASS|FAIL, 476 BLOCKED documentadas, 15 N/A server-side).

## 6. Requisitos del entorno

| Elemento | Valor |
|---|---|
| Cadena | Anvil **global** de `vm-blockchain` (Tailscale `http://100.85.239.67:8545`), chainId 31337; proxy público para el navegador |
| Contratos | HotelNights `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` (bloque 112677) · NightAuction `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e` (112785) · Faucet `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` |
| **Cuentas de la batería** | Las **10 cuentas operativas** del Anvil global, listadas en `~/.config/hotel-mcp/anvil-accounts.txt` (derivadas del mnemonic de la plataforma de `/etc/secure/anvil.env` en `vm-blockchain`; claves **fuera del repo**, permiso 600). acct0 = TREASURER/owner · acct1 = DEFAULT_ADMIN+MINTER+PAUSER · acct2 = BURNER · acct3 = RECEPTION · acct4–9 = huéspedes simulados. **Verificado con `cast` el 2026-11-18** (saldos y roles). ⚠️ el mnemonic clásico «test…junk» de Anvil NO es el de la cadena global (sus cuentas están a 0 ETH) |
| Dependencias BLOCKED hoy | builds descomprimidos de MetaMask/Rabby ausentes (`E2E_METAMASK_PATH`/`E2E_RABBY_PATH`) · **Appium + AVD no instalado** ⇒ android BLOCKED · `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`/`NEXT_PUBLIC_FAUCET_ADDRESS`/relayer/TOTP [SUPUESTO] según build objetivo |

Variables de entorno del runner (`E2E_RPC_URL`, `E2E_TEST_SEED_PHRASE`, `E2E_HEADLESS`,
`E2E_PLATFORMS`, `E2E_WALLETS`, `E2E_WEB_URL`, `E2E_METAMASK_PATH`, `E2E_RABBY_PATH`,
`E2E_STEP_TIMEOUT_MS`): tabla completa en
[`04_script_automatizacion/README.md`](../../../RepoPrueba/04_script_automatizacion/README.md).

## 7. Evidencia obligatoria

- **1 PNG por escenario** en `RepoPrueba/capturas/`
  (`<ID_Gherkin>_<wallet>_<plataforma>_<AAAA-MM-DD>_<HHMMSS>.png`). Los casos que no abren
  navegador (N/A o BLOCKED pre-lanzamiento) reciben un PNG de marcador (320×96) para no romper la
  regla; el `detalle` del NDJSON explica la ausencia de captura real.
- **1 línea NDJSON por ejecución** en `05_resultados/resultados.ndjson` con
  `id · feature · escenario · wallet · plataforma · modo · estado · duracion_ms · captura ·
  detalle`. Los `resultados.parcal-1..6.ndjson` son histórico de depuración del runner y **NO
  cuentan**.
- Estados posibles: `PASS | FAIL | BLOCKED | N/A | NOT_RUN`. Reglas duras: dependencia faltante ⇒
  BLOCKED; server-side por diseño ⇒ N/A; paso sin handler ⇒ BLOCKED con el paso literal en
  `detalle` (jamás se disfraza de FAIL).

## 8. Reglas duras — nodo Anvil compartido con producción

- **PROHIBIDO `anvil_reset` global**: borraría los contratos vigentes de los 3 usuarios del nodo.
  El runner nunca lo llama (`04_script_automatizacion/runner.mjs:23-24`); un script que lo
  necesite exige orden explícita del responsable.
- Estado por escenario con **snapshots**: `anvil_snapshot` → `anvil_revert <id>` (puede invalidar
  txs pendientes de terceros: usar en ventanas acordadas). Snapshot post-reset documentado en
  `/home/lucci/gcp-tmp/anvil-snapshot-post-reset.json`.
- Permisado por escenario: `anvil_setBalance`, `anvil_mine`, `anvil_setLoggingEnabled false`.
- Si se redespliegan contratos, re-leer `packages/shared/deployments/31337*.json` antes de
  ejecutar (el plan deja de apuntar a las direcciones vigentes).

## 9. Cómo ejecutarla (resumen)

`node runner.mjs --dry-run` → marcar la casilla de la plataforma en el plan maestro §6 →
`node runner.mjs` (con `E2E_WEB_URL` apuntando a la dApp objetivo y las variables `E2E_*` que
toquen). El detalle —casillas, variables, cuentas operativas y la regla del nodo compartido— está
en [02 · Corrida y hallazgos](02-corrida-hallazgos.md) § Cómo re-ejecutar.

---

*Volver a [09 · Pruebas](README.md) · Corrida y hallazgos: [02 · Corrida y hallazgos](02-corrida-hallazgos.md)*
