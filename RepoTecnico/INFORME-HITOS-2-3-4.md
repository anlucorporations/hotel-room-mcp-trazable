# Informe de estado actual — Hotel Marina del Sol (plataforma NFT de reservas)

> **Fecha**: 2026-11-15 · **Autor**: @asistenteProyecto · **Memoria de trabajo**: `estado_proyecto.md`
> **Fuentes verificadas** (código y mediciones, no afirmaciones): `packages/contracts/src/HotelNights.sol`,
> `apps/mcp/src/server.ts` + `tools/tools.ts`, `apps/web/src/app/**`, `apps/worker/src/**`,
> `packages/shared/src/reception/service.ts`, `RepoTecnico/ENTREGA.md`, `RepoTecnico/estado_proyecto.md`
> (registros M0–M9), `RepoTecnico/despliegue_gcp.md`, gates A5–A11 y evidencias de `evidencias/`.
> **Documento de partida**: `RepoTecnico/REQUISITOS-partida-MCC.md` (v2, 2026-06-03).
>
> **Corrección respecto al informe previo**: en el resumen ejecutivo anterior se dijo que el Hito 2
> estaba «en curso» y los Hitos 3–4 «planificados». Es **incorrecto**: los hitos 2–4 están
> **completados y verificados** (M4–M9 cerrados; proyecto entregado 2026-10-20). Este informe lo
> sustituye.

---

## 1. Resumen ejecutivo

| Ítem | Estado |
|---|---|
| Proyecto | **CERRADO — entrega 2026-10-20** (fases 1–5). Web `v81`/`v83` en producción (proyecto GCP original `hotel-mcp`). |
| Hitos 1–4 del documento de partida | **4/4 cumplidos** y con evidencia on-chain (§2). |
| Migración a `plataforma-txbarlovento` (entorno nuevo) | **Infraestructura completa** (GCP, SQL 18, Redis, secretos, WIF, proxy RPC, contrato desplegado en Anvil 31337 con bootstrap de roles). **Apps pendientes de desplegar** (worker → mcp → web → monitor) — es el paso actual, que se hace app a app. |
| Calidad entregada | 2.465 pruebas · E2E 126/126 · typecheck 6/6 · lint 0 · slither sin HIGH/CRITICAL · p95 tablero 72,6 ms · 44 manuales / 484 secciones. |

---

## 2. Cumplimiento de los Hitos 2, 3 y 4 frente a `REQUISITOS-partida-MCC.md` §6

Leyenda: ✅ cumplido y verificado · 🟢 superado (mejora sobre lo pedido) · ⚠️ desviación documentada.

### HITO 2 — Mercado secundario
**Alcance del documento**: reventa vía contrato, royalty ERC-2981 configurable, expiración + burn en lote,
pausa de emergencia + withdraw, pruebas de reentrancia y pausa (RF-07, RF-08, RF-17, RNF-10, RNF-15).

| Requisito | Evidencia verificada en el proyecto | Estado |
|---|---|---|
| RF-07 Reventa solo vía contrato, solo el propietario lista | `HotelNights.sol`: `list()`/`unlist()`/`buyResale()`/`claim()`; `_update()` sobreescrito bloquea `transferFrom` directos (`DirectTransferDisabled`). Vista `/reventa` que descarta listados que la cadena rechazaría (`listingOf.active==false`, check-in, fuera de ventana) | ✅ |
| RF-08 Royalty ERC-2981 en cada reventa; primaria sin royalty; precio > 0; configurable 0–2000 bps | `royaltyInfo()` única fuente (D-06); `setRoyaltyBps()` con `ROYALTY_ADMIN_ROLE`; valores iniciales **por tipo**: 5 % simple/doble, 10 % suite; suelo `minListingPrice` (0,01 ETH) anti-evasión (`PriceBelowMinimum`); venta primaria no paga royalty | 🟢 Mejora: royalty **por tipo de habitación e inmutable por construcción** + suelo de precio |
| RF-17 Expiración lógica + burn manual en lote | `burnExpired(uint256[])` con `burnBatchMax` acotado; noche caducada no comprable ni revendible (`computeNightState`, `NightNotResellable` tras `checkedIn`) | 🟢 Mejora: además **planificador diario automático** (M6) con lock, simulación previa y marcaje solo de lo confirmado |
| RNF-10 Sin vías de evasión on-chain | Toda transmisión exige precio > 0 y pasa por la función de venta; `transferFrom` directos y transfers a coste 0 bloqueados | ✅ |
| RNF-15 Pausa + withdraw | `pause()`/`unpause()` solo `PAUSER_ROLE`; `withdraw()` solo `TREASURER_ROLE` + `nonReentrant`; vistas reflejan `whenNotPaused` | ✅ |
| Pruebas (reentrancia, pausa) | `forge test` 20 suites / 202 pruebas verdes; E2E M4 **39/39 aserciones on-chain reales** sobre Anvil con firma (hashes documentados: mint/buy/list/unlist/relist/buyResale/claim/markCheckedIn); guardián anti-destino-legacy (7 invariantes) y test byte a byte del calldata verificado vs minado | ✅ |

**Veredicto Hito 2: CUMPLIDO Y SUPERADO.**

### HITO 3 — Capa pública + admin
**Alcance del documento**: catálogo público, filtros y buscador (ventana acotada), histórico público,
dashboard mínimo on-chain, resiliencia y observabilidad (RF-02, RF-10, RF-14, RF-15; RNF-01, 02, 11, 12, 17, 18, 19).

| Requisito | Evidencia verificada | Estado |
|---|---|---|
| RF-02 Marketplace público | Rutas públicas `/catalogo`, `/reventa`, `/historico` con i18n real ES/EN/RU (el documento dejaba i18n para Fase 2) | 🟢 |
| RF-14 Filtros y buscador, ventana acotada | `catalog-search.ts` (parse de `searchParams`), ventana de 90 días aplicada **tanto en RPC como en PostgreSQL** (paridad corregida en M4), paginación obligatoria | ✅ |
| RF-15 Histórico público de ventas, pseudónimo, sin PII | `/historico` lee `sale_events` (PostgreSQL) alimentado por el listener; sin PII on-chain (RNF-05) | ✅ |
| RF-10 Dashboard con métricas mínimas (vendido, royalties, nº vendidas, ratio ocupación) | `/admin/dashboard` con `DashboardMetrics` + recharts + **tabla accesible alternativa**; **fuente única** `/aggregates` del worker (serie mensual, desglose por tipo, ranking más revendidas calculados en SQL; `occupancyRatioPercent` con div/0 → 0) | 🟢 Mejora: gráficas + fuente única, no cálculo propio |
| RNF-01/02 Responsive y rendimiento | Gate A8 medido: p95 tablero **72,6 ms** y listados **76,5 ms** (límites 500/800); móvil-first | ✅ |
| RNF-11 Métricas verificables | Lighthouse/percentiles documentados; punto de quiebre RPC acotado | ✅ |
| RNF-12 Resiliencia | Timeout/reintento RPC con UI degradada honesta (listado vacío nunca se pasa por error); fallback de imágenes; worker idempotente at-least-once con checkpoint PostgreSQL (`applyEvent` BEGIN + FOR UPDATE + COMMIT) | ✅ |
| RNF-17 Observabilidad | Logging JSON estructurado, `/health`+`/health/ready` en web/worker/mcp, monitor vigila cadena y saldo de gas, alerta de silencio de bloques | ✅ |
| RNF-18/19 Móvil web3 + onboarding | E2E 126/126 en escritorio y móvil (wallet inyectada); flujo MetaMask guiado; `/ayuda` con 44 manuales · 484 secciones + PDF | ✅ |
| RNF-20 Accesibilidad | Guardian de paleta real (WCAG AA, contraste ≥4,5:1 medidos sobre el preset); 34 rutas con a11y en E2E; gráficas con nombre accesible + tabla de datos | 🟢 (en el documento era «objetivo razonable», aquí es gate) |

**Veredicto Hito 3: CUMPLIDO Y SUPERADO.**

### HITO 4 — Chat IA
**Alcance del documento**: MCP server del contrato (disponibilidad, NFTs por wallet, preparación de datos de
tx) + LLM con prompt acotado al dominio; el usuario firma en MetaMask; el MCP nunca custodia claves ni firma (RF-12).

| Requisito | Evidencia verificada | Estado |
|---|---|---|
| MCP server read-only | `apps/mcp`: 6 herramientas registradas en `server.ts` — `listAvailableNights`, `checkAvailability`, `getOwnedNights`, `buildPurchaseTx`, `prepareStayTx`, `searchHotelManuals`; test `read-only-guardian.test.ts` (impide escritura/firma) | ✅ |
| Datos para construir la tx, sin firmar | `buildPurchaseTx` lee precio y estado **on-chain** (no confía en el llamante) y devuelve `PurchaseTxData` sin firmar; `prepareStayTx` planifica estancias (todo-o-nada, tope 14 noches) | 🟢 Supera lo pedido (estancias completas) |
| LLM con prompt acotado al dominio | `/asistente` + `/api/assistant`: Vertex AI (gemini-2.5-flash-lite), `buildSystemPrompt` acotado, filtro anti-fuga de prompt (`redactPromptLeak`), presupuesto mensual con modo `hard` (503 al agotarse) | 🟢 |
| El usuario firma; MCP nunca custodia claves | La web firma con `useSendTransaction` + `verifiedTxRequest` (falla en cerrado si el destino no es el contrato canónico); MCP no tiene claves | ✅ |
| Mejora de trazabilidad | `searchHotelManuals` cita sección y fichero fuente de cada respuesta (RF-59) | 🟢 |

**Veredicto Hito 4: CUMPLIDO Y SUPERADO.**

### Alcance de la «Fase 2» del documento que YA está entregado (extra)
| Original (Fase 2) | Estado actual |
|---|---|
| RF-11 WalletConnect | Implementado (v3, activación por projectId, ADR-29) |
| RF-13 Subastas premium | `NightAuction.sol` + `/subastas` (C2, pull payments) |
| RF-16 Push móvil | Web Push real RFC 8291/8292 con opt-in/opt-out (M6) |
| RF-20 Check-in + identidad | Check-in **on-chain** `markCheckedIn` con resguardo QR/JWS de un solo uso, EIP-712 acotado 5 min, contingencia sin PII (M5). ⚠️ Registro de viajeros **fuera** de la plataforma (ADR-20); PMS simulado (D-13) |
| Dashboard detallado / indexador | Índice único de eventos (ADR-34) + aggregates SQL (M7) |

---

## 3. Mejoras estructurales respecto al documento de partida

| Área | Documento de partida | Proyecto actual |
|---|---|---|
| Red | «Besu privada» sin más | Besu `chainId 81234` con Anvil espejo; en el nuevo entorno, Anvil global 31337 con **proxy RPC público** (Cloud Run + VPC peering) para que el navegador del cliente alcance la cadena |
| Custodia | Wallet dedicada + multisig «en producción» | Bootstrap de roles con **revocación del desplegador** verificada con `cast`; hot-wallets dedicadas por función (recepción, burner, relayer, minter) |
| Persistencia | «Lectura directa por RPC (sin indexador)» | PostgreSQL único + listener con checkpoint, reconciliación y agregados SQL (fuente única del dashboard) |
| Acceso | «Contraseña y roles» implícito | Contraseña + **TOTP obligatorio** + JWT rotativo + blocklist en Redis; 401/403 verificados en todas las rutas admin/recepción (M3) |
| Firma | «El usuario firma en MetaMask» | **Se firma lo que se revisa, byte a byte** (`verifiedTxRequest`): un solo destino canónico, guardian anti-legacy en todo `apps/web` |
| Correo | Email al admin (best-effort) | Cola única BullMQ con consumidor, reconciliación de atascados y retención; modo sandbox Mailtrap documentado |
| Docs | Documento estático | 34 ADRs, diccionario de datos + ER + SQL sincronizados por guardianes, manuales navegables + PDF, evidencias por ciclo |

---

## 4. Desviaciones documentadas (con respecto al documento de partida)

1. **chainId**: el documento define 81234 (Besu); el despliegue en el nuevo entorno usa **31337** (Anvil global de `vm-blockchain`, decisión del responsable 2026-11-10). La app lo admite por entorno (`CHAIN_ID`), igual que el despliegue GCP original. Pendiente: redesplegar en 81234 si se conecta el Besu real.
2. **Royalty**: el documento pide «por defecto 1000 bps configurable»; el contrato aplica **5 % simple/doble y 10 % suite**, inmutables por construcción y ajustables por `ROYALTY_ADMIN` en 0–2000 (D-06/D-18). Suelo de listado 0,01 ETH añadido.
3. **Registro de viajeros (RF-20)**: fuera de la plataforma por diseño (ADR-20); PMS mock (D-13) y DPIA para la APK pendiente de aprobación.
4. **Monetización real / on-ramp**: sigue abierta (§12.1 del documento); el piloto sigue siendo pago simbólico.

---

## 5. Estado del nuevo entorno GCP `plataforma-txbarlovento` (2026-11-10)

Completado: APIs · IAM/WIF · AR · VPC+SQL (PostgreSQL 18, IP privada) · Redis 7 en VM · secretos
(DB, Redis, VAPID, wallets recepción/burner/relayer/minter) · Cloud Run SA con roles mínimos +
`aiplatform.user` · proxy RPC público · contrato `HotelNights` desplegado (bloque 112677,
`0xC28A41F6…`) con bootstrap verificado · registro `deployments/31337.json` con abiHash.

Pendiente **ahora**: despliegue de las apps una a una (worker → mcp → web → monitor) con
`70-deploy-apps.sh` adaptado (`CHAIN_ID=31337`, `NEXT_PUBLIC_RPC_URL=<proxy>`, `DATABASE_URL`/`REDIS_URL`
desde secretos), siembra de datos y verificación de `/health/ready` y E2E contra la cadena nueva.
Pendiente del entorno: SMTP real (sandbox Mailtrap por defecto) y, opcionalmente, subastas (`NightAuction`).

---

## 6. Conclusión

Los **Hitos 2, 3 y 4 están cumplidos y verificados** con evidencia on-chain, tests y gates; en los tres
casos el proyecto **supera** lo pedido por el documento de partida (royalty por tipo e inmutable,
automatismos reales, dashboard con fuente única, MCP con 6 herramientas y estancias completas,
accesibilidad medida). La documentación de partida queda obsoleta solo en dos puntos que ya están
registrados como desviaciones (chainId del espejo y custodia PMS/registro de viajeros). El trabajo
restante no es de alcance, sino de **migración de entorno**: desplegar las apps en
`plataforma-txbarlovento` y cerrar los pendientes post-entrega (drill A9, legal APK/DPIA, CI canónico,
correo en vivo).
