# Informe final de entrega — Hotel Marina del Sol

> **Proyecto**: `hotel-room-mcp-trazable` — plataforma de noches tokenizadas (NFT) con
> reventa, subastas, check-in anclado en cadena y back-office completo.
> **Fecha del informe**: 19 de noviembre de 2026 · **Estado**: entregado y sirviendo en producción.
> **Repositorio**: https://gitlab.com/anlucorporations/hotel-room-mcp-trazable · rama `Hotel-DSH-GCP-v3`
> · commit de referencia `0706086`. **Entorno GCP**: proyecto `plataforma-txbarlovento`
> (nº 173076294289), región `europe-west1`.

---

## 1. Datos técnicos de desarrollo y despliegue

### 1.1 Stack de desarrollo

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, Tailwind v4, wagmi/viem (EIP-6963 + WalletConnect v2 + Coinbase) |
| Backend de servicios | Node 22 (ESM, TypeScript), NestJS en `worker` (listener on-chain + correo + planificador de quema), MCP server (protocolo MCP para el asistente) |
| Contratos | Solidity + Foundry (`forge`, `cast`, `anvil`), OpenZeppelin (ERC-721 + ERC-2981, AccessControl, Pausable, EIP-1153) |
| Base de datos | PostgreSQL 18 en Docker (VM `vm-databases`); migraciones incrementales idempotentes en `packages/shared/src/db/migrator.ts` |
| Cola/estado | Redis 7 en VM dedicada (progreso del listener, dedupe de eventos) |
| IA | Asistente con motor LLM del gateway OpenCode de la plataforma (`opencode-go/claude-haiku-5-5`); Vertex (Gemini) como alternativa conmutable |
| Monorepo | pnpm 10 workspaces + Turborepo; Playwright para E2E y para la tubería de manuales/PDF |

### 1.2 Coordenadas de despliegue (verificadas hoy con `gcloud` / `cast`)

| Servicio | Revisión vigente | Imagen | URL / acceso |
|---|---|---|---|
| `hotel-mcp-web` (dApp) | `hotel-mcp-web-00021-buy` (100 %) | `web:v4-txblv-10` | https://hotel-mcp-web-szrmcf2hja-ew.a.run.app |
| `hotel-mcp-mcp` (servidor MCP) | `hotel-mcp-mcp-00006-guz` (100 %) | `mcp:v4-txblv-6` | https://hotel-mcp-mcp-szrmcf2hja-ew.a.run.app (endpoint `/mcp`) |
| `hotel-mcp-worker` (listener + correo + quema) | `hotel-mcp-worker-00025-mez` (100 %) | `worker:v4-txblv-6` | https://hotel-mcp-worker-szrmcf2hja-ew.a.run.app (interno) |
| `hotel-mcp-monitor` (worker pool, sin HTTP) | revisión `00002-xsc` | `monitor:v4-txblv-3` | pool `hotel-mcp-monitor` (sondeos REST) |
| `hotel-anvil-proxy` (RPC público) | revisión `00001-zwb` | `anvil-proxy:v1` | https://hotel-anvil-proxy-173076294289.europe-west1.run.app |
| Cuenta de servicio Cloud Run | `hotel-mcp-run@plataforma-txbarlovento.iam.gserviceaccount.com` | — | despliegues con SA de CI `ci-deployer@…` / SA DSH `sa-dsh-dev@…` |
| CI/CD | GitLab CI (`.gitlab-ci.yml`) con **Workload Identity Federation** (pool `github-pool`/`gitlab-pool`, sin claves JSON) | — | despliegue canario manual por `infra/gcp/70-deploy-apps.sh --canary` + **doble** `update-traffic --to-latest` |

### 1.3 Coordenadas de red e infraestructura

| Recurso | Dirección / acceso |
|---|---|
| Cadena — Anvil global | VM `vm-blockchain` · Tailscale `100.85.239.67:8545` · **chainId 31337** (`0x7a69`) |
| RPC interno (servicios Cloud Run) | `http://10.140.0.4:8546` (proxy en la VM, VPC `hotel-mcp-vpc` + peering `peer-plataforma`) |
| RPC público (navegador) | proxy `hotel-anvil-proxy` (↑) |
| Base de datos | VM `vm-databases` (10.140.0.2) · contenedor `hotel-postgres` (PostgreSQL 18) · puerto **5433** · BD `hotel_nft`, usuario `hotel_admin` · secreto `hotel-database-url` v2 |
| Redis | VM `hotel-mcp-redis` (10.10.0.10:6379, sin IP pública) · secreto `hotel-redis-url` |
| Gateway LLM | VM `vm-dsh-dev` (10.140.0.3:4090) · secreto `opcode-gateway-api-key` |
| Secret Manager | `hotel-database-url`, `hotel-redis-url`, `hotel-session-secret`, `hotel-jwt-secret`, `hotel-ticket-signing-secret`, `hotel-checkin-secret-key`, `hotel-aes-secret-key`, `hotel-mcp-shared-secret`, `hotel-reception-private-key`, `hotel-relayer-private-key`, `hotel-burner-private-key`, `hotel-minter-relayer-private-key`, `hotel-vapid-private-key`, `hotel-smtp-password` (Mailtrap live), `opcode-gateway-api-key` |
| Correo | Mailtrap **live** (`live.smtp.mailtrap.io:587`, usuario `api`) · push VAPID para RF-37 |

### 1.4 Contratos vigentes (verificados on-chain hoy)

| Contrato | Dirección | Bloque | Datos clave |
|---|---|---|---|
| `HotelNights` (ERC-721 + ERC-2981) | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` | 112 677 | royalty `royaltyBps()` 1000 (10 %) · `minListingPrice` 0,01 ETH · quemado ≤ 50/noches caducadas · ventana de mint hoy+1 → hoy+90 · owner/tesorero verificado abajo |
| `NightAuction` (subasta inglesa) | `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e` | 112 785 | admin `0x9423e32e…15cEF` · anti-sniping 5 min · incremento 5 % / 0,001 ETH · settle → `Sale(PRIMARY)` + NFT al ganador |
| `Faucet` (on-chain, sin HTTP) | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` | — | 30 ETH por dispensación · cooldown 86 400 s · umbral de saldo bajo 150 ETH · saldo verificado 100 ETH |

Registro de despliegue: `packages/shared/deployments/31337.json` y `packages/contracts/deployments/31337-auction.json`.

### 1.5 Releases

| Release | Fecha | Alcance |
|---|---|---|
| `v4-txblv-6` | 2026-11-16 | redespliegue general contra el Anvil global; faucet de Codecrypto retirado; BD migrada a `vm-databases`; correo live |
| `v4-txblv-7` | 2026-11-17 | asistente IA con el gateway OpenCode |
| `v4-txblv-8` | 2026-11-17 | superficie AdminLTE ampliada + 13 rutas admin en a11y |
| `v4-txblv-9` | 2026-11-18 | manuales y `/ayuda` actualizados en producción |
| `v4-txblv-10` | 2026-11-18/19 | batería 1009/1009 documentada, H-1 abierto y manuales/`/ayuda` regenerados (vigente) |

---

## 2. Estructura lógica del proyecto y flujo de trabajo

### 2.1 Monorepo

```
hotel-room-mcp-trazable/
├── apps/
│   ├── web/        dApp Next.js: catálogo, compra, reventa, subastas, mis noches,
│   │               check-in/QR, back-office AdminLTE (/admin/*), asistente IA, /ayuda
│   ├── worker/     listener on-chain (NFTSold/CheckedIn/…), consolidación de ventas,
│   │               cola de correo (Mailtrap), planificador de quema diaria, minter relayer
│   ├── mcp/        servidor MCP (protocolo MCP): todas las funciones del sistema
│   │               expuestas al asistente y a clientes MCP
│   └── monitor/    worker pool de salud (sondeos de servicios y RPC, alertas)
├── packages/
│   ├── contracts/  Solidity (HotelNights, NightAuction, Faucet) + scripts Foundry
│   └── shared/     dominio compartido: cadenas, constantes, ABI, migraciones, clientes API
├── infra/gcp/      scripts de despliegue (00-bootstrap … 70-deploy-apps, f8-*, deploy-monitor)
├── scripts/        @planta (esquema de habitaciones), e2e/pool (publicación y subastas),
│                   db/, load-tests/, design/
├── RepoTecnico/    documentación técnica (manuales, ADRs, estado del proyecto, BaseOperaciones)
└── docs/           análisis funcional (CASOS-DE-USO, SRS, PRD), manuales literales, imágenes, PDF
```

### 2.2 Flujo de trabajo (desarrollo → producción)

```mermaid
flowchart LR
  A[cambio en rama Hotel-DSH-GCP-v3] --> B[typecheck + tests pnpm turbo]
  B --> C[commit + push GitLab]
  C --> D{¿toca servicios Cloud Run?}
  D -- web --> E[f8-build-images --only=web]
  D -- worker/mcp --> F[f8-build-images --only=...]
  E --> G[70-deploy-apps --canary]
  F --> G
  G --> H[canary al 0 % + verificación /health/ready]
  H --> I[update-traffic --to-latest · 1.ª pasada]
  I --> J[update-traffic --to-latest · 2.ª pasada · 100 %]
  J --> K[registro en Viejo/RepoTecnico/estado_proyecto.md]
  K --> L[push del registro]
```

Reglas del ciclo: el contrato es **inmutable** (cambiarlo exige despliegue nuevo + `pnpm sync` del
registro); no se hace `push` sin orden explícita del responsable; el patrón de promoción canaria con
**doble** `update-traffic` es imprescindible (documentado desde `v4-txblv-6`).

### 2.3 Flujo de negocio (ciclo de vida de una noche)

```mermaid
flowchart LR
  P[Propietario publica ficha<br/>TOTP + firma EIP-191] --> M[Mint de la noche<br/>MINTER · hoy+1 → hoy+90]
  M --> V[VENTA PRIMARIA<br/>comprador firma → NFTSold]
  V --> R1[REVENTA<br/>listar → comprar con royalty 10 %]
  V --> S[SUBASTA<br/>NightAuction → settle → Sale]
  R1 --> C[CHECK-IN<br/>resguardo EIP-712 → QR → markCheckedIn]
  S --> C
  C --> O[CHECK-OUT<br/>cierre off-chain · cargos FIAT]
  O --> Q[NOCHE CADUCADA<br/>quema por BURNER<br/>burnBatch ≤ 50]
```

Estados on-chain: `DISPONIBLE → LISTADA_SECUNDARIO → EN_PODER_CLIENTE → EXPIRADA`, con check-in
irreversible y burn destructivo; el espejo en BD es `nfts.status`
(`AVAILABLE/CONFIRMING/SOLD/CHECKED_IN/BURNED`).

---

## 3. Estructura de base de datos y contratos

### 3.1 Las 13 tablas (fuente de verdad: `packages/shared/src/db/migrator.ts`)

| Grupo | Tablas | Qué guardan |
|---|---|---|
| Inventario y ventas | `nfts`, `listings`, `sale_events` | índice de noches (espejo del contrato), ofertas de reventa, ventas con royalty |
| Operadores | `admin_users`, `admin_sessions`, `mfa_recovery_codes` | hash bcrypt, semilla TOTP cifrada, refresh con rotación, códigos de rescate |
| Comunicaciones | `email_notifications`, `push_subscriptions` | cola persistente de correo (reintentos) y suscripciones push con opt-out |
| Recepción | `checkin_contingency_logs` | check-in asistido sin PII (motivo de vocabulario cerrado) |
| Worker | `worker_checkpoints`, `worker_processed_logs`, `worker_aggregate_counters`, `worker_sale_history` | progreso del listener, idempotencia por log, agregados (fila única `id=0`), ventas con marca temporal de bloque |

Puntos clave: `nfts.status` es espejo (la verdad está en la cadena); `nfts.on_chain_anchored=TRUE`
por defecto (una fila `FALSE` queda fuera del catálogo); el dashboard/histórico lee
`worker_sale_history` (bloque) y no `sale_events` (reloj de máquina, ADR-25); escritura de agregados
con `SELECT … FOR UPDATE` sobre la fila única. Backup: dumps manuales a bucket (cron pendiente).

### 3.2 Suite de contratos (Solidity, desplegada en 31337)

| Contrato | Función principal | Elementos observables |
|---|---|---|
| `HotelNights` | NFT de noches con venta primaria, reventa con royalty, check-in y quemado | `mint`/`burnExpired`/`burnBatch`/`markCheckedIn`/`setRoyaltyBps`/`pause`; eventos `Mint`, `Sale`, `Listing`, `RoyaltyPaid`, `CheckedIn`, `Burn`; roles `MINTER/RECEPTION/BURNER/PAUSER/TREASURER/DEFAULT_ADMIN` |
| `NightAuction` | subasta inglesa de noches | `bid` (incremento ≥ 5 %), anti-sniping (+5 min), `settle` (NFT + `Sale(PRIMARY)`), retiros por outbid |
| `Faucet` | grifo de ETH de prueba | `dispense()` 30 ETH, cooldown 24 h (`FaucetCooldownActive`), `lowBalance()` a 150 ETH |

Garantías: calldata **pre-verificada** en cliente y destino canónico (invariante D-07: la web solo
envía transacciones al contrato vigente del registro); royalty ERC-2981 configurable entre 0 y 20 %.

---

## 4. Cuentas principales para operar

Todas derivan del **mnemonic de la plataforma** (`/etc/secure/anvil.env` en `vm-blockchain`, copia
operativa en `~/.config/hotel-mcp/anvil-accounts.txt`, fuera del repo). 10 cuentas con ~10 000 ETH
tras el reset del 2026-11-17. **Las claves privadas y contraseñas no se incluyen en este informe**
(documento de credenciales excluido del repositorio por contener secretos).

### 4.1 Cuentas on-chain (hot-wallets del sistema)

| # | Dirección | Rol verificado on-chain (hoy) | Función | Quién la opera |
|---|---|---|---|---|
| acct0 | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | `TREASURER_ROLE` | Desplegador y **tesorería**: destinataria de los mints y de los fondos del sistema | Responsable técnico (despliegues, gobernanza, `cast`) |
| acct1 | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | `DEFAULT_ADMIN_ROLE` + `MINTER_ROLE` + `PAUSER_ROLE` | **Gobierno del contrato**: acuñar noches (relayer del worker), pausar por emergencia, revocar/conceder roles | Worker (minter relayer, `hotel-minter-relayer-private-key`) y owner del panel en el navegador |
| acct2 | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | `BURNER_ROLE` | **Quema** de noches caducadas (planificador diario 12:00 `Europe/Madrid` y botón «Quemar» del panel vía relayer) | Worker (planificador, `hotel-burner-private-key`) y operador admin (panel) |
| acct3 | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | `RECEPTION_ROLE` | **Check-in**: firma el ancla `markCheckedIn` al canjear el resguardo del huésped | Web server-side (`hotel-reception-private-key`) |
| acct4–9 | `0xf100d77F…`, `0x2AeC7ad2…`, `0xcE6E11e1…`, `0x4d847937…`, `0x63D6F5fC…`, `0x7fE1B8BB…` | — (sin roles) | **Huéspedes simulados** del pool de pruebas: compradores primarios/revendedores en los E2E y demo | Scripts del pool E2E (`scripts/e2e/pool`) |

### 4.2 Operadores del back-office (BD `admin_users`, login + TOTP)

| Cuenta | Rol en el panel | Cuenta on-chain asociada | La opera |
|---|---|---|---|
| `admin@hotel.es` | Propietario del panel (`DEFAULT_ADMIN`): publicación de fichas, finanzas, sistemas, usuarios, gobernanza | acct1 | Dirección/dueño del hotel |
| `recepcion@hotel.es` | Rol recepción: check-in/QR, panel del día, cargos, contingencias | acct3 | Personal de recepción (turnos) |

El **check-in** del huésped no pide claves a nadie: el huésped firma un resguardo EIP-712 con su
propia cartera y la web lo canjea firmando con la hot-wallet acct3. El resto de firmas de usuario
(compra, puja, publicar en reventa) se firman con la **cartera conectada del usuario** — la dApp
nunca custodia claves (verificado en la batería, REQ-WALLET-39).

---

## 5. Estructura de inyección de datos para probar la operatividad

Toda la inyección es **reproducible y controlada** (dry-run por defecto, confirmación interactiva,
nunca contra mainnet). Tres vías:

| Vía | Script | Qué inyecta |
|---|---|---|
| Planta de habitaciones | `scripts/planta.ts` (`@planta`) | Crea las **50 habitaciones vigentes** (`101–130` y `201–220`: 15 simples, 15 dobles y 20 suites) y materializa/sube la **foto** canónica de cada una vía la API de administración; nacen en `DRAFT` |
| Pool E2E (publicación) | `scripts/e2e/pool/` (`publish-pool-nights`, `publish-plan`, `publish-run`, `publish-auctions`, `create-auctions`, `verify-hotel-only-auctions`) | Publica noches por fecha (forma parte del recorrido de CU), espera el mint on-chain, crea **subastas** reales en `NightAuction`, respeta el WAF (reintento ante 429) y verifica que toda subasta apunte al hotel vigente |
| Inyección integral | `inject-data.ts` (job de Cloud Run en la VPC) | Cadena + BD de una vez: roles por hot-wallet, compradores (cuentas 4–9), reventa, check-ins firmados por acct3, operadores del back-office provisionados con TOTP |
| Utilidades | `test-sale-email.mjs` (aviso de venta), `snapshot-estado.mjs` (fotografía del estado), `cast send` / `anvil_setBalance` (financiación puntual), faucet on-chain (30 ETH/24 h) | Apoyo operativo |

**Estado vigente tras la inyección (producción, 2026-11-19)**: 50 habitaciones con foto y 50
publicaciones ancladas; **56 noches acuñadas históricas, 50 quemadas y 6 vivas `SOLD`** (sin
`AVAILABLE`), 2 operadores provisionados, cola de correo vacía (18/18 entregadas) y worker con
`lag 0`; verificación por `/api/nfts`, `ownerOf` y los contadores de `worker_aggregate_counters`.

---

## 6. Estructura de los casos de uso principales

Análisis funcional completo en [`docs/CASOS-DE-USO.md`](./docs/CASOS-DE-USO.md) (Gherkin + EARS con
oráculos testeables) y un manual por CU en `RepoTecnico/Manuales/05-casos-de-uso/` (34 CU en 9
bloques):

| Bloque | CUs | Resumen |
|---|---|---|
| 1 · Iniciación y aprovisionamiento | CU-16 roles, CU-01 acceso back-office, CU-12 royalty | altas, accesos y comisión configurable |
| 2 · Inventario | CU-02 mintear noche | acuñación en `/admin/habitacion/publicar` (acción «Acuñar») |
| 3 · Onboarding y descubrimiento | CU-17 onboarding Web3, CU-04 catálogo, CU-09 histórico, CU-08 asistente IA | conexión de cartera, exploración y ayuda conversacional |
| 4 · Ventas | CU-05 compra primaria, CU-06 listar reventa, CU-07 compra secundaria | núcleo comercial con royalty ERC-2981 |
| 5 · Postventa y observabilidad | CU-10 aviso email, CU-11 dashboard | notificaciones y métricas |
| 6 · Operación y ciclo de vida | CU-13 caducadas, CU-14 pausa, CU-15 retirar fondos | quema, emergencia y tesorería |
| 7 · Entorno de pruebas | CU-PR-01 faucet | ETH de prueba on-chain |
| 8 · Operación hotelera (v2) | CU-30 acceso owner, CU-31 panel día recepción, CU-32 buscar reserva, CU-33 check-in QR, CU-34 checkout, CU-35 cargos adicionales, CU-36 reventa huésped, CU-37 avisos reventa, CU-38 liberar habitación, CU-39 ficha detalle | recepción completa |
| 9 · Back-office y gobierno (v3) | CU-40 menú wallet, CU-41 sección sistemas, CU-42 gestión usuarios, CU-43 gobernar contrato, CU-44 finanzas retirar, CU-45 operaciones, CU-46 seguridad operador | gobernanza on-chain desde el panel |

Los **cinco flujos operativos primarios** (los que la batería de pruebas ejercita de punta a punta):
compra primaria (§2.3), reventa con royalty, subasta, check-in con resguardo + QR y quema de
caducadas. Además: asistente IA sobre el MCP (todas las funciones del sistema a través de
herramientas del protocolo MCP).

---

## 7. Estructura de la batería de pruebas y resultados

### 7.1 Estructura (`RepoPrueba/`)

| Artefacto | Contenido |
|---|---|
| `01_analisis_proyecto.md` | 24 casos de uso de interacción cartera-dApp, 11 supuestos [SUPUESTO], inventario de ~180 data-testids reales |
| `02_requisitos_ears.md` | **44 requisitos `REQ-WALLET`** (Gherkin+EARS con oráculo concreto) |
| `03_features/` | **12 ficheros .feature** · 72 escenarios declarados · **182 casos expandidos** · `matriz_trazabilidad.md` con trazabilidad **bidireccional 44/44** |
| `04_script_automatizacion/` | runner con **puerta de aprobación** (se niega a ejecutar sin casilla marcada), cartera EIP-1193 inyectable (viem), capturas PNG obligatorias por escenario, resultados NDJSON |
| `00_PLAN_MAESTRO.md` | matriz plataformas×carteras con `@modo:real/simulada`/N/A, limitaciones, riesgos y contadores vivientes |

Alcance: plataformas **extension-chrome · desktop · android** × carteras **MetaMask, Rabby,
Trust, Phantom, WalletConnect** + la dApp del proyecto como objetivo primario; cadena Anvil 31337
con el nodo **compartido con producción** (prohibido `anvil_reset`; solo snapshots y
`anvil_setBalance`).

### 7.2 Resultados de la ejecución del 2026-11-18 (FASE 5 autorizada)

Autorización registrada en `00_PLAN_MAESTRO.md` §6 (casillas **extension-chrome** y **desktop**
marcadas por orden del responsable; android sin Appium ⇒ BLOCKED declarado). Objetivo de la
corrida: la **dApp en producción** (`v4-txblv-9`, hoy `v4-txblv-10`) contra la cadena Anvil 31337 — el runner se
detiene de forma segura **antes de firmar cualquier transacción** (handlers de firma pendientes de
FASE 4 ⇒ sin mutación de cadena).

**Resultado final de la corrida (completada 2026-11-18 17:36 UTC-4, 1009/1009 ejecuciones, 0 NOT_RUN):**

| Estado | Ejecuciones | Lectura |
|---|---:|---|
| PASS | 0 | los flujos de conexión tocan el hallazgo H-1; los de negocio quedaron BLOCKED de forma segura antes de firmar |
| FAIL | 34 | **hallazgo real H-1** (ver abajo): 34 ejecuciones = 6 casos únicos (`REQ-WALLET-03_E1`, `REQ-WALLET-04_E1…E5`) del módulo de conexión inyectada |
| BLOCKED | 960 | dependencias declaradas: builds de MetaMask/Rabby ausentes, Appium ausente, handlers FASE 4 del runner pendientes |
| N/A | 15 | firma server-side por diseño |
| NOT_RUN | 0 | corrida completa |

**Hallazgo real (H-1, severidad media, dApp)**: el selector de cartera **nunca ofrece la opción de
cartera inyectada** — el conector Coinbase, ya declarado por la web, se auto-anuncia por EIP-6963 y
`visibleWalletConnectors` (`apps/web/src/lib/wallet-connectors.ts:132-141`) oculta el respaldo
inyectado al detectar "carteras descubiertas". Verificado con y sin `window.ethereum`: el chooser
solo ofrece Coinbase y WalletConnect. Un usuario con MetaMask normal conecta igualmente (por su
propio anuncio 6963); el camino roto es el de carteras inyectadas sin anuncio. Recomendación: no
contar el auto-anuncio de los conectores ya declarados como "descubrimiento".

**Hallazgo de entorno (H-2)**: el mnemonic clásico de Anvil («test…junk») **no es el de producción**
— sus cuentas tienen 0 ETH en la cadena vigente; el runner corregido carga ahora las cuentas
operativas reales desde `~/.config/hotel-mcp/anvil-accounts.txt` (fuente de verdad fuera del repo).

**Defectos corregidos del runner durante la corrida** (documentados en el historial de
`06_estado_ejecucion.md`): `CSS.escape` inexistente en Node (marcaba FAIL cada interacción),
handlers de indagación EIP-6963 ausentes, inyección no aplicada a la cartera del proyecto,
extracción errónea del id `wallet-option-*` y pasos compuestos de conexión, y navegador relanzado
por ejecución (~1 min c/u → reuso por tipo de cartera).

**Estructura de resultados**: NDJSON por ejecución
(`id, feature, escenario, wallet, plataforma, modo, estado, duracion_ms, captura, detalle`) +
captura PNG obligatoria por escenario en `RepoPrueba/capturas/` (1 009 de la corrida final, con
nombre `<ID_Gherkin>_<wallet>_<plataforma>_<fecha>_<hora>.png`). Informe de anomalías en lenguaje
no técnico: `RepoPrueba/05_informe_anomalias.md`; estado viviente: `RepoPrueba/06_estado_ejecucion.md`.

**Pruebas preexistentes del sistema** (como contexto de la entrega): 1 254 tests de la web en
verde, 5 E2E on-chain (M4–M7 y F8) con evidencia, batería de accesibilidad ampliada a ~50 rutas y
la batería de cartera de esta sección.

---

## 8. Mejoras y recomendaciones

**Prioridad alta (operación)**

1. **Backup de la BD en cron**: los dumps a bucket son manuales; programar el cron desde el
   contenedor `hotel-postgres` (el backup automático de Cloud SQL ya no aplica) — único pendiente
   del Disaster Recovery.
2. **Gobierno de roles**: consolidar el handover — `acct0` (desplegador) conserva `TREASURER` y el
   admin definitivo es `acct1`; revisar que ningún rol redundante quede en la cuenta de despliegue y
   registrar la decisión en un ADR.
3. **Saldo del faucet**: la alerta `lowBalance()` está implementada pero el saldo vigente es
   100 ETH < 150: reponerlo a >150 ETH para que la señal quede verde y la batería de faucet corra limpia.

**Prioridad media (producto y pruebas)**

4. **Completar la batería**: instalar Appium+AVD (Android), proveer builds descomprimidos de
   MetaMask/Rabby (`E2E_METAMASK_PATH`/`E2E_RABBY_PATH`) y añadir los handlers FASE 4 del runner
   (firmas de transacción y aserciones de recibo) — hoy la cobertura de firma queda BLOCKED por
   dependencia, no por defecto.
5. **Manual de subastas (CU-48)**: la ruta `/admin/subastas` existe y el código la rotula CU-48;
   escribir el manual completo y la fila en `docs/CASOS-DE-USO.md`.
6. **Verificación de dominio en Mailtrap**: `demomailtrap.co` solo entrega al dueño de la cuenta;
   verificar el dominio del hotel en Mailtrap para entregas reales a invitados.
7. **Limpieza de PDF antiguos**: retirar los PDF del split antiguo de suites (7→5) en `docs/pdf/`
   y `public/manual/` para evitar confusiones de versión.

**Prioridad media (robustez)**

8. **Duplicación de notificaciones al reiniciar el worker**: la cola es at-least-once; evaluar
   ventana de drenado o marcado previo a la salida para evitar re-encolados (ya se limpió a mano una
   vez; coste conocido en cada redeploy del worker).
9. **Automatizar el patrón canario**: el doble `update-traffic` es manual; incorporar la segunda
   pasada al script `70-deploy-apps.sh` con verificación de salud entre pasadas.
10. **Rotación y alertas de secretos**: revisar anual de claves de hot-wallets y alertas de
    `BURNER_MIN_BALANCE_NATIVE` (umbral 1 ETH) ya monitorizadas por el monitor worker pool.

**Documentación**: los manuales (técnicos, literales, `/ayuda` con 43 PDFs) quedaron actualizados a
la vigencia de esta entrega en la release `v4-txblv-10`; mantener la regla «la fuente de verdad de la
documentación es el código» y regenerar `/ayuda` con `pnpm build:manuals` tras cada cambio de manual.
