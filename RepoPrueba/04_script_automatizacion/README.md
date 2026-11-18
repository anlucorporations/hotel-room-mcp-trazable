# 04_script_automatizacion — FASE 3 (QA Web3)

Runner de la batería de escenarios Gherkin (`RepoPrueba/03_features/*.feature`) contra la dApp
del proyecto (`apps/web`) sobre Anvil 31337. Node ESM, **sin dependencias nuevas**: reutiliza
`viem` (raíz del monorepo) y `@playwright/test` (`apps/web/node_modules`, v1.60.0).

## Ficheros

| Fichero | Papel |
|---|---|
| `runner.mjs` | Parser Gherkin + planificador (prioridad/@modo/trazabilidad) + ejecutor Playwright + puerta de aprobación FASE 5 |
| `helpers/gherkin.mjs` | Parser propio mínimo (Característica/Antecedentes/Esquema del Escenario/Ejemplos, tags del repo, sustitución de `<placeholders>`) |
| `helpers/eip1193.mjs` | Cartera EIP-1193 inyectable: cuentas del mnemonic de Anvil (HD `m/44'/60'/0'/0/i`, viem), `personal_sign`, `eth_signTypedData_v4`, `eth_sendTransaction` firmado en Node y difundido al RPC real, `wallet_switchEthereumChain`/`wallet_addEthereumChain`, eventos `accountsChanged`/`chainChanged`, anuncio EIP-6963 opcional (rdns) |
| `helpers/captura.mjs` | **PNG obligatorio por escenario** en `RepoPrueba/capturas/` |
| `helpers/ndjson.mjs` | Resultados NDJSON en `RepoPrueba/05_resultados/resultados.ndjson` |

## Uso

```bash
node runner.mjs --dry-run                 # valida parser + plan; NO abre navegador, NO exige aprobación
node runner.mjs --only REQ-WALLET-06      # subconjunto por requisito
node runner.mjs --limit 20                # primeras 20 ejecuciones del plan (por prioridad)
node runner.mjs                           # ejecución real — requiere aprobación (ver abajo)
```

**Puerta FASE 5:** sin la casilla `[x] Autorizo ejecutar` marcada en
`RepoPrueba/00_PLAN_MAESTRO.md`, el runner **se niega a ejecutar**: registra una línea
`BLOCKED` en el NDJSON y sale con código **3**. Solo `--dry-run` es válido sin aprobación
(no lanza navegadores ni toca la cadena).

**Códigos de salida:** `0` sin FAIL · `1` hay FAIL · `3` denegado/error de configuración.

## Variables de entorno

| Variable | Defecto | Nota |
|---|---|---|
| `E2E_RPC_URL` | `http://100.85.239.67:8545` | Anvil global de `vm-blockchain` (el navegador opera por el proxy público `https://hotel-anvil-proxy-…run.app`; el runner firma/difunde directamente al RPC) |
| `E2E_TEST_SEED_PHRASE` | mnemonic determinista de Anvil (público) | ver «Cuentas» |
| `E2E_HEADLESS` | `true` | para extensiones reales en Chrome antiguo, usar `false` |
| `E2E_PLATFORMS` | `desktop,extension-chrome` | añadir `android` exige Appium (hoy **BLOCKED**) |
| `E2E_WALLETS` | (todas de los tags) | filtro CSV, p. ej. `proyecto-dapp,metamask` |
| `E2E_WEB_URL` | `http://127.0.0.1:3000` | dApp Next.js (`pnpm --filter @hotel/web dev`) |
| `E2E_METAMASK_PATH` / `E2E_RABBY_PATH` | — | ruta del build descomprimido de la extensión (`--load-extension`) |
| `E2E_STEP_TIMEOUT_MS` | `15000` | timeout por paso |

## Cuentas y mnemonic

- Fuente: `E2E_TEST_SEED_PHRASE`; si falta, el **mnemonic determinista de Anvil del proyecto**
  (público y documentado, secreto `blockchain-anvil-mnemonic`, HD `m/44'/60'/0'/0/i`).
  [VERIFICADO 2026-11-18 con cast 1.9.0 y viem 2.52: índice 0 → `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
  / PK `0xac0974…` (el `DEPLOYER_PRIVATE_KEY` de `.env.example`); índice 8 →
  `0x23618e81E3f5cdF7f54C3d65f7FBc0aBf5B21E8f`, la cuenta BUYER de
  `apps/web/scripts/e2e-wallet-buy.mjs:76`]. Se derivan las 10 cuentas.
  ⚠️ OJO: el mnemonic termina en **junk** («test test … test **junk**»); la variante con 12×«test»
  NO es BIP39 válida (cast la rechaza) y viem la deriva mal sin avisar.
- Las claves son vectores públicos de prueba (solo Anvil/testnet; NUNCA mainnet).

## Estado inyectable del Anvil (nodo COMPARTIDO con producción)

- Permitido y recomendado por escenario: `anvil_setBalance` (p. ej. 10.000 ETH, como el reset de
  2026-11-17 de `RepoTecnico/BaseOperaciones/cuentas_anvil.md`), `anvil_mine` para avanzar bloques
  sin esperar 1 s, `anvil_setLoggingEnabled false` para silenciar logs.
- **Snapshots**: `anvil_snapshot` → `anvil_revert <id>` para volver al estado por escenario.
  Snapshot post-reset documentado: `/home/lucci/gcp-tmp/anvil-snapshot-post-reset.json`.
- **PROHIBIDO `anvil_reset`**: el nodo global (`100.85.239.67:8545`) es compartido con producción;
  un reset borraría los contratos vigentes (HotelNights `0xC28A…0866`, NightAuction `0x74Cf…b1e`,
  Faucet `0x25C1…b476`). El runner nunca lo llama; cualquier script que lo necesite exige orden
  explícita del responsable.
- Nota: `anvil_revert` tras el snapshot puede invalidar transacciones pendientes de terceros; usar
  en ventanas acordadas con el dueño del nodo.

## Carteras: cómo se obtiene cada una

| `@wallet:` | Automatización | Estado FASE 3 |
|---|---|---|
| `proyecto-dapp`, `injected-headless`, `escritorio-o-headless` | Inyección EIP-1193 propia (`helpers/eip1193.mjs`), firmas **reales** con viem contra el RPC — igual que `apps/web/scripts/e2e-wallet-buy.mjs` | **Operativa** |
| `metamask`, `rabby` (extension-chrome, @modo:real) | Descargar el **build oficial descomprimido**: MetaMask → <https://github.com/MetaMask/metamask-extension/releases> (`metamask-chrome-*.zip`, descomprimir); Rabby → <https://github.com/RabbyHub/Rabby/releases> (build `chrome`). Apuntar `E2E_METAMASK_PATH`/`E2E_RABBY_PATH` a la carpeta descomprimida → el runner lanza Chromium con `--load-extension` + `--disable-extensions-except` | **BLOCKED hasta proveer el build** (dependencia faltante, nunca FAIL) |
| `metamask`/`rabby` si solo hay tienda (instalación manual) | Chrome por sí solo no permite empaquetar la extensión de la tienda para `--load-extension` | Se corre `@modo:simulada` (rdns `io.metamask`/`io.rabby` [SUPUESTO]) y se registra la limitación |
| `trust`, `phantom` | Extensión Chromium existente pero automatización desde tienda no garantizada (01-conexion.feature:16-18) | `@modo:simulada` vía EIP-6963 (rdns canónicos [SUPUESTO]: `com.trustwallet.app`, `app.phantom`) |
| `walletconnect`, `*-movil` | El deep-link (`metamask://`, `wc:`) requiere cartera móvil real fuera del nodo de prueba | `@modo:simulada` en desktop/extension; si el escenario solo admite `@modo:real` ⇒ **BLOCKED** (dependencia: dispositivo real) |
| `relayer-server-side`, `relayer-admin`, `burner-hot-server-side`, `recepcion-hot-server-side` | La firma ocurre en el SERVIDOR (p. ej. `useRelayerBurn.ts:9`, `route.ts:13-48`) | **N/A por diseño** para la batería de cartera de navegador |
| `ninguna` | Navegador limpio sin `window.ethereum` | Operativa (REQ-WALLET-07) |

## Limitaciones por plataforma (registradas, no ocultas)

- **extension-chrome**: los pasos que interactúan con los **diálogos internos de la extensión real**
  (onboarding, aprobación/rechazo de conexión, firmas) quedan `BLOCKED` con motivo explícito
  («pendiente FASE 4»): el runner abre Chromium con la extensión cargada, pero la automatización
  del popup de MetaMask/Rabby requiere su API de página dedicada. Los pasos dentro de la dApp
  (menú de cartera, selector, estados) sí se ejecutan.
- **desktop**: vía de inyección EIP-1193 completamente operativa (objetivo primario del proyecto:
  no hay cartera propia, se prueba la web).
- **android**: `Appium` NO está instalado en el repo (`npm ls appium` vacío) ⇒ **BLOCKED**
  (dependencia faltante; nunca FAIL). Chrome móvil no soporta extensiones; el camino declarado es
  WalletConnect (03-walletconnect.feature). Para desbloquear: `npm i -D appium appium-chromedriver`
  + AVD, e implementar el driver en FASE 4.
- **iOS**: fuera de alcance de la batería (sin WebView automatizable disponible) ⇒ los escenarios
  que solo declaran iOS correrían `N/A`/`BLOCKED` según dependencias.

## Estados y trazabilidad

- `PASS | FAIL | BLOCKED | N/A | NOT_RUN`. Reglas duras: dependencia faltante ⇒ `BLOCKED`, nunca
  `FAIL`; lo no ejecutado por decisión de diseño (server-side) ⇒ `N/A`; el paso sin handler
  implementado ⇒ `BLOCKED` con el paso literal en `detalle` (jamás se disfraza de FAIL).
- **ID_Gherkin**: `<REQ>_E<ordinal>` por requisito dentro de cada fichero (las filas de `Ejemplos`
  cuentan como casos), p. ej. `REQ-WALLET-01_E3` = 3.ª fila del esquema del REQ-WALLET-01.
  Trazabilidad bidireccional: cada fila NDJSON lleva `id` ↔ `@REQ-WALLET-NN` ↔ `03_features`.
- **Captura obligatoria**: `capturas/<ID_Gherkin>_<wallet>_<plataforma>_<AAAA-MM-DD>_<HHMMSS>.png`
  (hora local de la VM). Casos que no abren navegador (N/A, BLOCKED pre-lanzamiento) reciben un
  **PNG de marcador** (320×96 sólido, sin texto) para no romper la regla «1 PNG por escenario»;
  el `detalle` del NDJSON explica la ausencia de captura real.

## NDJSON (05_resultados/resultados.ndjson)

```json
{"id":"REQ-WALLET-06_E1","feature":"Conexión, desconexión…","escenario":"Rechazo de la conexión (4001)…","wallet":"proyecto-dapp","plataforma":"desktop","modo":"real","estado":"PASS","duracion_ms":1234,"captura":"/abs/…/REQ-WALLET-06_E1_proyecto-dapp_desktop_2026-11-18_134500.png","detalle":"…"}
```

## Handlers de paso implementados (FASE 3) vs pendientes

Implementados en `runner.mjs › ejecutarPasos`: navegación + espera de hidratación, menú de cartera
(`wallet-menu-button`), selector (`wallet-option-*`, `wallet-chooser`), estado conectado
(`wallet-connected`), estado sin cartera (`no-wallet`), rechazo de conexión 4001 (cartera
simulada configurada con `rechazarConexion`), desconexión, recarga (shimDisconnect), cambio de
cuenta externo `accountsChanged` (`e2e_cambiarCuenta`), HTML inicial SSR (REQ-WALLET-09).

Pendientes (marcados `BLOCKED` en el detalle, no FAIL): firmas EIP-712 y transacciones con
**aserción de UI dedicada** (el provider ya firma, falta el oráculo de pantalla), flujos de
compra/reventa/subasta/check-in/check-out/burn/admin paso a paso, diálogos de extensiones reales,
Appium/Android.

## Dependencias detectadas

| Dependencia | Estado |
|---|---|
| Node 22.23.4, ESM | Disponible |
| `viem` 2.52.0 (raíz del monorepo) | Disponible (firma local + RPC) |
| `@playwright/test` 1.60.0 (`apps/web/node_modules`) | Disponible (import con respaldo a apps/web) |
| Navegadores de Playwright (`playwright install chromium`) | Verificar antes de FASE 5: si falta, cada caso lanzará `BLOCKED` con el error exacto |
| `appium` (+ chromedriver, AVD) para android | **BLOCKED** — no instalado |
| Builds descomprimidos de MetaMask/Rabby | **BLOCKED** hasta definir `E2E_METAMASK_PATH`/`E2E_RABBY_PATH` |

## Validación realizada (2026-11-18)

- `node --check` en los 5 ficheros: OK.
- **Dry-run del parser** sobre los 11 `.feature`: 176 casos Gherkin → 943 ejecuciones planificadas
  (480 ejecutables PASS|FAIL, 448 BLOCKED por dependencias documentadas, 15 N/A server-side),
  ordenadas por `@prioridad` (alta → media → baja). Sin errores de parseo; trazabilidad completa
  (0 casos sin REQ-WALLET; REQ-WALLET-01…44 detectados, ver dry-run para el detalle por caso).
- Puerta de aprobación probada: sin `00_PLAN_MAESTRO.md` el runner se niega (exit 3) y registra el
  `BLOCKED` en el NDJSON. **No se ejecutó nada de la batería** (sin navegadores, sin emuladores,
  sin llamadas a la cadena).

---

## Registro de la corrida del 2026-11-18 (cambios del runner)

Defectos corregidos durante la primera corrida autorizada (estado en `06_estado_ejecucion.md`):

1. **`CSS is not defined`**: `selectorFlexible` usaba `CSS.escape` (no existe en Node) ⇒ escape manual.
2. **Handlers de indagación EIP-6963** (cartera anunciada/no anunciada, presencia de `window.ethereum`).
3. **Inyección para `inyectada-real`**: la cartera del proyecto ahora SÍ se instala (rdns nulo,
   modelo plano de `e2e-wallet-buy.mjs`).
4. **Cuentas operativas**: `cuentasOperativas()` carga `~/.config/hotel-mcp/anvil-accounts.txt`
   (las 10 cuentas con fondos del Anvil global) en vez del mnemonic clásico — hallazgo: el
   mnemonic «test…junk» NO es el de producción (sus cuentas están a 0 ETH en la cadena vigente).
5. **`wallet-option-*`**: id extraído del propio token (no de la primera comilla del paso) y paso
   compuesto «abre el menú, elige la opción y aprueba» con verificación de la opción disponible.
6. **Rendimiento**: navegador reutilizado por tipo de cartera (antes ~1 min por ejecución) y
   `goto` con `domcontentloaded` (~30 s → ~2 s).

Hallazgo dApp confirmado en la corrida (H-1): el chooser nunca ofrece `wallet-option-injected`
(auto-anuncio del conector Coinbase ya declarado oculta el respaldo inyectado,
`wallet-connectors.ts:132-141`). Los pasos esperando esa opción producen FAIL honesto con la lista
de opciones disponibles en el detalle.
