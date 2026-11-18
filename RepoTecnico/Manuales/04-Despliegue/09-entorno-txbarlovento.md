# 04 · Despliegue — 09 · Entorno GCP `plataforma-txbarlovento`

> **Proyecto**: `hotel-room-mcp-trazable` · **Entorno**: GCP `plataforma-txbarlovento`
> (nº `173076294289`, región `europe-west1`, sin organización padre, facturación
> `01E9E1-5892F8-EC5643`, cuenta de responsable `txbarlovento@gmail.com`).
> **Fecha**: 2026-11-12 (creación) · **Release vigente**: `v4-txblv-9` (2026-11-18) · **Estado**: completo y operativo.
>
> **Release vigente v4-txblv-9** (fuente:
> [`estado_proyecto.md`](../../estado_proyecto.md) § «2026-11-18 — Publicación de los manuales en
> producción»; verificación de revisiones con `gcloud run services describe` el 2026-11-18):
>
> | Componente | Servicio / revisión | Imagen | Tráfico |
> |---|---|---|---|
> | web | `hotel-mcp-web-00019-jem` | `web:v4-txblv-9` (manuales y `/ayuda` actualizados en producción) | **100 %** |
> | worker | `hotel-mcp-worker-00025-mez` | `worker:v4-txblv-6` | **100 %** |
> | mcp | `hotel-mcp-mcp-00006-guz` | `mcp:v4-txblv-6` | **100 %** |
> | monitor | `hotel-mcp-monitor-00002-xsc` | `monitor:v4-txblv-3` (worker pool, sin HTTP) | — |
>
> Rollback de la web: revisión anterior `hotel-mcp-web-00017-loh` (`v4-txblv-8`). Histórico de
> releases: `v1-txblv` … `v4-txblv-8` (`v4-txblv-8` fue la primera con las 13 rutas admin nuevas
> en `e2e/a11y.spec.ts`); el despliegue de `v4-txblv-9` fue **solo web** (commit `06e2033`,
> Cloud Build `5d672031`, promoción con doble `update-traffic --to-latest`).>
> El despliegue canónico es **canario** (`70-deploy-apps.sh --canary`, revisión sin tráfico con
> etiqueta `canary`) + promoción con **DOBLE**
> `gcloud run services update-traffic <servicio> --region=europe-west1 --to-latest` (patrón
> imprescindible: un solo `update-traffic` ha dejado revisiones sin servir). Rollback: revisión
> anterior de cada servicio. La BD ya **NO** es Cloud SQL: PostgreSQL 18 en Docker en `vm-databases`
> (2026-11-16). El asistente IA vigente es **opencode** (Vertex queda como alternativa).
>
> Este manual describe el NUEVO entorno de producción, migrado desde el proyecto original
> `hotel-mcp` porque este quedó inaccesible desde el entorno de trabajo
> ([`estado_proyecto.md`](../../estado_proyecto.md) § «2026-11-10 — Nuevo entorno GCP»).
> El entorno original está documentado en [`../despliegue_gcp.md`](../../despliegue_gcp.md)
> (raíz de `RepoTecnico/`); al final del manual hay una tabla comparativa entre ambos.
> **Regla de seguridad**: aquí se nombran los secretos de Secret Manager, jamás su contenido.

---

## Tema 1 — Arquitectura del entorno

### Sección 1.1 — Visión general

#### Sub-sección 1.1.1 — Qué corre en cada plano

| Plano | Componente | Dónde |
|---|---|---|
| Edge público | `hotel-mcp-web`, `hotel-mcp-mcp`, `hotel-anvil-proxy` | Cloud Run `europe-west1` |
| Proceso interno | `hotel-mcp-worker` (HTTP interno para `/health`) | Cloud Run `europe-west1` |
| Vigilancia | Worker pool `hotel-mcp-monitor` (sin HTTP) | Cloud Run v2 worker pool |
| Base de datos | **PostgreSQL 18 en Docker** (`hotel-postgres`) en VM `vm-databases` (10.140.0.2:**5433**) | VPC `plataforma-vpc` + peering `peer-plataforma` (Cloud SQL **retirada** el 2026-11-16) |
| Caché/sesiones | Redis 7.0.15 en VM `hotel-mcp-redis` (10.10.0.10) | VPC `hotel-mcp-vpc` |
| Cadena | Anvil (**chainId 31337**) en VM externa `vm-blockchain` (Tailscale 100.85.239.67:8545); proxy interno `10.140.0.4:8546` y proxy público `hotel-anvil-proxy` | Tailscale + proxy TCP |
| Registro | Artifact Registry `europe-west1-docker.pkg.dev/plataforma-txbarlovento/hotel-mcp` | — |
| Secretos | Secret Manager (prefijo `hotel-`) | — |

#### Sub-sección 1.1.2 — Por qué existe este entorno

El proyecto original `hotel-mcp` no era accesible desde el entorno de trabajo, así que el
responsable pidió migrar la plataforma a un proyecto propio. Se reutilizaron los scripts
idempotentes de `infra/gcp/` con variables sobreescritas; el script `00-bootstrap-project.sh`
se saltó porque el proyecto ya existía con facturación vinculada.

### Sección 1.2 — Cloud Run: servicios y revisiones vigentes

#### Sub-sección 1.2.1 — Servicios, URLs y salud

Estado a 2026-11-11 (release `v1-txblv`), fuente:
[`estado_proyecto.md`](../../estado_proyecto.md) § «2026-11-11 — Aplicaciones desplegadas»
(**histórico**; la revisión vigente de cada servicio está en la tabla de la cabecera):

| Servicio | Revisión | URL | Salud |
|---|---|---|---|
| worker | `hotel-mcp-worker-00004-5vg` (SMTP live) | `https://hotel-mcp-worker-173076294289.europe-west1.run.app` | `ok` · lag 0 · `emailDegraded=false` |
| mcp | `hotel-mcp-mcp-00001` | `https://hotel-mcp-mcp-173076294289.europe-west1.run.app` | `ok` · RPC al día |
| web | `hotel-mcp-web-00001-rhl` | `https://hotel-mcp-web-173076294289.europe-west1.run.app` | `READY` (postgres/redis/RPC UP) |
| proxy RPC | `hotel-anvil-proxy` | `https://hotel-anvil-proxy-173076294289.europe-west1.run.app` | chainId 31337 · bloques avanzando |

#### Sub-sección 1.2.2 — Configuración de red de los servicios

Todos los servicios de aplicación se despliegan con Direct VPC egress restringido a rangos
privados (`--network=hotel-mcp-vpc --subnet=hotel-mcp-euw1 --vpc-egress=private-ranges-only`),
patrón que fija `infra/gcp/70-deploy-apps.sh:100-107` (worker), `:121-130` (mcp) y
`:136-153` (web). Escalado: worker `min=1 max=1` sin CPU throttling (siempre índice), mcp
`min=0 max=2`, web `min=0 max=3` con 1 vCPU/1 GiB.

#### Sub-sección 1.2.3 — Revisiones y regla de retirada

Cada despliegue crea una revisión nueva. La regla operativa aprendida en el entorno original
se mantiene: **al promover una revisión estable, eliminar la anterior** (evita acumulación y
ambigüedad de tráfico). Las revisiones retiradas del entorno original ejemplifican el patrón.

### Sección 1.3 — Red: VPC, peering y PSA

#### Sub-sección 1.3.1 — VPC `hotel-mcp-vpc` y subred

La crea `infra/gcp/40-cloud-sql.sh:34-42` en modo custom: VPC `hotel-mcp-vpc` con subred
regional `hotel-mcp-euw1` (`10.10.0.0/24`, con Private Google Access). En ella viven la VM de
Redis (10.10.0.10), el egress de Cloud Run y el destino del peering.

#### Sub-sección 1.3.2 — Peering con `plataforma-vpc` y acceso a la cadena

El peering `hotel-mcp-vpc ↔ plataforma-vpc` es lo que permite a Cloud Run alcanzar, por red
privada, la cadena (Anvil en `vm-blockchain`) y los servicios privados. Se creó junto con:

- Proxy TCP `hotel-anvil-proxy.service` en `vm-blockchain`: escucha `0.0.0.0:8546` y
  reenvía a `100.85.239.67:8545` (Anvil solo escucha en la interfaz Tailscale). Systemd
  independiente: no toca el Anvil ni su estado.
- Firewall GCP `allow-anvil-proxy` en `plataforma-vpc`: tcp:8546 desde `10.10.0.0/24` hacia
  el tag de red `anvil-proxy`, más regla ufw en `vm-blockchain` (el host tenía política DROP).

#### Sub-sección 1.3.3 — Private Service Access (Cloud SQL) — **HISTÓRICO, retirado**

`infra/gcp/40-cloud-sql.sh:44-58` reserva el rango global `hotel-mcp-psa` (`VPC_PEERING`,
/16) y conecta el peering de `servicenetworking.googleapis.com`. **Lección operativa** (que
sigue siendo cierta como patrón): el peering de servicios (PSA) NO es transitivo desde otra
VPC, ni siquiera tras el peering con `plataforma-vpc`. **Estado**: desde el 2026-11-16 la BD
ya no vive en Cloud SQL (ver §1.4); la PSA queda citada solo como historia de la migración.

### Sección 1.4 — Base de datos: de Cloud SQL a PostgreSQL 18 en Docker (vm-databases)

#### Sub-sección 1.4.1 — Vigente: `hotel-postgres` en `vm-databases`

Desde el 2026-11-16 la BD **ya NO es Cloud SQL**; vive en la VM `vm-databases`
(10.140.0.2, VPC `plataforma-vpc`) en un contenedor Docker dedicado (fuente:
[`estado_proyecto.md`](../../estado_proyecto.md) § 2026-11-16 contin. 7):

| Elemento | Valor |
|---|---|
| Contenedor | `hotel-postgres` (imagen `postgres:18`, `--restart unless-stopped`, volumen `hotel-pgdata`) |
| Puerto | **`10.140.0.2:5433`** (el `:5432` de la VM lo ocupa otro PostgreSQL compartido) |
| BD / usuario | `hotel_nft` / `hotel_admin` (misma contraseña del secreto `hotel-database-url` v2) |
| Extensión | `pgcrypto` instalada por superusuario (requisito del migrador) |
| Ruta desde Cloud Run | egress directo en `hotel-mcp-vpc` → peering `peer-plataforma` → firewall `allow-hotel-pg-5433` (tcp:5433 desde `10.10.0.0/24`, tag `hotel-db`) |
| Secreto | `hotel-database-url` v2 = `postgresql://hotel_admin:…@10.140.0.2:5433/hotel_nft` |

**Operación por SSH**: `sudo docker exec hotel-postgres psql -U hotel_admin -d hotel_nft …`
(la vía correcta; el secreto `hotel-db-password` no autentica contra el contenedor desde un
job externo). Los objetos de `public` deben ser owned por `hotel_admin` (PG 42501 resuelto
tras la migración). **Backup**: dumps manuales hacia bucket; **cron pendiente de confirmar**
(el backup automático de Cloud SQL ya no aplica).

#### Sub-sección 1.4.2 — HISTÓRICO: instancia Cloud SQL `hotel-mcp-pg`

Creada por `infra/gcp/40-cloud-sql.sh:60-72`: `hotel-mcp-pg`, **PostgreSQL 18**
(`GCP_SQL_VERSION=POSTGRES_18` en el entorno nuevo; el script usa `POSTGRES_16` por defecto),
`db-f1-micro` ENTERPRISE zonal, 10 GB HDD, sin IP pública (`--no-assign-ip`), red
`hotel-mcp-vpc`. IP privada `10.223.0.3` (rango PSA). Base `hotel_nft`, usuario
`hotel_admin`. **Retirada como BD vigente el 2026-11-16** (migración vía `gcloud sql export`
a bucket + restore en el contenedor).

### Sección 1.5 — Redis en VM privada

#### Sub-sección 1.5.1 — VM y exposición

VM `hotel-mcp-redis` (e2-small, IP interna `10.10.0.10`, sin IP pública, salida por NAT
`hotel-mcp-router`/`hotel-mcp-nat`), Redis 7.0.15 con `requirepass`, firewall tcp:6379 SOLO
desde la subred `10.10.0.0/24`. SSH de operación por IAP. La URL completa vive en el secreto
`hotel-redis-url` (montado como `REDIS_URL`).

#### Sub-sección 1.5.2 — Incidencia del bind

Redis venía con `bind 127.0.0.1` por defecto y los servicios recibían `ECONNREFUSED`. Se
corrigió a `bind 0.0.0.0` en `/etc/redis/redis.conf` manteniendo `requirepass` intacto: la
única exposición real es la subred privada (Tema 6, §6.2).

### Sección 1.6 — Cadena: Anvil `vm-blockchain` (31337) y proxy público

#### Sub-sección 1.6.1 — Decisiones y desviación admitida

El responsable decidió reutilizar el Anvil global de `vm-blockchain` con `chainId 31337`
(mnemonic propio en `/etc/secure/anvil.env`, systemd `anvil.service`). La app admite el
chainId por entorno (`CHAIN_ID=31337`), igual que el despliegue GCP original. Desde la
release `v4-txblv-6` (commit `ca31733`) el código **solo** usa `anvilChain` (31337,
`packages/shared/src/network.ts:28`): la red Besu de Codecrypto (`81234`, `besuChain` y las
constantes `BESU_*`) quedó **retirada** del código y de la operación — queda citada solo
como historia.

#### Sub-sección 1.6.2 — Contratos desplegados

Registro de despliegue: `packages/shared/deployments/31337.json` (y
`packages/contracts/deployments/31337-auction.json` para la subasta):

| Elemento | Valor |
|---|---|
| `HotelNights` | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` · bloque `112677` |
| `NightAuction` | `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e` · bloque `112785` |
| Faucet (contrato on-chain) | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` (100 ETH; **no existe faucet HTTP**: el cliente de `faucet.codecrypto.academy` se borró en `v4-txblv-6` y el ETH de prueba lo pone este contrato, `cast send` con una clave del pool o `anvil_setBalance`) |
| abiHash | `0x17ba1919…dfd6e2` (recalculado con el método de `sync-deployment.ts`) |
| Tesorería / desplegador | acct0 (`0xb4eC…200DF`; revocado como DEFAULT_ADMIN tras el deploy) |
| Admin/Minter/Pauser/Treasurer/Royalty | acct1 `0x9423…5cEF` |
| BURNER_ROLE (post-deploy) | acct2 `0x89Dd…4eBe` |
| RECEPTION_ROLE | acct3 `0xc4d4…dFB41` |

Cuentas derivadas del mnemonic del Anvil; claves en `~/.config/hotel-mcp/anvil-accounts.txt`
(600, fuera del repo).

#### Sub-sección 1.6.3 — Diseño del proxy RPC público (`infra/docker/anvil-proxy/`)

El navegador del cliente no puede llegar a la red privada, así que el `NEXT_PUBLIC_RPC_URL`
de la web es una URL HTTPS pública que termina en el Anvil interno. La pieza es un nginx
puente en Cloud Run (`hotel-anvil-proxy`), desplegado con Direct VPC egress:

- **Dockerfile** (`infra/docker/anvil-proxy/Dockerfile`): `nginx:1.27-alpine` con la
  plantilla copiada a `/etc/nginx/templates/` (envsubst del nginx oficial).
- **Configuración** (`default.conf.template`): escucha en `${PORT}` (inyectado por Cloud
  Run), `server_tokens off`, y un único `location /` que hace `proxy_pass
  http://10.140.0.4:8546` (el proxy TCP de `vm-blockchain`, alcanzable vía peering) con
  `proxy_http_version 1.1`, `Host $host`, `Connection ""` (keep-alive limpio),
  `proxy_read_timeout 60s`, `proxy_connect_timeout 5s`.
- **Build** (`cloudbuild.yaml`): un paso `docker build -f infra/docker/anvil-proxy/Dockerfile`
  y push de `$_IMAGE` (`anvil-proxy:v1`).

Flujo completo: navegador → Cloud Run `hotel-anvil-proxy` (HTTPS) → peering → proxy TCP en
`vm-blockchain` (:8546) → Anvil (:8545, interfaz Tailscale). Verificado: `chainId` 31337 y
número de bloque avanzando.

### Sección 1.7 — Artifact Registry y Secret Manager

#### Sub-sección 1.7.1 — Artifact Registry

`infra/gcp/30-artifact-registry.sh` crea el repositorio Docker `hotel-mcp` en la región:
`europe-west1-docker.pkg.dev/plataforma-txbarlovento/hotel-mcp`. Las cuatro imágenes de cada
release viven ahí con el tag de release (histórico `v1-txblv`; **vigente** `v4-txblv-9` en web y
`v4-txblv-6` en worker, mcp y monitor).

#### Sub-sección 1.7.2 — Secretos reales del proyecto

Creados por el script 50 más los añadidos durante el ciclo (nombres solamente; el contenido
nunca sale de Secret Manager):

| Secreto | Para qué |
|---|---|
| `hotel-db-password` | Contraseña de la BD de proyecto (la genera el script 40; desde 2026-11-16 valida contra `hotel-postgres` en `vm-databases`) |
| `hotel-database-url` | DSN privado completo (`DATABASE_URL`) |
| `hotel-redis-url` | URL de Redis con contraseña (`REDIS_URL`) |
| `hotel-session-secret` | Sesiones web |
| `hotel-jwt-secret` | Tokens JWT |
| `hotel-ticket-signing-secret` | Firma de resguardos |
| `hotel-checkin-secret-key` | Clave de check-in |
| `hotel-aes-secret-key` | Cifrado de credenciales MFA/TOTP (exigido fail-fast) |
| `hotel-vapid-private-key` | Web Push (par P-256 nuevo; pública en `~/.config/hotel-mcp/vapid-public.txt`) |
| `hotel-reception-private-key` | Hot-wallet de recepción (acct3, check-in) |
| `hotel-burner-private-key` | Quema programada (acct2) |
| `hotel-relayer-private-key` | Quema manual del panel (acct2) |
| `hotel-minter-relayer-private-key` | Relayer de minteo (acct1) |
| `hotel-mcp-shared-secret` | Autenticación web → MCP (Bearer; generado por el script de despliegue, `70-deploy-apps.sh:61-65`) |
| `hotel-smtp-password` | Token SMTP de Mailtrap Sending (modo live) |

Regla del script 50 (`infra/gcp/50-secrets.sh:23-34`): si el secreto existe NO se rota
(idempotente y no destructivo); la rotación es manual con
`gcloud secrets versions add <nombre> --data-file=-`.

### Sección 1.8 — IAM: cuentas de servicio y WIF

#### Sub-sección 1.8.1 — `hotel-mcp-run` (ejecución)

Identidad de todos los servicios de Cloud Run. Roles base del script 20
(`infra/gcp/20-iam-and-wif.sh:62-66`): `roles/cloudsql.client`,
`roles/secretmanager.secretAccessor`, `roles/logging.logWriter`,
`roles/monitoring.metricWriter`. Roles extra añadidos en este proyecto: `roles/aiplatform.user` (solo para la **alternativa**
Vertex del asistente IA; el proveedor **vigente es opencode** y no usa este rol) y
`roles/compute.networkUser` (Direct VPC egress).

#### Sub-sección 1.8.2 — `ci-deployer` (CI/CD)

Identidad de los pipelines. Roles (`infra/gcp/20-iam-and-wif.sh:55-61`):
`artifactregistry.writer`, `run.admin`, `cloudsql.client`, `iam.serviceAccountUser`,
`logging.logWriter`, `monitoring.metricWriter`, `secretmanager.secretAccessor`.

#### Sub-sección 1.8.3 — Workload Identity Federation (sin claves JSON)

La organización prohíbe claves de cuenta de servicio, así que la CI se autentica por OIDC:
pools `github-pool` y `gitlab-pool` con providers condicionados al repo
`anlucorporations/hotel-room-mcp-trazable`, enlazados a `ci-deployer` con
`roles/iam.workloadIdentityUser` (`infra/gcp/20-iam-and-wif.sh:114-122`).

---

## Tema 2 — Despliegue paso a paso

### Sección 2.1 — Bootstrap de la plataforma (scripts 10–60)

#### Sub-sección 2.1.1 — Overrides de entorno

Todos los scripts hacen `source infra/gcp/gcp-env.sh` y aceptan overrides por variables de
entorno exportadas antes de ejecutarlos (`infra/gcp/gcp-env.sh:6-8`). Para este entorno se
sobrescribieron como mínimo: `GCP_PROJECT_ID=plataforma-txbarlovento`,
`GCP_PROJECT_NUMBER=173076294289`, `GCP_REGION=europe-west1`,
`GCP_BILLING_ACCOUNT=01E9E1-5892F8-EC5643`, `GCP_SQL_VERSION=POSTGRES_18` y la cadena
(`GCP_CHAIN_ID=31337`, `GCP_CHAIN_RPC_URL` del proxy), además de `GCP_ORG_ID`/`GCP_FOLDER_ID`
(sin organización padre, quedan sin efecto para el proyecto ya existente).

#### Sub-sección 2.1.2 — Ejecución real de cada paso

| Paso | Script | Resultado en txbarlovento |
|---|---|---|
| 00 | `00-bootstrap-project.sh` | **Saltado**: proyecto y facturación ya existentes |
| 10 | `10-enable-apis.sh` | APIs base + con facturación (run, artifactregistry, cloudbuild, secretmanager, vpcaccess, compute) |
| 20 | `20-iam-and-wif.sh` | SAs `hotel-mcp-run` y `ci-deployer`; pools WIF GitHub/GitLab enlazados |
| 30 | `30-artifact-registry.sh` | Repo Docker `hotel-mcp` en `europe-west1` |
| 40 | `40-cloud-sql.sh` | VPC + subred + PSA + `hotel-mcp-pg` PG18 privado (10.223.0.3) + BD y usuario |
| 50 | `50-secrets.sh` | Secretos base (`hotel-db-password`, session/jwt/ticket/checkin/aes) |
| 60 | `60-cloud-run.sh` | Placeholder `hotel-mcp-health` (validación de plataforma, privado) |

El wrapper `infra/gcp/bootstrap.sh:14-25` ejecuta 00→60 en orden; para un entorno nuevo
completo basta `bash infra/gcp/bootstrap.sh` con los overrides puestos.

### Sección 2.2 — Construcción de imágenes (`f8-build-images.sh`)

#### Sub-sección 2.2.1 — Qué hace

`infra/gcp/f8-build-images.sh` construye las cuatro imágenes (web, worker, mcp, monitor) con
Cloud Build (`infra/docker/cloudbuild.yaml`) leyendo el registro vigente de
`packages/shared/deployments/31337.json` (contrato, bloque, faucet) y:
- por defecto **simula** (`--execute` para construir de verdad);
- `--only=` para reconstruir solo lo que cambió;
- inyecta las `NEXT_PUBLIC_*` en el BUILD de la web (`f8-build-images.sh:82-83`): RPC público
  (el proxy), `CHAIN_ID=31337`, contrato, bloque, faucet y WalletConnect del piloto;
- la subasta es opcional: si no existe
  `packages/contracts/deployments/31337-auction.json` la web arranca sin subasta y la vista
  `/subastas` lo indica. **En este entorno SÍ existe**: `NightAuction`
  `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e`, bloque `112785`; la web vigente la lleva inyectada.

#### Sub-sección 2.2.2 — Ejecución en la release `v1-txblv` (histórico; el patrón es el mismo con `GCP_IMAGE_TAG=v4-txblv-9`)

4/4 builds SUCCESS con tag `v1-txblv`. Comando patrón:

```bash
GCP_PROJECT_ID=plataforma-txbarlovento GCP_REGION=europe-west1 \
GCP_CHAIN_ID=31337 \
GCP_CHAIN_RPC_URL=https://hotel-anvil-proxy-173076294289.europe-west1.run.app \
GCP_WEB_URL=https://hotel-mcp-web-173076294289.europe-west1.run.app \
GCP_IMAGE_TAG=v1-txblv \
bash infra/gcp/f8-build-images.sh --execute
```

### Sección 2.3 — Despliegue de aplicaciones (`70-deploy-apps.sh`)

#### Sub-sección 2.3.1 — Orden y dependencias

Despliega worker → mcp → web (la web necesita las URLs de los otros dos,
`infra/gcp/70-deploy-apps.sh:8-9`), con `--only=` para desplegar un subconjunto y
`--canary` para publicar sin tráfico con etiqueta `canary` (`:27-35`). Lee el contrato de
`packages/shared/deployments/31337.json` vía `CHAIN_ID` (líneas 50-56) y crea
`hotel-mcp-shared-secret` si no existe (líneas 61-65).

**Patrón canónico de promoción (imprescindible, probado en cada release desde `v4-txblv-6`)**:
canario sin tráfico → verificar la URL del canario (`/health/ready` y rutas clave) → **DOBLE**
`gcloud run services update-traffic <servicio> --region=$GCP_REGION --to-latest`. Un solo
`update-traffic` ha dejado revisiones sin servir tráfico (§ 2026-11-16 contin. 8, «El segundo
`update-traffic` de cada servicio sigue siendo imprescindible»). Rollback: revisión anterior
de cada servicio (`gcloud run services update-traffic --to-revisions=<anterior>=100`).

#### Sub-sección 2.3.2 — Variables exactas usadas en txbarlovento

Despliegue completo de la release (los fragmentos los arma el propio script):

```bash
GCP_PROJECT_ID=plataforma-txbarlovento GCP_PROJECT_NUMBER=173076294289 \
GCP_REGION=europe-west1 GCP_CHAIN_ID=31337 \
GCP_CHAIN_RPC_URL=https://hotel-anvil-proxy-173076294289.europe-west1.run.app \
GCP_WEB_URL=https://hotel-mcp-web-173076294289.europe-west1.run.app \
GCP_IMAGE_TAG=v1-txblv GCP_ADMIN_EMAIL=txbarlovento@gmail.com \
GCP_SMTP_MODE=live GCP_SMTP_USER=api \
GCP_SMTP_FROM="Hotel Marina del Sol <reservas@demomailtrap.co>" \
ENABLE_BURN_SCHEDULER=1 ENABLE_RELAYER_BURN=1 \
bash infra/gcp/70-deploy-apps.sh
```

Qué activa cada bloque del script:
- **SMTP live** (`70-deploy-apps.sh:83-99`): host `live.smtp.mailtrap.io`, puerto 587,
  usuario `api`, token del secreto `hotel-smtp-password`. El remitente vigente es
  `reservas@demomailtrap.co` (dominio demo; ver Tema 4, §4.3).
- **Quema programada** (`:141-160`): `ENABLE_BURN_SCHEDULER=1` exige el secreto
  `hotel-burner-private-key` (error fail-fast si falta) y fija
  `BURN_HOUR_LOCAL=12`, `BURN_TIMEZONE=Europe/Madrid`.
- **Quema manual** (`:181-199`): `ENABLE_RELAYER_BURN=1` exige `hotel-relayer-private-key`.
- **Check-in** (`:166-175`): se activa automáticamente si existe
  `hotel-reception-private-key`; sin él, la API de check-in responde 503.
- **Web Push** (`:238-245`): exige `hotel-vapid-private-key`; la pública va como env.
- **Asistente IA** (`:197-218`): **vigente `opencode`** (`GCP_ASSISTANT_PROVIDER=opencode`):
  gateway LLM OpenCode en `vm-dsh-dev` (URL interna VPC `http://10.140.0.3:4090`), modelo
  `opencode-go/claude-haiku-5-5`, secreto `opcode-gateway-api-key` montado como
  `LLM_GATEWAY_API_KEY`, `OPENCODE_TIMEOUT_MS=60000`, `ASSISTANT_MAX_INPUT_TOKENS=6000`,
  `ASSISTANT_MAX_TURNS=12`, presupuesto **5 USD/mes en modo `hard`**. La alternativa `vertex`
  (`gemini-2.5-flash-lite`, sin secreto, con la SA) sigue existiendo en el script y en el código.

Sin `ENABLE_BURN_SCHEDULER`/`ENABLE_RELAYER_BURN` el script AVISA por stdout y el despliegue
queda con el planificador/relayer desactivados (nunca silencioso, auditoría V6 H-03/H-04).

#### Sub-sección 2.3.3 — Secretos montados por servicio

- **worker**: `DATABASE_URL`, `REDIS_URL`, `VAPID_PRIVATE_KEY`, `SMTP_PASS`,
  `BURNER_WALLET_PRIVATE_KEY` (`70-deploy-apps.sh:241-250`) y, si existen, las claves de
  cifrado `CHECKIN_SECRET_KEY` y `AES_SECRET_KEY` y `MINTER_RELAYER_PRIVATE_KEY` (minteo al publicar).
- **mcp**: solo `DATABASE_URL` y `REDIS_URL` (`:259-271`).
- **web**: `DATABASE_URL`, `REDIS_URL`, `VAPID_PRIVATE_KEY`, `ASSISTANT_*` (con `opencode`,
  `LLM_GATEWAY_API_KEY` = secreto `opcode-gateway-api-key`),
  `RECEPTION_WALLET_PRIVATE_KEY`, `SESSION_SECRET`, `JWT_SECRET`,
  `TICKET_SIGNING_SECRET`, `CHECKIN_SECRET_KEY`, `AES_SECRET_KEY`, `MCP_SHARED_SECRET`,
  `RELAYER_WALLET_PRIVATE_KEY` (`:277-296`).

### Sección 2.4 — Despliegue del monitor (worker pool por REST v2)

#### Sub-sección 2.4.1 — Por qué por REST

`gcloud run worker-pools update` falla en este SDK (`No module named 'grpc'`), así que
`infra/gcp/deploy-monitor.sh` usa la API REST v2 de Cloud Run
(`https://run.googleapis.com/v2/projects/…/workerPools/hotel-mcp-monitor`) con el token de
`gcloud auth print-access-token`. El PATCH usa `updateMask=template.containers` y reenvía el
array de contenedores completo con la imagen sustituida, conservando env, secretos, escalado
y SA. El fichero temporal se lee con `readFileSync`, no con `require` (los `.json` sin
extensión se interpretarían como JS).

#### Sub-sección 2.4.2 — Creación del pool en este proyecto

En el proyecto original el pool ya existía y solo se actualizaba; **aquí hubo que crearlo**.
Se creó por REST v2 con: `MONITOR_TARGETS` (URLs `/health` del worker y del mcp), SMTP de
alerta a `txbarlovento@gmail.com`, `CHAIN_RPC_URL` del proxy público y `CHAIN_ID=31337`.
El pool no expone HTTP; sondea los targets y avisa por correo. Uso del script:

```bash
bash infra/gcp/deploy-monitor.sh \
  europe-west1-docker.pkg.dev/plataforma-txbarlovento/hotel-mcp/monitor:v1-txblv
# Vigente: monitor:v4-txblv-3 → revisión hotel-mcp-monitor-00002-xsc
```

### Sección 2.5 — Siembra de datos (`hotel-mcp-inject-data`) y alternativa local

#### Sub-sección 2.5.1 — El job y su limitación

Se creó el job de Cloud Run `hotel-mcp-inject-data` (imagen web) para ejecutar
`packages/contracts/scripts/inject-data.ts` en el proyecto, pero quedó colgado en la conexión
a la BD (sin logs y sin actividad en cadena). **Limitación declarada**: el job quedó creado
pero SIN `AES_SECRET_KEY` en su entorno; si se reutiliza hay que añadirlo (la provisión de
operadores con TOTP es fail-fast por esa clave, CWE-798). Además necesita el DSN privado
accesible desde Cloud Run.

#### Sub-sección 2.5.2 — Alternativa local probada (la que se usó)

La inyección real de 2026-11-12 se ejecutó desde `vm-dsh-dev` con
`packages/contracts/scripts/inject-data.ts` (detalle completo en
[`BaseOperaciones/estado_inyeccion.md`](../../BaseOperaciones/estado_inyeccion.md) §
«Nueva inyección en producción»):

1. **RPC**: por el proxy público (chainId 31337, contrato del registro `31337.json`).
2. **BD**: Auth Proxy de Cloud SQL en modo `--private-ip` montado temporalmente en
   `hotel-mcp-redis` (puerto local 15432, dentro de la VPC) + **túnel IAP** hasta
   `127.0.0.1` de la máquina de trabajo; localmente `DATABASE_URL=…@127.0.0.1:25432`.
3. `AES_SECRET_KEY` se tomó del secreto `hotel-aes-secret-key` del proyecto.
4. Recursos temporales retirados tras la ejecución (túnel, Auth Proxy, regla
   `allow-csp-iap`, tag `csp`).

Resultado (modo REAL, idempotente): roles verificados, operadores `admin@hotel.es` y
`recepcion@hotel.es` con contraseña + TOTP + 8 códigos de rescate (credenciales impresas una
sola vez, respaldo fuera del repo), 50 habitaciones en BD + 50 `registerRoom` on-chain,
6 noches minteadas y vendidas en primaria (huéspedes #4–#9) y 1 reventa con royalty.

---

## Tema 3 — Operación del entorno

### Sección 3.1 — Salud

#### Sub-sección 3.1.1 — Endpoints de salud

| Qué comprobar | URL |
|---|---|
| Worker (indexador, correo, quema) | `https://hotel-mcp-worker-173076294289.europe-west1.run.app/health` |
| MCP | `https://hotel-mcp-mcp-173076294289.europe-west1.run.app/health` |
| Web (READY con postgres/redis/RPC) | `https://hotel-mcp-web-173076294289.europe-west1.run.app` |
| Cadena vía proxy | `cast block-number --rpc-url https://hotel-anvil-proxy-173076294289.europe-west1.run.app` (debe avanzar; `cast chain-id` = 31337) |

#### Sub-sección 3.1.2 — Qué debe reportar el worker

`/health` debe dar `ok` con `lag 0` del indexador, y con SMTP live `emailDegraded=false`
(limitador de ritmo activo, 11 s por correo por el plan de Mailtrap). El monitor del pool
sondea estos targets y avisa a `txbarlovento@gmail.com` si algo cae.

### Sección 3.2 — Correo saliente (modo live Mailtrap)

#### Sub-sección 3.2.1 — Configuración vigente

Proveedor: Mailtrap Sending (`live.smtp.mailtrap.io:587`, usuario `api`, token del cliente en
`hotel-smtp-password`). Verificado AUTH OK antes de desplegar; revisión
`hotel-mcp-worker-00004-5vg` en modo `GCP_SMTP_MODE=live`, `emailDegraded=false`. Prueba de
entrega aceptada sin rechazos al buzón del dueño de la cuenta (`txbarlovento@gmail.com`).

#### Sub-sección 3.2.2 — Limitación del remitente demo

Mailtrap rechaza remitir desde `reservas@hotelmarinadelsol.es` (`550 5.7.1 Sending from
domain … is not allowed`) porque el dominio del hotel NO está verificado. El remitente quedó
en `Hotel Marina del Sol <reservas@demomailtrap.co>`, que **SOLO entrega al correo dueño de
la cuenta**: los avisos de venta salen y no quedan en reconciliación, pero un cliente real no
los recibirá hasta verificar el dominio del hotel.

#### Sub-sección 3.2.3 — Runbook del dominio del hotel (5 pasos)

Estado a 2026-11-12: `hotelmarinadelsol.es` es NXDOMAIN ante los servidores raíz de `.es`;
el paso queda pospuesto hasta que el cliente tenga el dominio (owner Mailtrap + owner DNS):

1. **Mailtrap** (Settings → Sending → Domains): añadir el dominio del hotel y copiar los
   registros DNS que ofrece (CNAMEs de DKIM + TXT de SPF + DMARC).
2. **DNS del registrador**: publicar exactamente esos registros en la zona del dominio y
   esperar propagación (comprobar con `dig`).
3. **Mailtrap**: pulsar «Verify» (verde = listo).
4. **Redesplegar el worker con el remitente real** — comando completo, desde la raíz del repo:
   ```bash
   GCP_PROJECT_ID=plataforma-txbarlovento GCP_PROJECT_NUMBER=173076294289 \
   GCP_REGION=europe-west1 GCP_CHAIN_ID=31337 \
   GCP_CHAIN_RPC_URL=https://hotel-anvil-proxy-173076294289.europe-west1.run.app \
   GCP_WEB_URL=https://hotel-mcp-web-173076294289.europe-west1.run.app \
   GCP_IMAGE_TAG=v1-txblv GCP_ADMIN_EMAIL=txbarlovento@gmail.com GCP_SMTP_MODE=live \
   GCP_SMTP_USER=api GCP_SMTP_FROM="Hotel Marina del Sol <reservas@hotelmarinadelsol.es>" \
   ENABLE_BURN_SCHEDULER=1 ENABLE_RELAYER_BURN=1 \
   bash infra/gcp/70-deploy-apps.sh --only=worker
   ```
5. **Verificación**: enviar una prueba y confirmar entrega a un buzón EXTERNO;
   `/health` del worker con `emailDegraded=false`.

### Sección 3.3 — Quema programada

#### Sub-sección 3.3.1 — Configuración

Activa con `ENABLE_BURN_SCHEDULER=1` y el secreto `hotel-burner-private-key` (acct2):
**12:00 Europe/Madrid** diarias (`BURN_HOUR_LOCAL=12`, `BURN_TIMEZONE=Europe/Madrid`,
`70-deploy-apps.sh:141-160`). El estado se publica en `/health`
(`burn.scheduler=enabled`). El saldo mínimo del burner es
`BURNER_MIN_BALANCE_NATIVE=1` (ETH nativo para el gas).

#### Sub-sección 3.3.2 — Quema manual

El botón «Quemar» del panel usa `hotel-relayer-private-key` (acct2), activado con
`ENABLE_RELAYER_BURN=1` en la web. Sin él responde 503 `RELAYER_NOT_CONFIGURED`.

### Sección 3.4 — Check-in

#### Sub-sección 3.4.1 — Configuración y verificación

El check-in por resguardo firma `markCheckedIn` con `hotel-reception-private-key` (acct3,
`RECEPTION_ROLE` on-chain). El script lo monta automáticamente si el secreto existe
(`70-deploy-apps.sh:166-175`); si falta, la web arranca pero el flujo responde 503
`ANCLAJE_NO_CONFIGURADO`. Verificado operativo en la batería E2E FASE 4 (publicación de
habitación con doble control TOTP, mint on-chain y compra primaria real por UI, ver
`estado_proyecto.md` § «2026-11-12 — FASE 4»).

### Sección 3.5 — Inyección de datos operativos

#### Sub-sección 3.5.1 — Estado

**Completada** el 2026-11-12 (ver Tema 2, §2.5.2). La plataforma quedó completa y operativa:
web + worker + MCP + monitor, cadena, PostgreSQL (hoy en Docker en `vm-databases`, §1.4),
Redis, correo live y datos operativos
(50 habitaciones, 6 primarias, 1 reventa, operadores con TOTP). Re-ejecutar el script es
idempotente; las credenciales de operadores NO se pueden volver a imprimir.

#### Sub-sección 3.5.2 — Cómo repetir una inyección si hiciera falta

Seguir el patrón de §2.5.2: RPC por el proxy, BD por Auth Proxy privado + túnel IAP
(temporales, retirar al terminar), `AES_SECRET_KEY` del secreto, y dry-run antes del modo
real. Alternativa pendiente de arreglar: el job `hotel-mcp-inject-data` requiere añadir
`AES_SECRET_KEY` a su entorno y resolver su acceso a la BD privada.

### Sección 3.6 — Límites del entorno

#### Sub-sección 3.6.1 — Límites declarados

- **Anvil de desarrollo como cadena de producción**: es la decisión del responsable; la
  cadena vive en una VM externa gestionada con systemd, no es un servicio GCP.
- **Sin contrato de subasta** en este entorno: la vista `/subastas` lo indica; las pruebas
  de subasta se omiten, no fallan.
- **Correo**: entrega solo al dueño de la cuenta Mailtrap hasta verificar el dominio; ritmo
  limitado a ~1 correo cada 11 s por el plan gratuito.
- **Máquinas pequeñas**: web max 3 instancias, Redis en e2-small, PG18 en Docker en
  `vm-databases`: dimensionado para piloto, no para carga real.
- **BD sin backup automático**: al salir de Cloud SQL se perdió su backup gestionado; el
  respaldo es por **dumps hacia bucket** y el cron que los automatiza está **pendiente de
  confirmar** (§1.4.1).
- **Pendientes abiertos de la release** (declarados en el informe de entrega
  [`docs/INFORME-ENTREGA.md`](../../../docs/INFORME-ENTREGA.md)): cron de dumps de BD a bucket
  (arriba), manual completo de subastas (el código rota `/admin/subastas` como CU-48 sin manual),
  limpieza de PDF del split antiguo de suites (7→5) y el hallazgo **H-1** de la batería de
  cartera (el selector no ofrece la opción inyectada,
  [09 · Pruebas → 02 · Corrida y hallazgos](../09-pruebas/02-corrida-hallazgos.md)).

#### Sub-sección 3.6.2 — Diferencias frente al entorno original (`hotel-mcp`)

| Aspecto | `hotel-mcp` (original) | `plataforma-txbarlovento` (nuevo) |
|---|---|---|
| Proyecto / nº | `hotel-mcp` / 475955050238 | `plataforma-txbarlovento` / 173076294289 |
| Organización | Carpeta Development (org 253767381125) | Sin organización padre |
| Acceso | Inaccesible desde el entorno de trabajo | Propiedad de `txbarlovento@gmail.com` |
| Cadena | Besu codecrypto `81234` (**RETIRADA**: solo historia) | Anvil `vm-blockchain` `31337` vía proxy público (única cadena en el código desde `v4-txblv-6`) |
| `NEXT_PUBLIC_RPC_URL` | RPC de Besu | `https://hotel-anvil-proxy-173076294289…run.app` |
| Registro de despliegue | `packages/shared/deployments/81234.json` (histórico) | `packages/shared/deployments/31337.json` |
| Base de datos | Cloud SQL (PG16 por defecto de los scripts; aquí PG18) | **PostgreSQL 18 en Docker** en `vm-databases` (10.140.0.2:5433) desde 2026-11-16 |
| Monitor | Pool preexistente (solo se actualizaba) | Pool **creado** en este proyecto (REST v2) |
| SMTP | Sandbox/correo en reconciliación en varios ciclos | **Live** Mailtrap Sending desde el primer despliegue (remitente demo) |
| Redis | Misma topología (VM 10.10.0.10) | Misma topología; bind corregido a `0.0.0.0` tras incidencia |
| Inyección de datos | Por job/flujo original | Local con Auth Proxy + IAP; job `hotel-mcp-inject-data` creado pero sin `AES_SECRET_KEY` |
| Subasta | Según release | No desplegada (opcional) |

---

## Tema 4 — Incidencias resueltas (lecciones operativas)

### Sección 4.1 — `SMTP_USER` fail-fast dejaba el worker sin arrancar

#### Sub-sección 4.1.1 — Síntoma y causa

La revisión `hotel-mcp-worker-00002…` (00001 del despliegue inicial) moría con `exit(1)` al
arrancar: `SMTP_USER` es obligatorio en fail-fast y en el bootstrap inicial no había
Mailtrap, así que quedó vacío.

#### Sub-sección 4.1.2 — Resolución y lección

Se fijó `SMTP_USER=api` (placeholder del modo live de Mailtrap): el worker arranca y, sin
SMTP real, los correos quedan en la cola de reconciliación. **Lección**: antes de desplegar
un worker nuevo, garantizar las variables de correo aunque sea con placeholder, o aceptar
explícitamente la cola de reconciliación; no dejarlas ausentes.

### Sección 4.2 — Redis con bind `127.0.0.1`

#### Sub-sección 4.2.1 — Síntoma, causa y resolución

Los servicios recibían `ECONNREFUSED` contra Redis: la VM venía con el bind por defecto a
`127.0.0.1`, que solo escucha en la propia VM. Corregido a `bind 0.0.0.0` en
`/etc/redis/redis.conf` con `requirepass` intacto, reinicio y `PONG` verificado.

#### Sub-sección 4.2.2 — Lección

La única exposición de Redis tras el cambio es el firewall de la subred `10.10.0.0/24`
(tcp:6379). Al aprovisionar una VM de Redis en VPC privada, el bind interno es parte del
setup, no un detalle; comprobar `PONG` desde un servicio de la subred antes de dar el
paso por cerrado.

### Sección 4.3 — Pool del monitor inexistente en el proyecto nuevo

#### Sub-sección 4.3.1 — Síntoma, causa y resolución

En el proyecto original el pool `hotel-mcp-monitor` ya existía y los despliegues solo lo
actualizaban; en este proyecto no existía y no había vigilancia. Se creó por REST v2 (ver
Tema 2, §2.4.2) con targets worker+mcp, alerta SMTP al responsable y RPC del proxy.

#### Sub-sección 4.3.2 — Lección

Un entorno nuevo necesita SU monitor: ningún componente de vigilancia se hereda entre
proyectos aunque los scripts sean los mismos. Verificar la existencia del pool (GET REST)
antes de asumir que «el monitor ya está».

### Sección 4.4 — Cloud SQL (PSA) no alcanzable por peering — **HISTÓRICO** (la BD ya no es Cloud SQL)

#### Sub-sección 4.4.1 — Síntoma, causa y resolución

Para la inyección, Cloud SQL privado era inalcanzable tanto desde la VM de trabajo como vía
el peering `hotel-mcp-vpc ↔ plataforma-vpc`: el peering de Private Service Access de
Cloud SQL no es transitivo. Resuelto puntualmente con un Auth Proxy de Cloud SQL en modo
`--private-ip` dentro de la VPC (en `hotel-mcp-redis`, puerto 15432) + túnel IAP desde la
máquina de trabajo, y `DATABASE_URL` apuntando a `127.0.0.1:25432`. Recursos temporales
retirados después.

#### Sub-sección 4.4.2 — Lección

El acceso externo a un Cloud SQL privado de este proyecto SIEMPRE exige un puente explícito
(Auth Proxy + IAP, o VPN). No intentar rutas «por peering»: el PSA de servicenetworking no
propaga rutas entre VPC emparejadas. El mismo patrón explica por qué el job
`hotel-mcp-inject-data` se colgó en la BD.

### Sección 4.5 — Resumen de lecciones

#### Sub-sección 4.5.1 — Checklist derivada

Para el próximo despliegue de un entorno nuevo:
1. Variables de correo presentes (aunque sea placeholder) o reconciliación aceptada.
2. Bind de Redis y firewall de subred verificados con `PONG` real.
3. Pool de monitor creado y apuntando a los `/health` del PROYECTO nuevo.
4. Acceso a Cloud SQL privado planificado de antemano (Auth Proxy + IAP).
5. `AES_SECRET_KEY` incluido en cualquier job que provisione operadores con TOTP.

---

## Parámetros globales de la plataforma (cuenta txbarlovento@gmail.com)

Este entorno consume los **servicios globales** de `plataforma-txbarlovento`. Fuente de verdad:
`PlataformaGlobal/PARAMETROS_GLOBALES.md` (`/home/lucci/workspace/PlataformaGlobal/` en
`vm-dsh-dev`), derivada de `03_credenciales.md`, `MANUAL_OPERACION_UNICO.md` y
`MANUAL_ASISTENTES_V2.md`.

```bash
source /home/lucci/workspace/PlataformaGlobal/plataforma-env.sh
PLATAFORMA_SECRETS=1 source /home/lucci/workspace/PlataformaGlobal/plataforma-env.sh
bash /home/lucci/workspace/PlataformaGlobal/plataforma-env.sh --check   # 15/15 OK (2026-11-15)
```

| Parámetro global | Valor |
|---|---|
| Proyecto / región | `plataforma-txbarlovento` / `europe-west1` |
| Anvil global | `http://100.85.239.67:8545` · chainId `31337` (proxy TCP `:8546` desde `hotel-mcp-vpc`; los servidores de Cloud Run usan `http://10.140.0.4:8546` y el navegador el proxy público `hotel-anvil-proxy`) |
| PostgreSQL de la plataforma | La BD **de proyecto** es `hotel-postgres` (PG18 Docker) en `vm-databases` `10.140.0.2:5433` (§1.4). El PostgreSQL global `100.89.28.1:5432` (`pg-user`/`pg-password`) sigue existiendo para otros proyectos |
| MongoDB global | `100.89.28.1:27017` · `mongo-user` / `mongo-password` |
| Gateway LLM | `http://100.125.94.21:4090` · `opencode-go/claude-haiku-5-5` |
| Coolify API | `http://100.113.94.52:8000/api/v1` · `coolify-api-token` |

**Reglas:** los secretos del proyecto (`hotel-*`) y los globales (`pg-*`, `mongo-*`,
`opcode-gateway-api-key`, `coolify-api-token`) viven solo en Secret Manager (RS-2). La base de
proyecto sigue `proj_<nombre>` en el PostgreSQL global cuando aplique; los puertos preview van
en `8100–8999`.


---

*Manual técnico del entorno `plataforma-txbarlovento` · Fase 5 (Manuales) · 2026-11-12 ·
actualizado a la release vigente `v4-txblv-9` (2026-11-18) ·
fuentes: `RepoTecnico/estado_proyecto.md`, `RepoTecnico/BaseOperaciones/estado_inyeccion.md`,
`infra/gcp/*.sh`, `infra/docker/anvil-proxy/*`, `packages/shared/deployments/31337.json`.*
