# Propuesta de despliegue Anlu ES v2.0 — Hotel Marina del Sol

| | |
|---|---|
| **Documento** | Propuesta de despliegue v2.0 (procedimiento local Anlu ES) |
| **Fecha** | 2026-12-18 |
| **Proyecto** | `hotel-room-mcp-trazable` — Hotel Marina del Sol |
| **Proyecto GCP** | `plataforma-anlu-es` (`231532956579`) |
| **Entorno** | `vm-dev-es` (aplicación) + `vm-stateful-es` (estado) |
| **Referencias** | `/home/anlucorporationses/workspace/Procedimiento_Despliegue_Preferido_v1.0.md` · `/srv/dev/anlu/README.md` · `/srv/dev/anlu/platform.yaml` · `/home/anlucorporationses/workspace/AGENTS.md` |
| **Estado** | **Vigente y ejecutada en staging** — `hotel` desplegado en su nodo Funnel propio |
| **Clasificación** | Interna. No contiene secretos. |

> Esta propuesta **sustituye** a
> [`Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md`](../Viejo/RepoTecnico/Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md),
> basada en GitLab + pipeline central + Cloud Run/Artifact Registry. El camino v1 está desmontado.

---

## 1. Resumen ejecutivo

El hotel se despliega con la ruta única de la plataforma Anlu ES:

```bash
/srv/dev/anlu/bin/anlu-deploy up /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

- **Aplicación**: Docker Compose en `vm-dev-es` (`web`, `worker`, `mcp`, `monitor` y el sidecar
  `api`).
- **Estado**: PostgreSQL, Redis y Anvil de `vm-stateful-es` por la red interna de GCP.
- **Secretos**: Secret Manager de `plataforma-anlu-es`; el deployer los inyecta sin exponerlos.
- **Publicación**: nodo Tailscale+Funnel propio del proyecto, `hotel.tail528be9.ts.net`.
- **RPC de navegador**: nodo dedicado `rpc.tail528be9.ts.net`.
- **Sin** GitLab CI/CD, Cloud Run, Artifact Registry ni `docker push`. Los remotos de GitLab y
  GitHub se usan solo para `git push` y versionado.

**Direcciones vigentes (verificadas el 2026-12-18):**

| Servicio | URL |
|---|---|
| Web pública | **https://hotel.tail528be9.ts.net/hotel/** |
| Health de la web | https://hotel.tail528be9.ts.net/hotel/api/health |
| API pública (alias de `/hotel/api`) | **https://hotel.tail528be9.ts.net/api/** |
| Health de la API | https://hotel.tail528be9.ts.net/api/health |
| MCP público (Streamable HTTP) | **https://hotel.tail528be9.ts.net/mcp** |
| Health del MCP | https://hotel.tail528be9.ts.net/mcp/health |
| RPC Ethereum público | `https://rpc.tail528be9.ts.net/eth?api_key=<key>` |
| RPC Solana público | `https://rpc.tail528be9.ts.net/sol?api_key=<key>` |
| Health RPC | https://rpc.tail528be9.ts.net/health |

**Estado actual:** `web`, `worker`, `mcp`, `monitor` y `api` con health `ok`; base PostgreSQL
`hotel_nft` provisionada y operador `admin@hotel.es` (`DEFAULT_ADMIN_ROLE`) creado; contenedor de
borde `anlu-edge-hotel` activo; la ruta antigua `https://vm-dev-es.tail528be9.ts.net/hotel/` ya
no publica el proyecto.

**Pendiente funcional:** la base no tiene habitaciones ni noches de negocio (0/0). El catálogo se
sirve pero sin contenido hasta ejecutar la inyección controlada de datos, que el responsable
decidió no ejecutar en esta ronda.

---

## 2. Análisis detallado de la estructura actual del proyecto

### 2.1 Monorepo

```text
hotel-room-mcp-trazable/
├── apps/
│   ├── web/        Next.js 15 (App Router) · tienda, back-office, recepción y suites
│   ├── worker/     Node/tsup · indexador, colas, anclaje, quema, emails y agregados
│   ├── mcp/        Node/tsup · servidor MCP de solo lectura
│   └── monitor/    Node/tsup · sondeo de health y vigilancia de cadena/gas
├── packages/
│   ├── contracts/  Foundry · HotelNights, HotelOperations, NightAuction, Faucet
│   ├── shared/     Dominio, env, BD, Redis, ABI, auth, pases, push, deployments
│   └── config/     Presets de tsconfig, ESLint y Tailwind
├── scripts/        Operación, migraciones, E2E, backup, carga, proxy de prefijo
├── docs/           PRD, SRS, requisitos, arquitectura, operación, ADR y manuales
├── RepoTecnico/    Documentación técnica, propuestas, manuales y evidencias
├── RepoPrueba/     Batería de pruebas de cartera y resultados
├── Viejo/          Archivo histórico: documentación v1, propuestas descartadas,
│                   informes cerrados y paquetes complementarios obsoletos
├── ANLUesGCP/      Evaluación histórica del camino v1 (sustituida por esta propuesta)
├── anlu.yaml       Manifiesto de despliegue Anlu ES
├── docker-compose.yml  Compose de aplicación (sin servicios de estado)
├── Dockerfile      Imagen única del monorepo, componente por ARG APP
├── package.json    Workspace pnpm + Turborepo
└── pnpm-workspace.yaml
```

### 2.2 Componentes de aplicación

| Componente | Entrada / build | Responsabilidad | Estado en el compose |
|---|---|---|---|
| `apps/web` | Next.js (`next build` / `next start`) | Tienda pública (catálogo, compra, reventa, subastas, Mis noches, check-in), back-office, recepción, suites, terminal y ayuda; API routes; proxy RPC de servidor | Servicio `web`, público en `/hotel`; sus API routes también se publican como `/api` mediante el sidecar `api` |
| `apps/worker` | `tsup` → `dist/main.js` | Listener on-chain, colas BullMQ, agregados/histórico, anclaje de operaciones, quema programada, publicación on-chain, avisos y retención | Servicio `worker`, interno |
| `apps/mcp` | `tsup` → `dist/main.js` | Servidor MCP de solo lectura + índice de conocimiento; `/health` y `/mcp` (acepta además `POST /` como alias tras el prefijo del Funnel) | Servicio `mcp`, público en `/mcp` con allowlist de Host/Origin |
| `apps/monitor` | `tsup` → `dist/main.js` | Sondea `/health` de `worker` y `mcp`, vigila cadena y saldo de gas | Servicio `monitor`, interno |
| `packages/contracts` | Foundry | `HotelNights` (ERC-721/2981), `HotelOperations`, `NightAuction` y `Faucet`; scripts de despliegue, inyección y E2E | Desplegados en el Anvil global; no son contenedores |
| `packages/shared` | `tsup` | Contrato de dominio y utilidades compartidas: entorno validado con zod, capa PostgreSQL/migraciones, Redis, ABI, auth/TOTP/JWT, pases, push, deployments y logger | Librería del monorepo |
| `packages/config` | Presets | Configuración compartida de TypeScript, ESLint y Tailwind | Build |
| `scripts` | Node/shell | Migraciones (`run-migrations.mjs`), `anlu-prefix-proxy.mjs`, backup/DR, carga, E2E, siembra y operación | Apoyo operativo |
| `api` (sidecar) | `node:24-bookworm-slim` + `scripts/anlu-prefix-proxy.mjs` | Alias público `/api` → `http://web:3000/hotel/api` | Servicio `api`, público en `/api` |

### 2.3 Datos, cadena y configuración

- **Funciones web**: las rutas de `apps/web/src/app` incluyen la tienda, back-office (`/admin`),
  recepción, suites de personal, terminal y API routes. La autenticación de back-office/recepción
  es propia (contraseña + TOTP + JWT) y no depende del Funnel.
- **Base de datos**: PostgreSQL migrada por el worker al arrancar (`runMigrations`); el esquema
  actual tiene 61 tablas. La fuente de datos es `hotel_nft` (rol `hotel_app`) en
  `vm-stateful-es`.
- **Cola/estado**: Redis de la plataforma (`10.20.0.12:6379`); requiere autenticación.
- **Cadena**: Anvil global de la plataforma (`10.20.0.11:8545`, `chainId 31337`). El navegador usa
  el RPC público `https://rpc.tail528be9.ts.net`; el backend usa la URL interna inyectada.
- **Configuración de entorno**: cada app valida al arrancar con `@hotel/shared/env`; los secretos
  no tienen valor por defecto y el arranque falla en cerrado si faltan.

### 2.4 Contratos y registro

`packages/shared/deployments/31337.json` es el registro sincronizado del contrato. En el Anvil
global de la plataforma están desplegados:

| Contrato | Dirección | Bloque |
|---|---|---|
| `HotelNights` | `0xc4D4d1635130C094B1cdA54492dC2DABf6cED575` | 2 |
| `HotelOperations` | `0x4Dd570a369a5F5cFfD2fc598bF0a6F20dEFeBb71` | 9 |
| `NightAuction` | `0x13771DA2c4Bd488615FCBE0c27267bfae993a70a` | 12 |

No hay `Faucet` del proyecto desplegado: `NEXT_PUBLIC_FAUCET_ADDRESS` queda vacío y la UI de
faucet se oculta. El Anvil global es compartido: no se reinicia ni se resetea.

### 2.5 Artefactos de despliegue actuales

| Artefacto | Situación |
|---|---|
| `anlu.yaml` | Vigente. Declara `compose.file: docker-compose.yml`, servicios, `ports`, `public` (`web: /hotel`, `api: /api`, `mcp: /mcp`), `health`, `env`, `secrets` por nombre, base PostgreSQL y dependencia `anvil` |
| `docker-compose.yml` | Vigente tras la adaptación: `web`, `worker`, `mcp`, `monitor` y el sidecar `api`; sin PostgreSQL, Redis ni Anvil locales y sin puertos de host |
| `Dockerfile` | Vigente. Imagen única con `APP=web|worker|mcp|monitor`; `NEXT_PUBLIC_*` por build args; `NEXT_PUBLIC_BASE_PATH` para el `basePath` |
| `scripts/anlu-prefix-proxy.mjs` | Vigente. Proxy genérico de prefijo (`PROXY_PORT`, `TARGET_HOST`, `INTERNAL_PORT`, `PROXY_PREFIX`): restaura `/hotel` en la web y remapea `/api` → `/hotel/api` en el sidecar |
| `apps/web/src/lib/base-path.ts` y `public-path.ts` | Vigentes. Prefijan rutas absolutas en cliente y servidor |
| `.env.example` | Referencia de desarrollo y herramientas locales; el despliegue usa `anlu.yaml` + Secret Manager |

### 2.6 Legado v1 retirado en esta adaptación

| Elemento | Decisión |
|---|---|
| `.gitlab-ci.yml` | **Eliminado**. Contenía build de imágenes, disparo del pipeline central y gates de CI; el nuevo procedimiento no usa GitLab CI/CD |
| `infra/docker/cloudbuild.yaml` | **Eliminado**. Cloud Build/Artifact Registry no se usan |
| `.gcloudignore` | **Eliminado**. Solo aplicaba a Cloud Build |
| `docker-compose.yml` anterior | **Sustituido**. Declaraba PostgreSQL 16 + Redis 7 locales; ahora el compose es de aplicación |
| `docker-compose.anlu.yml` | **Eliminado**; su contenido es ahora el `docker-compose.yml` canónico |
| Propuesta v1.0 y manuales de operación v1 | **Marcados como históricos**; la fuente vigente es esta propuesta y el `README` |

### 2.7 Encaje con el procedimiento Anlu ES

| Requisito del procedimiento | Estado del proyecto |
|---|---|
| `anlu.yaml` en la raíz | ✅ |
| Compose solo con servicios de aplicación | ✅ `web`, `worker`, `mcp`, `monitor` y sidecar `api` |
| Sin puertos de host en el compose | ✅ Los puertos se declaran en `anlu.yaml` |
| `spec.public` con servicios públicos | ✅ `web: /hotel`, `api: /api`, `mcp: /mcp`; `worker` y `monitor` quedan internos |
| Bases y dependencias declaradas | ✅ PostgreSQL `hotel_nft`; dependencia `anvil`; Redis por secreto |
| Secretos solo por nombre | ✅ |
| Healthcheck local | ✅ Los cinco health (`web`, `worker`, `mcp`, `monitor`, `api`) devuelven `200` |
| Sin servicios de estado locales | ✅ Retirados del compose; no se levantan Postgres/Redis/Anvil locales |
| Publicación en nodo propio | ✅ `anlu-edge-hotel` → `https://hotel.tail528be9.ts.net/hotel/` |
| RPC público | ✅ `https://rpc.tail528be9.ts.net/eth` y `/sol` |
| Remotos GitLab/GitHub solo versionado | ✅ Sin CI/CD en el repo; rama de trabajo `Hotel-DSH-GCP-v4` |

---

## 3. Procedimiento vigente y evidencia en GCP

El procedimiento normativo está en `vm-dev-es` (`/srv/dev/anlu/` y
`Procedimiento_Despliegue_Preferido_v1.0.md`). GCP aporta los recursos que consume:

| Recurso GCP | Estado verificado |
|---|---|
| `vm-dev-es` / `vm-stateful-es` (GCE, `us-central1-a`) | `RUNNING` |
| Secret `anlu-project-funnel-authkey` | Creado el 2026-12-18T22:17Z; auth key reutilizable con tag `tag:server-funnel` (caduca a 90 días) |
| Secretos `hotel-*` | Presentes en Secret Manager (`hotel-jwt-secret`, `hotel-aes-secret-key`, `hotel-checkin-secret-key`, `hotel-ticket-signing-secret`, `hotel-session-secret`, `hotel-mcp-shared-secret`, claves de relayer/recepción/quema y `hotel-redis-url`) |
| Base y rol PostgreSQL del hotel | `hotel_nft` / `hotel_app` en `10.20.0.6:5432`; contraseña derivada en `anlu-local-hotel-postgres-password` |
| Nodo Funnel del proyecto | Contenedor `anlu-edge-hotel` con `tailscale/tailscale:v1.106.5`; DNS público de `hotel.tail528be9.ts.net` resuelto |
| Nodo Funnel RPC | Contenedor `anlu-edge-rpc`; `rpc.tail528be9.ts.net/health` → `200` |
| Contratos en Anvil global | `HotelNights`, `HotelOperations` y `NightAuction` con código en `10.20.0.11:8545` |

El nodo Funnel del proyecto es independiente del de `vm-dev-es`: el host raíz de `vm-dev-es`
queda solo para DSH y las rutas de proyectos ya no se publican allí.

> **Nota de acceso (2026-12-18):** se añadieron dos `grants` en la ACL de Tailscale
> (`autogroup:admin → tag:server-funnel` y `tag:server-dev → tag:server-funnel`, `tcp:443`) para
> que los dispositivos del tailnet resuelvan `hotel.tail528be9.ts.net` y
> `rpc.tail528be9.ts.net` por MagicDNS. Sin ellos, el DNS público y el Funnel respondían bien,
> pero los clientes con MagicDNS recibían `NXDOMAIN` para los nodos nuevos.

---

## 4. Arquitectura propuesta

```text
INTERNET
  │ HTTPS 443
  ├─► hotel.tail528be9.ts.net  (nodo Tailscale+Funnel propio, anlu-edge-hotel)
  │      ├─ /hotel/* ──► 127.0.0.1:4300 (web) ──► proxy :8080 ──► Next.js :3000 (basePath=/hotel)
  │      │                                                ├─ /api/rpc (server-side) ──► Anvil interno 10.20.0.11:8545
  │      │                                                ├─ /api/assistant ──► mcp:8080/mcp
  │      │                                                └─ PostgreSQL 10.20.0.6:5432 · Redis 10.20.0.12:6379
  │      ├─ /api/*   ──► 127.0.0.1:4340 (api sidecar) ──► http://web:3000/hotel/api/*
  │      └─ /mcp/*   ──► 127.0.0.1:4320 (mcp) ──► POST / como alias de /mcp · GET /health
  ├─► rpc.tail528be9.ts.net   (nodo Funnel RPC)
  │      └─ anlu-rpc-proxy 127.0.0.1:8090 ──► gateway RPC interno 10.20.0.5:8443
  └─► vm-dev-es.tail528be9.ts.net/ (solo DSH; sin rutas de proyectos)

vm-dev-es · Docker Compose (proyecto anlu-hotel)
  ├─ web      :4300→8080   (público: /hotel)
  ├─ worker   :4310→8080   (interno; indexador, colas, outbox, quema, retención)
  ├─ mcp      :4320→8080   (público: /mcp; solo lectura del contrato)
  ├─ monitor  :4330→8080   (interno; sondea worker y mcp)
  └─ api      :4340→8080   (público: /api; sidecar → web:3000/hotel/api)

vm-stateful-es (red interna GCP, 10.20.0.0/24)
  ├─ PostgreSQL 10.20.0.6:5432   (base hotel_nft, rol hotel_app)
  ├─ Redis 10.20.0.12:6379       (compartido; separación por claves)
  └─ Anvil 10.20.0.11:8545       (global de la plataforma, chainId 31337)
```

### Flujos

- **Visitante**: navegador → `https://hotel.tail528be9.ts.net/hotel/` → borde Tailscale →
  contenedor `web` → Next.js con `basePath=/hotel`.
- **Wallet**: el navegador habla con el RPC público `https://rpc.tail528be9.ts.net/eth` (con
  `api_key`), inyectado por el deployer como `NEXT_PUBLIC_RPC_URL`. El backend usa
  `EVM_RPC_URL_INTERNAL` / `RPC_URL` para las lecturas de servidor.
- **Web ↔ MCP**: servidor a servidor dentro de la red Compose (`http://mcp:8080/mcp`); además, el
  MCP se publica en `/mcp` con allowlist de `Host`/`Origin` y `POST /` como alias del endpoint
  `/mcp` (el Funnel entrega la petición sin el prefijo de montaje).
- **API pública**: `https://hotel.tail528be9.ts.net/api/*` → sidecar `api` → `web:3000/hotel/api/*`;
  aplica la misma autenticación y rate limiting que las API routes de la web.
- **Worker**: escucha eventos de Anvil, usa Redis/BullMQ y PostgreSQL; sus schedulers de quema,
  anclaje, retención y avisos no se exponen. `monitor` sondea `worker:8080/health` y
  `mcp:8080/health`.
- **Back-office y recepción**: bajo las mismas rutas de la web; la autenticación propia de la
  aplicación (contraseña + TOTP + JWT) es la única barrera, porque el Funnel no añade Basic Auth.

---

## 5. Manifiesto `anlu.yaml` vigente

```yaml
apiVersion: anlu.local/v1
kind: Project
metadata:
  name: hotel
spec:
  compose:
    file: docker-compose.yml
    services: [web, worker, mcp, monitor, api]
  ports:
    web: "4300:8080"
    worker: "4310:8080"
    mcp: "4320:8080"
    monitor: "4330:8080"
    api: "4340:8080"
  public:
    web: /hotel
    api: /api
    mcp: /mcp
  health:
    - name: web
      url: http://127.0.0.1:4300/api/health
    - name: worker
      url: http://127.0.0.1:4310/health
    - name: mcp
      url: http://127.0.0.1:4320/health
    - name: monitor
      url: http://127.0.0.1:4330/health
    - name: api
      url: http://127.0.0.1:4340/health
  env:
    CHAIN_ID: "31337"
    CONTRACT_ADDRESS: "0xc4D4d1635130C094B1cdA54492dC2DABf6cED575"
    NEXT_PUBLIC_CONTRACT_ADDRESS: "0xc4D4d1635130C094B1cdA54492dC2DABf6cED575"
    NEXT_PUBLIC_CHAIN_ID: "31337"
    NEXT_PUBLIC_DEPLOYMENT_BLOCK: "2"
    NEXT_PUBLIC_AUCTION_ADDRESS: "0x13771DA2c4Bd488615FCBE0c27267bfae993a70a"
    NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK: "12"
    NEXT_PUBLIC_BASE_PATH: "/hotel"
    NEXT_PUBLIC_SITE_URL: "https://hotel.tail528be9.ts.net/hotel"
    HOTEL_OPERATIONS_CONTRACT_ADDRESS: "0x4Dd570a369a5F5cFfD2fc598bF0a6F20dEFeBb71"
    HOTEL_OPERATIONS_DEPLOYMENT_BLOCK: "9"
    EMAIL_ENABLED: "false"
  secrets:
    SESSION_SECRET: hotel-session-secret
    REDIS_URL: hotel-redis-url
    JWT_SECRET: hotel-jwt-secret
    AES_SECRET_KEY: hotel-aes-secret-key
    CHECKIN_SECRET_KEY: hotel-checkin-secret-key
    TICKET_SIGNING_SECRET: hotel-ticket-signing-secret
    MCP_SHARED_SECRET: hotel-mcp-shared-secret
    RELAYER_WALLET_PRIVATE_KEY: hotel-relayer-private-key
    RECEPTION_WALLET_PRIVATE_KEY: hotel-reception-private-key
    BURNER_WALLET_PRIVATE_KEY: hotel-burner-private-key
    ANCHOR_RELAYER_PRIVATE_KEY: hotel-anchor-relayer-private-key
    MINTER_RELAYER_PRIVATE_KEY: hotel-minter-relayer-private-key
  databases:
    postgres:
      database: hotel_nft
      user: hotel_app
      env: DATABASE_URL
  dependencies:
    - anvil
```

Notas del manifiesto:

- `public.web: /hotel` conserva la ruta histórica del proyecto; el deployer la publica en el nodo
  propio del proyecto, no en `vm-dev-es`.
- `public.api: /api` expone un alias de la API de la web; `public.mcp: /mcp` publica el servidor
  MCP de solo lectura. `worker` y `monitor` siguen internos.
- `NEXT_PUBLIC_SITE_URL` apunta al hostname propio; `NEXT_PUBLIC_BASE_PATH` sigue en `/hotel`.
- `REDIS_URL` se toma del secreto `hotel-redis-url` porque el Redis de la plataforma exige
  autenticación y la dependencia genérica `redis` no inyecta contraseña. Mejora pendiente de
  plataforma: soportar `admin_secret`/password en `platform.yaml > services.redis`.
- `EMAIL_ENABLED=false` (D-10): sin SMTP ni avisos por correo; el worker y el monitor arrancan sin
  él.
- `docker-compose.yml` solo contiene servicios de aplicación y no declara puertos de host; los
  puertos los añade el deployer desde `spec.ports`.

---

## 6. Adaptaciones aplicadas al repositorio

| Cambio | Archivo / componente | Motivo |
|---|---|---|
| Compose canónico de aplicación | `docker-compose.yml` (contenido de `docker-compose.anlu.yml`) | Cumple el requisito de compose solo con servicios de aplicación; sin estado local |
| Manifiesto alineado | `anlu.yaml` (`compose.file: docker-compose.yml`) | El deployer usa el compose canónico |
| Eliminación de CI/CD v1 | `.gitlab-ci.yml` | El procedimiento no usa GitLab CI/CD ni pipelines de despliegue |
| Eliminación de Cloud Build | `infra/docker/cloudbuild.yaml`, `.gcloudignore` | Cloud Build/Artifact Registry no se usan |
| Gate local | `package.json` → `pnpm verify` | Sustituye al gate de CI con lint + typecheck + tests locales |
| `basePath` de Next | `apps/web/next.config.mjs`, `Dockerfile` (`NEXT_PUBLIC_BASE_PATH`) | Sirve activos y rutas bajo `/hotel` |
| Proxy de prefijo genérico | `scripts/anlu-prefix-proxy.mjs` | El Funnel entrega la petición sin el prefijo de montaje; el proxy restaura `/hotel` en `web` y remapea `/api` → `/hotel/api` en el sidecar `api` |
| Sidecar de API pública | `docker-compose.yml` (`api`) | Publica `/api` reutilizando `node:24-bookworm-slim` y el proxy; target `web:3000` |
| MCP público | `apps/mcp/src/http-server.ts` (`POST /` como alias de `/mcp`), `docker-compose.yml` (`MCP_ALLOWED_HOSTS/ORIGINS`) | El Funnel elimina `/mcp`; el allowlist limita `Host`/`Origin` al hostname público y a la red interna |
| Test del alias MCP | `apps/mcp/src/http-server.test.ts` | Garantiza que `POST /` responde como `/mcp` |
| Rutas absolutas de cliente | `apps/web/src/lib/base-path.ts` (fetch, EventSource, XHR, enlaces e imágenes) | Next no prefija las llamadas escritas a mano (`/api/...`); se corrigen en el navegador |
| Rutas absolutas de servidor | `apps/web/src/lib/public-path.ts`; ayudas, hero, habitaciones y `contentImageUrl` | Evita peticiones a la raíz del dominio que devolverían 401/404 |
| Fuentes | `apps/web/src/app/fonts.css` | Las fuentes se resuelven como activos de Next y heredan `/hotel` |
| Imágenes | `apps/web/next.config.mjs` (`images.unoptimized`) | `sharp` no está enlazado como dependencia directa en la imagen; el optimizador devolvía 400 |
| Valores vacíos | `apps/web/src/config/chain.ts` | `NEXT_PUBLIC_FAUCET_ADDRESS`/`NEXT_PUBLIC_AUCTION_ADDRESS` vacíos dejan de comportarse como direcciones válidas |
| Redirección del back-office | `apps/web/src/app/admin/page.tsx` | Respeta el `basePath` al redirigir a `/admin/dashboard` |
| URL por defecto de WalletConnect | `apps/web/src/lib/wallet-connectors.ts` | El fallback ya no apunta al host Cloud Run retirado |
| Test de versión | `apps/web/src/components/ui/version-badge.test.ts` | Comprueba que `docker-compose.yml` pasa versión/fecha, no Cloud Build |
| README y avisos documentales | `README.md`, `ENTREGA.md`, manuales de operación y `ANLUesGCP/` | Separan el procedimiento vigente del legado v1 |

No se requieren cambios en contratos ni en el esquema de datos para este despliegue.

---

## 7. Datos, contratos y secretos

### 7.1 Base de datos

- PostgreSQL de `vm-stateful-es`, base `hotel_nft`, rol `hotel_app`.
- El deployer crea/actualiza el rol y guarda la contraseña derivada en
  `anlu-local-hotel-postgres-password` (no se copia al repo ni al chat).
- Esquema: 61 tablas migradas por el worker al arrancar; **sin datos de negocio todavía**.
- Backups: los del plan de la plataforma (PostgreSQL/MongoDB/MariaDB/Redis en
  `gs://plataforma-anlu-es-backups`).

### 7.2 Secretos

Solo se referencian **nombres** de Secret Manager; los valores los resuelve el deployer:

| Variable | Secreto |
|---|---|
| `SESSION_SECRET` | `hotel-session-secret` |
| `JWT_SECRET` | `hotel-jwt-secret` |
| `AES_SECRET_KEY` | `hotel-aes-secret-key` |
| `CHECKIN_SECRET_KEY` | `hotel-checkin-secret-key` |
| `TICKET_SIGNING_SECRET` | `hotel-ticket-signing-secret` |
| `MCP_SHARED_SECRET` | `hotel-mcp-shared-secret` |
| `RELAYER_WALLET_PRIVATE_KEY` | `hotel-relayer-private-key` |
| `RECEPTION_WALLET_PRIVATE_KEY` | `hotel-reception-private-key` |
| `BURNER_WALLET_PRIVATE_KEY` | `hotel-burner-private-key` |
| `ANCHOR_RELAYER_PRIVATE_KEY` | `hotel-anchor-relayer-private-key` |
| `MINTER_RELAYER_PRIVATE_KEY` | `hotel-minter-relayer-private-key` |
| `REDIS_URL` | `hotel-redis-url` |

`DATABASE_URL` y las URLs internas de RPC/Redis no se declaran como secretos: las inyecta el
deployer desde la provisión de la base y las dependencias.

---

## 8. Procedimiento de despliegue y operación

```bash
/srv/dev/anlu/bin/anlu-deploy validate /home/anlucorporationses/workspace/hotel-room-mcp-trazable
/srv/dev/anlu/bin/anlu-deploy up       /home/anlucorporationses/workspace/hotel-room-mcp-trazable
/srv/dev/anlu/bin/anlu-deploy status   /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

El `up`:

1. Valida `anlu.yaml` y el compose.
2. Comprueba/levanta el nodo `rpc.tail528be9.ts.net` y el proxy RPC local.
3. Crea o actualiza la base/rol del proyecto y guarda la contraseña derivada.
4. Construye y levanta `web`, `worker`, `mcp`, `monitor` y el sidecar `api` con Docker Compose.
5. Espera los health declarados.
6. Crea/actualiza el nodo Funnel `hotel.tail528be9.ts.net` y publica `/hotel` (web), `/api`
   (sidecar) y `/mcp` (MCP) hacia sus puertos locales.
7. Guarda el estado en `/srv/dev/anlu/state/hotel.json`.

Operación diaria:

```bash
/srv/dev/anlu/bin/anlu-deploy logs /home/anlucorporationses/workspace/hotel-room-mcp-trazable web
/srv/dev/anlu/bin/anlu-deploy status /home/anlucorporationses/workspace/hotel-room-mcp-trazable
/srv/dev/anlu/bin/anlu-deploy down /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

`down` retira la ruta pública del nodo del proyecto, detiene los contenedores y **no** detiene el
proxy RPC de la plataforma.

---

## 9. Verificación y criterios de aceptación

### 9.1 Verificado el 2026-12-18 (estado vigente)

| Comprobación | Resultado |
|---|---|
| `https://hotel.tail528be9.ts.net/hotel/` | `200` |
| `https://hotel.tail528be9.ts.net/hotel/catalogo` | `200` |
| `https://hotel.tail528be9.ts.net/hotel/admin` | `200` |
| `https://hotel.tail528be9.ts.net/hotel/ayuda` | `200` |
| `https://hotel.tail528be9.ts.net/hotel/api/health` | `200` · `version=v0.1.3` |
| `https://hotel.tail528be9.ts.net/api/health` (alias de la API) | `200` |
| `https://hotel.tail528be9.ts.net/mcp/health` | `200` |
| `POST https://hotel.tail528be9.ts.net/mcp` con JSON inválido | `400` (endpoint MCP enroutado, no `404`) |
| `POST https://hotel.tail528be9.ts.net/mcp` con `initialize` JSON-RPC válido | `200` · servidor `hotel-nights-mcp` |
| Health local `web` (`:4300`), `worker` (`:4310`), `mcp` (`:4320`), `monitor` (`:4330`), `api` (`:4340`) | `200` en los cinco |
| `https://rpc.tail528be9.ts.net/health` | `200` |
| DNS público `hotel.tail528be9.ts.net` y `rpc.tail528be9.ts.net` | Registros A resueltos |
| MagicDNS de tailnet | Resuelve `hotel`/`rpc` a `100.104.120.92` / `100.64.183.7` tras el grant de ACL |
| Navegador real: fuentes, imágenes, enlaces y `fetch("/api/health")` | Cargados y reescritos bajo `/hotel` |
| Ruta antigua `https://vm-dev-es.tail528be9.ts.net/hotel/` | Retirada de ese nodo |
| Operador `admin@hotel.es` | `DEFAULT_ADMIN_ROLE`, activo; login + TOTP + sesión verificados por la API pública |
| Estado local `/srv/dev/anlu/state/hotel.json` | `compose_file: docker-compose.yml`, servicios `web/worker/mcp/monitor/api`, los cinco health `ok`, rutas públicas `/hotel`, `/api` y `/mcp` |

### 9.2 Gate local (sustituye al CI retirado)

```bash
pnpm verify              # lint + typecheck + tests unitarios
pnpm --filter @hotel/contracts test
```

Ejecutado el 2026-12-18: `pnpm verify` → **7/7 tareas OK** (lint, typecheck y tests; web
1292/1292). `pnpm --filter @hotel/contracts test` (Forge) en verde.

### 9.3 Criterios de aceptación para cada redeploy

1. `anlu-deploy validate` y `anlu-deploy up` terminan con `status: ok` y los cinco health en `ok`.
2. Las URLs públicas `/hotel/`, `/api/health` y `/mcp/health` responden `200`; la web devuelve la
   versión desplegada.
3. El navegador no emite peticiones a la raíz del dominio para activos o API (todo bajo `/hotel`);
   `/api` y `/mcp` están declarados en `spec.public`.
4. El RPC público devuelve `chainId 0x7a69` y el worker mantiene `lag 0`.
5. No aparecen secretos en el repositorio, en la imagen ni en la salida de `status`/`logs`.
6. `pnpm verify` y los tests de contratos pasan antes de desplegar.

---

## 10. Riesgos, limitaciones y deuda

| Riesgo / limitación | Impacto | Mitigación propuesta |
|---|---|---|
| `vm-stateful-es` no es 24×7 (decisión D-01) | Staging cae fuera de horario; producción no aprobada | Mantener staging dentro de la ventana; definir excepción 24×7 antes de producción |
| Redis compartido con otros proyectos | Aislamiento lógico, no físico | Separación de claves por proyecto; evaluar Redis dedicado en producción |
| La dependencia `redis` del deployer no inyecta contraseña | Sin el secreto `hotel-redis-url`, el worker entra en bucle `NOAUTH` | Se usa el secreto `hotel-redis-url`; corregir `platform.yaml`/deployer para soportar auth |
| Auth key de Funnel caduca a 90 días | No se pueden crear nodos nuevos tras la caducidad | Renovar `anlu-project-funnel-authkey`; los nodos existentes siguen operando |
| DNS público de nodos nuevos tarda hasta ~10 min | Ventana de indisponibilidad aparente tras el alta | Planificar el `up`; verificar DNS antes de anunciar la URL |
| Sin autenticación en el Funnel | Rutas públicas dependen de la auth de la app | Mantener back-office/recepción bajo contraseña+TOTP; MCP con allowlist de Host/Origin |
| MCP público de solo lectura | Superficie adicional sin auth de aplicación | MCP sin claves de firma; allowlist de `Host`/`Origin`; revisar rate limiting antes de producción |
| API pública `/api` | Alias expone las mismas API routes que ya sirve `/hotel/api` | Misma auth por rol/rate limiting de la app; no añade rutas nuevas |
| Base sin datos de negocio | Catálogo vacío (0 habitaciones, 0 noches) | Operador ya provisionado; inyección de datos queda pendiente de decisión |
| Correo saliente deshabilitado (D-10) | Sin avisos por email | Dejar `EMAIL_ENABLED=false`; no depende de SMTP para arrancar |
| Single host Compose | Sin HA; un fallo de `vm-dev-es` tumba la app | Staging aceptable; producción requiere diseño HA y 24×7 (fuera de esta propuesta) |
| Manuales y guías v1 | Instrucciones locales/Cloud Run ya no aplican | Avisos de histórico en los manuales de operación; migración documental pendiente |
| CI de GitLab retirado | No hay pipeline remoto de calidad | Gate local `pnpm verify` + tests de contratos antes de desplegar |

---

## 11. Decisiones tomadas y ejecución

Decisiones confirmadas por el responsable el 2026-12-18 y aplicadas:

1. **Redeploy**: ejecutado con `anlu-deploy up` sobre el manifiesto y `docker-compose.yml`
   adaptados. Resultado: 5/5 servicios con health `ok` y rutas públicas `/hotel`, `/api` y `/mcp`.
2. **Datos**: **solo operador de administración**; no se ejecutó la inyección de datos de
   demostración. Se provisionó `admin@hotel.es` (`DEFAULT_ADMIN_ROLE`). Las credenciales se
   entregaron en un archivo restringido (permisos `600`) fuera del repositorio; no figuran en
   esta propuesta ni en el chat.
3. **Exposición**: **web + API + MCP** en el nodo `hotel.tail528be9.ts.net`; `worker` y `monitor`
   permanecen internos.
4. **Alcance**: solo **staging**. La producción 24×7 no se aprobó ni se prepara en esta ronda.
5. **Legado**: CI de GitLab/Cloud Build retirado; los remotos GitLab/GitHub quedan solo para
   versionado. El gate local es `pnpm verify`.
6. **Presentación**: sin cambios; `EMAIL_ENABLED=false` y WalletConnect sin `projectId`
   configurado.

**Pendiente operativo:** inyección de datos de demostración (si se decide más adelante), rotación
de credenciales del operador y renovación de `anlu-project-funnel-authkey` antes de 90 días.

---

## Anexo A — Archivos nuevos/modificados en el repositorio

| Archivo | Tipo |
|---|---|
| `anlu.yaml` | Nuevo — manifiesto de despliegue |
| `docker-compose.yml` | Sustituido — compose de aplicación (antes estado local) |
| `scripts/anlu-prefix-proxy.mjs` | Nuevo/modificado — proxy genérico de prefijo (web y alias `/api`) |
| `apps/mcp/src/http-server.ts` | Modificado — `POST /` como alias de `/mcp` |
| `apps/mcp/src/http-server.test.ts` | Modificado — prueba del alias sin prefijo |
| `apps/web/src/lib/base-path.ts` | Nuevo — reescritura de rutas en cliente |
| `apps/web/src/lib/public-path.ts` | Nuevo — prefijo de rutas en servidor |
| `Dockerfile` | Modificado — `NEXT_PUBLIC_BASE_PATH` y comentarios |
| `apps/web/next.config.mjs` | Modificado — `basePath` e imágenes `unoptimized` |
| `apps/web/src/app/providers.tsx` | Modificado — activa el parche de rutas en cliente |
| `apps/web/src/app/fonts.css` | Modificado — fuentes relativas |
| `apps/web/src/config/chain.ts` | Modificado — direcciones vacías → `null` |
| `apps/web/src/config/version.ts` | Modificado — comentarios de artefacto |
| `apps/web/src/lib/wallet-connectors.ts` | Modificado — URL por defecto de WalletConnect |
| `apps/web/src/app/admin/page.tsx` | Modificado — redirección con `basePath` |
| Ayuda, hero, habitaciones, contenido de admin | Modificados — prefijo de imágenes/enlaces |
| `package.json` | Modificado — script `verify` |
| `apps/web/src/components/ui/version-badge.test.ts` | Modificado — gate de versión por compose |
| `.gitlab-ci.yml`, `.gcloudignore`, `infra/docker/cloudbuild.yaml` | Eliminados — legado v1 |
| `README.md` | Actualizado al procedimiento vigente |
| `Viejo/RepoTecnico/ENTREGA.md`, `ANLUesGCP/*`, manuales de operación | Avisos de histórico v1 |

## Anexo B — Comandos de verificación

```bash
curl -sS https://hotel.tail528be9.ts.net/hotel/api/health
curl -sS -o /dev/null -w '%{http_code}\n' https://hotel.tail528be9.ts.net/hotel/
curl -sS https://hotel.tail528be9.ts.net/api/health
curl -sS https://hotel.tail528be9.ts.net/mcp/health
curl -sS https://rpc.tail528be9.ts.net/health
curl -sS -X POST -H 'content-type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}' \
  "https://rpc.tail528be9.ts.net/eth?api_key=<key>"
/srv/dev/anlu/bin/anlu-deploy status /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

**Fin de la propuesta v2.0.**
