# Informe de anomalías — Batería de pruebas de cartera (FASE 5)

> **Lenguaje no técnico**: qué pasó, dónde, qué esperábamos y qué tan grave es.
> **Corrida**: 2026-11-18 · dApp en producción (`v4-txblv-9`) contra la cadena Anvil 31337.
> **Corte de este informe**: 2026-11-18 12:05 (UTC-4) — **la corrida sigue en curso** (el fichero
> `05_resultados/resultados.ndjson` es el estado viviente; el total planificado es 1009 ejecuciones).
> Los parciales `resultados.parcal-*.ndjson` son histórico de depuración del runner y NO cuentan.

## 1 · Resumen

| Estado | Ejecuciones (a corte) | Qué significa |
|---|---:|---|
| PASS | 0 | la prueba se comportó como se esperaba |
| FAIL | 12 | la prueba encontró un comportamiento distinto al esperado |
| BLOCKED | 24 | no se pudo probar por falta de una dependencia (build de cartera, Appium…) — **no es un fallo del sistema** |
| N/A | 0 | no aplica por diseño (la firma la hace el servidor, no hay cartera de navegador) |
| NOT_RUN | 973 | todavía no le tocó en la fila de ejecución (la corrida continúa) |

La corrida está ordenada por prioridad (alta primero): los primeros minutos cubren los módulos de
conexión de cartera, que son justamente donde se ha detectado el hallazgo real H-1.

## 2 · Anomalías encontradas

### H-1 · El selector de cartera nunca ofrece la opción «cartera inyectada» — severidad MEDIA (dApp)

**Qué pasó (lenguaje simple):** al abrir el menú de cartera de la web para conectar una cartera,
solo aparecen dos opciones: Coinbase Wallet y WalletConnect. La opción para carteras «inyectadas»
(en la práctica, carteras como una extensión clásica que no se anuncian por el protocolo de
descubrimiento EIP-6963) **nunca se muestra**.
**Dónde:** el selector de cartera de la portada (menú «Conectar»).
**Qué esperábamos:** ver también la opción de cartera inyectada cuando el navegador tiene
`window.ethereum` pero nadie se anuncia por EIP-6963.
**Por qué pasa (verificado):** el conector de Coinbase que la web declara por su cuenta **se
auto-anuncia** por EIP-6963; la función `visibleWalletConnectors`
(`apps/web/src/lib/wallet-connectors.ts:132-141`) oculta el conector inyectado declarado cuando
«ya hay carteras descubiertas», y el auto-anuncio de Coinbase cuenta como descubrimiento — así que
el respaldo inyectado queda oculto SIEMPRE, con o sin cartera real (probado: sin inyección, el
chooser muestra `wallet-option-coinbaseWalletSDK` y `wallet-option-walletConnect` únicamente).
**Efecto en usuarios:** un usuario con MetaMask normal SÍ puede conectar (MetaMask se anuncia por
EIP-6963 y su opción aparece con su propio identificador); el camino roto es el de carteras
inyectadas sin anuncio (algunas webviews móviles, carteras antiguas) — y la batería lo detectó
porque su «cartera del entorno» es precisamente de ese tipo.
**Afecta a:** REQ-WALLET-03/04 y a los flujos que conectan con la cartera del entorno.
**Escenarios FAIL asociados (a corte):** 12 — todos comparten este mismo paso
(«el chooser ofrece: wallet-option-coinbaseWalletSDK, wallet-option-walletConnect»).

### H-2 · Dependencias no disponibles — severidad INFO (limitaciones declaradas, no fallos)

- **Builds descomprimidos de MetaMask/Rabby ausentes** (`E2E_METAMASK_PATH`/`E2E_RABBY_PATH`):
  las ejecuciones con esas carteras reales quedan **BLOCKED** (dependencia faltante, nunca FAIL).
- **Appium/AVD no instalado**: la plataforma **android** entera queda BLOCKED (Chrome móvil no
  admite extensiones; su camino es WalletConnect y la automatización requiere Appium+AVD).
- **Dispositivo móvil real fuera de alcance**: los deep-links de cartera no son automatizables
  sin dispositivo ⇒ `@modo:simulada` documentada.

### H-3 · Límites honestos del runner (FASE 3) — severidad INFO

Los pasos sin handler dedicado (firmas de transacción con aserción de recibo, pluralidad de
carteras anunciadas a la vez, diálogo interno de extensiones reales) marcan **BLOCKED** en el paso
y el escenario queda BLOCKED — declarado en el detalle de cada ejecución del NDJSON, nunca
disfrazado de PASS ni de FAIL. El informe de la corrida completa los enumerará uno a uno.

## 3 · Trazabilidad REQ ↔ resultado (a corte)

Viva en `03_features/matriz_trazabilidad.md` (44/44 cubiertos por diseño) y resultado por caso en
`05_resultados/resultados.ndjson`. Los FAIL de este corte corresponden a los REQ de conexión
inyectada; ningún FAIL es de lógica de negocio (compra/reventa/subasta/check-in/burn), porque esos
flujos requieren firmar transacciones y el runner FASE 3 se detiene de forma segura antes de firmar
(sin handlers de recibo) — comportamiento de **seguridad**, no de fallo.

## 4 · Recomendaciones priorizadas

1. **H-1 (dApp, severidad media)**: en `visibleWalletConnectors` no contar el auto-anuncio de los
   conectores YA DECLARADOS (Coinbase) como «descubrimiento», para que el respaldo inyectado no
   quede oculto de por vida; o filtrar el anuncio cuyo rdns sea el propio de los conectores
   declarados. Test de regresión: navegador con `window.ethereum` plano ⇒ la opción inyectada
   aparece.
2. Proveer los builds descomprimidos de MetaMask y Rabby y ejecutar las celdas reales de
   extension-chrome (hoy BLOCKED por dependencia).
3. Instalar Appium + AVD y autorizar android para cubrir WalletConnect móvil.
4. Añadir los handlers FASE 4 del runner (firmas y aserción de recibo) para completar los flujos de
   negocio con firma real; la infraestructura ya está (cartera EIP-1193 que firma con viem contra
   el RPC).
