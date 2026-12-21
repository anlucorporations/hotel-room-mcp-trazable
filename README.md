# Hotel Marina del Sol — Plataforma NFT de Reservas

Plataforma Web3 que tokeniza cada **noche de habitación** como un NFT ERC-721 sobre la **cadena
Anvil global de Anlu ES** (`chainId 31337`): compra primaria, reventa con royalties (EIP-2981),
subastas, check-in con resguardo QR/JWS, back-office con MFA/TOTP, suites de mantenimiento y ama de
llaves, terminal con PIN, asistente IA y observabilidad con worker, monitor y MCP.

> **Estado actual:** desplegado en staging con el procedimiento local de Anlu ES en
> **https://hotel.tail528be9.ts.net/hotel/** (servicios `web`, `worker`, `mcp`, `monitor` y `api`
> sanos). API pública en `https://hotel.tail528be9.ts.net/api/` y MCP público en
> `https://hotel.tail528be9.ts.net/mcp`. La base `hotel_nft` está provisionada con el operador
> `admin@hotel.es`, todavía sin habitaciones ni noches de negocio.
>
> **Documento de referencia del despliegue:**
> [`RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md`](./RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md).
> La antigua propuesta v1.0 (GitLab → pipeline central → Cloud Run/Artifact Registry) está
> **sustituida**; ese camino se retiró.

---

## Documentación

| Documento | Descripción |
|---|---|
| [`RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md`](./RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md) | Propuesta de despliegue vigente: estructura, arquitectura, manifiesto, operación y verificación |
| [`RepoTecnico/Manuales/`](./RepoTecnico/Manuales/) | Manuales técnicos por tema |
| [`docs/Manuales/`](./docs/Manuales/) | Manuales en lenguaje llano (salida pública en `/ayuda`) |
| [`docs/`](./docs/) | PRD, SRS, requisitos, arquitectura, operación y ADR |
| [`Viejo/RepoTecnico/ENTREGA.md`](./Viejo/RepoTecnico/ENTREGA.md) | Paquete de entrega histórico (v1; incluye avisos de vigencia) |

---

## Estructura del monorepo (pnpm + Turborepo)

| Ruta | Componente | Papel |
|---|---|---|
| `apps/web` | Next.js 15 (App Router) | Tienda pública, back-office, recepción, suites, terminal, ayuda y asistente |
| `apps/worker` | Node + tsup | Listener on-chain, colas BullMQ, anclaje, quema, emails, retención y agregados |
| `apps/mcp` | Node + tsup | Servidor MCP de solo lectura (`/health`, `/mcp`) |
| `apps/monitor` | Node + tsup | Sondeo de `worker` y `mcp`, vigilancia de cadena y gas |
| `api` (sidecar) | Node + `scripts/anlu-prefix-proxy.mjs` | Alias público `/api` → `web:3000/hotel/api` |
| `packages/contracts` | Foundry | `HotelNights`, `HotelOperations`, `NightAuction`, `Faucet` y scripts de despliegue |
| `packages/shared` | TypeScript | Dominio, entorno, base de datos, Redis, ABI, auth, pases, push, deployments |
| `packages/config` | Presets | tsconfig, ESLint y Tailwind compartidos |
| `scripts/` | Node / shell | Operación, migraciones, E2E, backup, carga, datos y `anlu-prefix-proxy.mjs` |
| `docs/`, `RepoTecnico/`, `RepoPrueba/` | Documentación y evidencias | Especificaciones, manuales, propuestas y pruebas |
| `Viejo/` | Archivo histórico | Documentos v1, propuestas descartadas e informes obsoletos; ver [`README.md`](./README.md) |

Artefactos de despliegue:

- `anlu.yaml` — manifiesto del proyecto para `anlu-deploy` (servicios, puertos, `public`, health,
  secretos por nombre, base de datos y dependencias).
- `docker-compose.yml` — **solo servicios de aplicación** (`web`, `worker`, `mcp`, `monitor`, `api`); sin
  PostgreSQL, Redis ni Anvil locales. Los puertos de host se declaran en `anlu.yaml`.
- `Dockerfile` — imagen única del monorepo; el componente se elige con `APP=web|worker|mcp|monitor`.

---

## Requisitos

- **Node.js** ≥ 24 · **pnpm** 10.32.1
- **Docker** para construir/ejecutar el compose local de la plataforma
- **Foundry** (`forge`, `cast`) solo para compilar, probar o desplegar contratos

No se levantan PostgreSQL, Redis ni Anvil locales: el despliegue usa los servicios de
`vm-stateful-es` por la red interna de GCP.

---

## Despliegue en Anlu ES

Ruta única:

```bash
/srv/dev/anlu/bin/anlu-deploy validate /home/anlucorporationses/workspace/hotel-room-mcp-trazable
/srv/dev/anlu/bin/anlu-deploy up       /home/anlucorporationses/workspace/hotel-room-mcp-trazable
/srv/dev/anlu/bin/anlu-deploy status   /home/anlucorporationses/workspace/hotel-room-mcp-trazable
/srv/dev/anlu/bin/anlu-deploy logs     /home/anlucorporationses/workspace/hotel-room-mcp-trazable web
/srv/dev/anlu/bin/anlu-deploy down     /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

- El deployer lee `anlu.yaml` y `docker-compose.yml`, resuelve secretos desde Secret Manager
  (`plataforma-anlu-es`) y provisiona la base/rol del proyecto.
- Publica el proyecto en su propio nodo Tailscale+Funnel: **https://hotel.tail528be9.ts.net/hotel/**.
- Publica también la API como **https://hotel.tail528be9.ts.net/api/** (alias de `/hotel/api`) y el
  MCP de solo lectura como **https://hotel.tail528be9.ts.net/mcp**.
- RPC públicos de la plataforma: `https://rpc.tail528be9.ts.net/eth` y `/sol` (el deployer los
  inyecta como `NEXT_PUBLIC_RPC_URL`).
- **No se usa** GitLab CI/CD, Cloud Run, Artifact Registry ni `docker push`. Los remotos de GitLab y
  GitHub quedan solo para versionado.

Servicios y puertos (mapeados por el deployer):

| Servicio | Puerto local | Health | Público |
|---|---:|---|---|
| `web` | `4300` | `/api/health` | `/hotel` |
| `worker` | `4310` | `/health` | no |
| `mcp` | `4320` | `/health` | `/mcp` |
| `monitor` | `4330` | `/health` | no |
| `api` | `4340` | `/health` | `/api` |

---

## Desarrollo y verificación

```bash
pnpm install                 # dependencias del workspace
pnpm verify                  # lint + typecheck + tests unitarios (equivalente local del gate)
pnpm build                   # build del workspace
pnpm --filter @hotel/contracts test    # tests Foundry
pnpm --filter @hotel/web test:e2e      # E2E Playwright (requiere entorno)
```

Para desarrollo con variables de entorno, `.env.example` sigue siendo la referencia local; en
Anlu ES la configuración de despliegue vive en `anlu.yaml` y los secretos en Secret Manager.

---

## Contratos

La cadena vigente es el Anvil global de la plataforma (`chainId 31337`). El registro de direcciones
sincronizado es `packages/shared/deployments/31337.json`.

| Contrato | Dirección | Bloque |
|---|---|---|
| `HotelNights` | `0xc4D4d1635130C094B1cdA54492dC2DABf6cED575` | 2 |
| `HotelOperations` | `0x4Dd570a369a5F5cFfD2fc598bF0a6F20dEFeBb71` | 9 |
| `NightAuction` | `0x13771DA2c4Bd488615FCBE0c27267bfae993a70a` | 12 |

No se reinicia ni se resetea el Anvil global; los cambios de contrato se redespliegan y se
sincroniza el registro con `pnpm --filter @hotel/contracts sync`.

---

## Legado v1

El camino de despliegue v1 (GitLab CI/CD → pipeline central → Cloud Run/Artifact Registry) fue
retirado. Se eliminaron `.gitlab-ci.yml`, `infra/docker/cloudbuild.yaml` y `.gcloudignore`; los
documentos y evidencias anteriores (incluida la propuesta v1.0 y los manuales de operación v1) se
conservan como histórico y no son la vía de despliegue.
