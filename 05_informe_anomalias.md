# Informe de anomalías — Batería de pruebas de cartera (FASE 5)

> **Lenguaje no técnico**: qué pasó, dónde, qué esperábamos y qué tan grave es.
> **Corrida completa**: 2026-11-18 · dApp en producción (`v4-txblv-9`) contra la cadena Anvil 31337.
> **Finalizada**: 2026-11-18 17:36 (UTC-4) · **1009/1009 ejecuciones** (0 NOT_RUN).
> Registro completo por ejecución: `05_resultados/resultados.ndjson` (los
> `resultados.parcal-*.ndjson` son histórico de depuración del runner y NO cuentan).

## 1 · Resumen

| Estado | Ejecuciones | Qué significa |
|---|---:|---|
| PASS | 0 | la prueba se comportó como se esperaba |
| FAIL | 34 | la prueba encontró un comportamiento distinto al esperado — **todos comparten el hallazgo H-1** |
| BLOCKED | 960 | no se pudo probar por falta de una dependencia (build de cartera, Appium, handler FASE 4…) — **no es un fallo del sistema** |
| N/A | 15 | no aplica por diseño (la firma la hace el servidor) |
| NOT_RUN | 0 | sin ejecutar (no aplica: corrida completa) |

## 2 · Anomalías

### H-1 · El selector de cartera nunca ofrece la opción «cartera inyectada» — severidad MEDIA (dApp)

**Qué pasó (lenguaje simple):** al abrir el menú de cartera para conectar, solo aparecen Coinbase
Wallet y WalletConnect. La opción para carteras «inyectadas» (extensión clásica que no se anuncia
por el protocolo de descubrimiento EIP-6963) **nunca se muestra**, con o sin cartera en el navegador
(verificado en los dos casos).
**Dónde:** selector de cartera de la dApp (menú «Conectar»).
**Qué esperábamos:** ver también la opción de cartera inyectada cuando el navegador tiene
`window.ethereum` y nadie más se anuncia por EIP-6963.
**Por qué pasa (verificado):** el conector Coinbase declarado por la web **se auto-anuncia** por
EIP-6963; `visibleWalletConnectors` (`apps/web/src/lib/wallet-connectors.ts:132-141`) oculta el
conector inyectado declarado cuando «ya hay carteras descubiertas», y ese auto-anuncio cuenta como
descubrimiento — así que el respaldo inyectado queda oculto de forma permanente.
**Efecto en usuarios:** un usuario con MetaMask normal SÍ puede conectar (se anuncia por EIP-6963 y
su opción aparece con su propio identificador); el camino roto es el de carteras inyectadas sin
anuncio (webviews móviles, carteras antiguas) — la batería lo detectó porque su «cartera del
entorno» es de ese tipo.
**Afecta a:** REQ-WALLET-03/04 y a los flujos que conectan con la cartera del entorno.
**Escenarios FAIL (34 ejecuciones, 6 casos únicos):**
`REQ-WALLET-03_E1`, `REQ-WALLET-04_E1`, `REQ-WALLET-04_E2`, `REQ-WALLET-04_E3`, `REQ-WALLET-04_E4`, `REQ-WALLET-04_E5`

### H-2 · Dependencias no disponibles — severidad INFO (limitaciones declaradas, no fallos)

- **Builds descomprimidos de MetaMask/Rabby ausentes** (`E2E_METAMASK_PATH`/`E2E_RABBY_PATH`):
  ejecuciones con esas carteras reales ⇒ **BLOCKED**.
- **Appium/AVD no instalado**: la plataforma **android** entera ⇒ BLOCKED (Chrome móvil no admite
  extensiones; su camino es WalletConnect).
- **WalletConnect móvil real** fuera de alcance sin dispositivo ⇒ `@modo:simulada` documentada.

### H-3 · Límites del runner (FASE 3) — severidad INFO

Los pasos sin handler dedicado (firmas de transacción con aserción de recibo, pluralidad de
carteras anunciadas, diálogo interno de extensiones reales) marcan el escenario **BLOCKED**, con el
paso exacto en el `detalle` del NDJSON. **Ninguna transacción se firmó durante la corrida** (el
runner se detiene de forma segura antes de firmar): cero mutación de cadena.

## 3 · Trazabilidad REQ ↔ resultado

Matriz de diseño: `03_features/matriz_trazabilidad.md` (44/44). Resultado por caso:
`05_resultados/resultados.ndjson`. Los 34 FAIL corresponden a los REQ de conexión inyectada
(H-1); **ningún FAIL es de lógica de negocio** (compra/reventa/subasta/check-in/burn), porque esos
flujos requieren firmar transacciones y quedaron BLOCKED por seguridad (H-3) antes de llegar a la
cadena.

## 4 · Recomendaciones priorizadas

1. **H-1 (dApp, media)**: en `visibleWalletConnectors` no contar como «descubrimiento» el
   auto-anuncio de los conectores YA DECLARADOS (Coinbase), para que el respaldo inyectado no
   quede oculto de por vida. Test de regresión: navegador con `window.ethereum` plano ⇒ la opción
   inyectada aparece.
2. Proveer los builds descomprimidos de MetaMask/Rabby (`E2E_METAMASK_PATH`/`E2E_RABBY_PATH`) y
   re-ejecutar las celdas reales de extension-chrome (hoy BLOCKED).
3. Instalar Appium + AVD y autorizar android (WalletConnect móvil).
4. Añadir los handlers FASE 4 del runner (firma de transacción + aserción de recibo) para ejercitar
   los flujos de negocio con firma real; la infraestructura ya existe (cartera EIP-1193 con viem).
