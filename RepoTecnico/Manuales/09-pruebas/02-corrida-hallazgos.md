# 09 · Pruebas — 02 · Corrida final y hallazgos de la batería de cartera

> **Corrida**: 2026-11-18 (FASE 5 autorizada en el plan maestro §6; casillas extension-chrome y
> desktop marcadas). **Completada**: 2026-11-18 17:36 (UTC-4) · **1009/1009 ejecuciones** (0
> NOT_RUN). Objetivo: la **dApp en producción (`v4-txblv-9`)** contra la cadena Anvil 31337.
> **Registros vivientes** (fuera de los manuales; prevalecen sobre esta página):
> [`06_estado_ejecucion.md`](../../../06_estado_ejecucion.md) (estado viviente) ·
> [`05_informe_anomalias.md`](../../../05_informe_anomalias.md) (informe no técnico) ·
> [`05_resultados/resultados.ndjson`](../../../RepoPrueba/05_resultados/resultados.ndjson)
> (una línea por ejecución; los `resultados.parcal-*.ndjson` son depuración y NO cuentan).

## 1. Resultado global

| Estado | Ejecuciones | Lectura honesta |
|---|---:|---|
| PASS | 0 | — |
| FAIL | **34** | **1 hallazgo real (H-1)**: 6 casos únicos (`REQ-WALLET-03_E1` y `REQ-WALLET-04_E1…E5`) expandidos a 34 ejecuciones por plataforma × cartera — ver §2 |
| BLOCKED | **960** | Dependencias **declaradas**, no fallos del sistema: builds de MetaMask/Rabby ausentes (449), Appium/AVD ausente ⇒ android entero BLOCKED (21), y ~490 que avanzaron y quedaron bloqueadas en un **paso sin handler FASE 3** del runner (firmas con aserción de recibo, WalletConnect projectId, indagaciones) — el motivo exacto está en el campo `detalle` de cada línea NDJSON |
| N/A | 15 | Server-side por diseño: la firma la hace el servidor (relayer, recepción, burner) |
| NOT_RUN | 0 | Corrida completa |

**NINGUNA transacción se firmó durante la corrida**: el runner se detiene de forma segura antes de
llegar a la firma de transacciones (los pasos sin handler FASE 4 bloquean el escenario). **Cero
mutación de cadena.**

Desglose por plataforma (recalculado del NDJSON el 2026-11-18; tabla completa por cartera en
[`06_estado_ejecucion.md`](../../../06_estado_ejecucion.md)):

| Plataforma | Total | FAIL | BLOCKED | N/A |
|---|---:|---:|---:|---:|
| extension-chrome | 476 | 17 | 457 | 2 |
| desktop | 512 | 17 | 482 | 13 |
| android | 21 | 0 | 21 | 0 |
| **Total** | **1009** | **34** | **960** | **15** |

FAIL por cartera (en ambas plataformas desktop y extension-chrome): `proyecto-dapp` 6 + 6,
`trust` 5 + 5, `phantom` 5 + 5, `injected-headless` 1 + 1 = 34.

## 2. H-1 · El selector de cartera nunca ofrece la opción inyectada — severidad MEDIA (dApp), ABIERTO

- **Qué pasó**: al abrir el menú «Conectar», solo aparecen Coinbase Wallet y WalletConnect; la
  opción de cartera **inyectada** (EIP-1193 clásico, sin anuncio EIP-6963) **nunca se muestra**,
  con o sin cartera real en el navegador (verificado en ambos casos por la batería).
- **Por qué (verificado en el código)**: el conector Coinbase **declarado por la propia web**
  se auto-anuncia por EIP-6963; `visibleWalletConnectors`
  ([`apps/web/src/lib/wallet-connectors.ts:131-141`](../../../apps/web/src/lib/wallet-connectors.ts#L131-L141))
  oculta el conector `injected` declarado cuando «ya hay carteras descubiertas», y el
  auto-anuncio de un conector ya declarado **cuenta como descubrimiento**
  (`DECLARED_IDS` incluye `injected` y `coinbaseWallet`, `wallet-connectors.ts:100`). El respaldo
  inyectado queda oculto de forma permanente, con o sin `window.ethereum`.
- **Efecto en usuarios**: quien usa MetaMask/Rabby/etc. normales conecta igualmente (se anuncian
  por EIP-6963 y aparecen con su propio identificador); el camino roto es el de **carteras
  inyectadas sin anuncio** (webviews móviles, carteras antiguas). La batería lo detectó porque su
  «cartera del entorno» es justamente de ese tipo.
- **Afecta a**: REQ-WALLET-03 (respaldo inyectado) y REQ-WALLET-04 (conexión explícita), y al
  onboarding con la cartera del entorno.
- **Evidencia**: los 34 FAIL — 6 casos únicos `REQ-WALLET-03_E1`, `REQ-WALLET-04_E1`…`_E5`
  (34 ejecuciones por expansión de plataformas y carteras); el
  `detalle` del NDJSON registra la lista de opciones disponibles en cada intento. Capturas en
  `RepoPrueba/capturas/`.
- **Recomendación**: en `visibleWalletConnectors` **no contar como «descubrimiento» el
  auto-anuncio de los conectores ya declarados** (Coinbase), para que el respaldo inyectado no
  quede oculto de por vida. Test de regresión: navegador con `window.ethereum` plano ⇒ la opción
  inyectada aparece en el selector.
- **Estado**: ABIERTO (pendiente de corrección en la dApp); figura también como pendiente abierto
  de la release en el informe de entrega
  ([`docs/INFORME-ENTREGA.md`](../../../docs/INFORME-ENTREGA.md)).## 3. H-2 · Dependencias no disponibles — severidad INFO (limitaciones declaradas, no fallos)

- **Builds descomprimidos de MetaMask/Rabby ausentes** (`E2E_METAMASK_PATH`/`E2E_RABBY_PATH`):
  449 ejecuciones BLOCKED (252 de MetaMask + 197 de Rabby). Desbloqueo: descargar los builds
  oficiales descomprimidos y re-ejecutar las celdas reales de extension-chrome.
- **Appium/AVD no instalado**: la plataforma **android** entera BLOCKED (21 ejecuciones); Chrome
  móvil no admite extensiones, su camino declarado es WalletConnect.
- **WalletConnect móvil real** fuera de alcance sin dispositivo ⇒ `@modo:simulada` documentada;
  sin `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` en el build objetivo ⇒ BLOCKED.

## 4. H-3 · Límites del runner (FASE 3) — severidad INFO

Los pasos sin handler dedicado marcan el escenario **BLOCKED** con el paso exacto en el `detalle`
del NDJSON: firmas de transacción con aserción de recibo, pluralidad de carteras anunciadas,
diálogos internos de extensiones reales, y el paso `projectId` de WalletConnect. La
infraestructura ya existe (cartera EIP-1193 con viem firma de verdad): falta el **oráculo de
pantalla** y los handlers FASE 4 para ejercitar los flujos de negocio con firma real.

## 5. Defectos del runner corregidos durante la corrida

Durante la primera pasada autorizada se depuró el runner en 6 parciales
(`resultados.parcal-1..6.ndjson`, NO cuentan). El estado viviente resume «4 defectos corregidos +
reuso de navegador»; el registro del runner
([`04_script_automatizacion/README.md`](../../../RepoPrueba/04_script_automatizacion/README.md) §
«Registro de la corrida del 2026-11-18») enumera las correcciones:

1. `CSS is not defined`: `selectorFlexible` usaba `CSS.escape` (inexistente en Node) ⇒ escape manual.
2. Handlers de indagación EIP-6963 (cartera anunciada/no anunciada, presencia de `window.ethereum`).
3. Inyección para `inyectada-real`: la cartera del proyecto ahora sí se instala (rdns nulo, modelo
   plano de `e2e-wallet-buy.mjs`).
4. **Cuentas operativas**: `cuentasOperativas()` carga `~/.config/hotel-mcp/anvil-accounts.txt`
   (las 10 cuentas con fondos del Anvil global) en vez del mnemonic clásico — hallazgo de la
   corrida: el mnemonic «test…junk» **no es el de la cadena global** (sus cuentas están a 0 ETH).
5. `wallet-option-*`: id extraído del propio token del paso y paso compuesto «abre el menú, elige
   y aprueba» con verificación de la opción disponible.
6. Rendimiento: navegador reutilizado por tipo de cartera y `goto` con `domcontentloaded`
   (~1 min → ~2 s por ejecución).

## 6. Cómo re-ejecutar la batería

1. **Marcar la casilla** de la plataforma en
   [`RepoPrueba/00_PLAN_MAESTRO.md`](../../../RepoPrueba/00_PLAN_MAESTRO.md) §6 (sin casilla, el
   runner sale con código 3; solo `--dry-run` es válido sin aprobación).
2. **Variables `E2E_*`** (todas con defecto razonable; ver
   [`04_script_automatizacion/README.md`](../../../RepoPrueba/04_script_automatizacion/README.md)):
   `E2E_RPC_URL` (Anvil global), `E2E_WEB_URL` (dApp objetivo; en la corrida vigente, producción
   `v4-txblv-9`), `E2E_PLATFORMS`, `E2E_WALLETS`, `E2E_HEADLESS`, `E2E_STEP_TIMEOUT_MS`,
   `E2E_METAMASK_PATH`/`E2E_RABBY_PATH` (para desbloquear las celdas reales).
3. **Cuentas**: el runner usa las **10 cuentas operativas** listadas en
   `~/.config/hotel-mcp/anvil-accounts.txt` (copia operativa fuera del repo, permiso 600; fuente
   `/etc/secure/anvil.env` en `vm-blockchain`); si falta, deriva del mnemonic configurado en
   `E2E_TEST_SEED_PHRASE`. **No copiar esas claves a este ni a ningún manual.**
   ⚠️ El mnemonic clásico de Anvil («test…junk») **no** sirve contra la cadena global: sus cuentas
   están a 0 ETH (verificado con `cast` el 2026-11-18). Sigue siendo válido para un **Anvil local
   de desarrollo**.
4. **Ejecutar**: `node runner.mjs` desde `RepoPrueba/04_script_automatizacion/`
   (`--only REQ-WALLET-NN`, `--limit N` para subconjuntos). Escribe NDJSON y PNGs; sale `0` sin
   FAIL, `1` con FAIL, `3` si la puerta de aprobación deniega.
5. **Regla dura — el nodo Anvil es compartido con producción**: **prohibido `anvil_reset`**; solo
   **snapshots** (`anvil_snapshot` → `anvil_revert <id>`, en ventanas acordadas) y
   **`anvil_setBalance`** (permisado por escenario, junto con `anvil_mine` y
   `anvil_setLoggingEnabled false`). Nunca mainnet ni fondos reales.

## 7. Qué esperar tras corregir H-1 y las dependencias

- Corregido H-1: los 34 FAIL pasan a PASS y el onboarding con cartera del entorno (webviews,
  carteras antiguas) recupera su camino.
- Con builds de MetaMask/Rabby: las celdas reales de extension-chrome dejan de estar BLOCKED
  (los diálogos internos de la extensión siguen necesitando su handler de página, H-3).
- Con Appium+AVD y la casilla android marcada: se desbloquea la plataforma entera vía WalletConnect.
- Con handlers FASE 4 (firma + aserción de recibo): los flujos de negocio
  (compra/reventa/subasta/check-in/burn/admin) pasan de BLOCKED a ejecutables con firma real;
  ahí empieza la verdadera validación de negocio de la batería.

---

*Volver a [09 · Pruebas](README.md) · Diseño de la batería: [01 · Batería de cartera](01-bateria-cartera.md)*
