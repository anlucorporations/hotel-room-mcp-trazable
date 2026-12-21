# Propuesta de despliegue en la infraestructura global Anlu ES

> **SUSTITUIDA (2026-12-18):** el camino v1 (GitLab → pipeline central → Cloud Run/Artifact
> Registry + PlatformGrant) fue retirado. La propuesta vigente es
> [`Propuesta_Despliegue_AnluES_v2.0.md`](../../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md), basada en el
> procedimiento local de `/srv/dev/anlu/`.

## Hotel Marina del Sol (`hotel-room-mcp-trazable`) sobre GCP `plataforma-anlu-es`

| | |
|---|---|
| **Documento** | Propuesta de despliegue v1.0 |
| **Fecha** | 2026-12-16 |
| **Cuenta GCP destino** | `anlucorporationses@gmail.com` |
| **Proyecto GCP destino** | `plataforma-anlu-es` (`231532956579`) |
| **Región / zona** | `us-central1` / `us-central1-a` |
| **Repositorio** | `anlucorporations/hotel-room-mcp-trazable` (GitLab) |
| **Referencias normativas** | `Requisitos_para_Desplegar_Proyectos_v1.0.md` · `Propuesta_Mecanismo_Despliegues_Globales_v1.1.md` · `Informe_Infraestructura_GCP_anlucorporationses_2026-12-16.md` |
| **Estado** | **Propuesta para aprobación** — no ejecutada |
| **Clasificación** | Interna. No contiene secretos. |

---

## 1. Resumen ejecutivo

Se propone trasladar la plataforma del Hotel Marina del Sol desde el proyecto actual
`plataforma-txbarlovento` (cuenta `txbarlovento@gmail.com`, región `europe-west1`) a la
infraestructura global de Anlu ES en `plataforma-anlu-es` (`us-central1`), cumpliendo el
mecanismo global de despliegues:

- **Ruta por defecto (`cloudrun`)** para los cuatro servicios sin estado propio:
  `hotel-web`, `hotel-worker`, `hotel-mcp` y `hotel-monitor`, registrados en el catálogo central
  de `plataforma-cicd`, construidos y publicados en
  `us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo` y desplegados por el
  pipeline central con `sa-gitlab-deployer` vía WIF.
- **Ruta alternativa (`vm-compose`)** con `PlatformGrant` para las dependencias con estado, que
  viven en `vm-stateful-es`: base de datos PostgreSQL 17 (base y rol propios), Redis (contenedor
  nuevo dedicado) y la cadena EVM (**Anvil global de la plataforma**, `evm-anvil`, sin instancia
  nueva), usando los volúmenes, backups y snapshots de la plataforma.
- **Exposición pública controlada** de la tienda del hotel: HTTPS Load Balancer + Cloud Armor +
  certificado gestionado delante de Cloud Run, manteniendo el resto de servicios con ingress
  interno. La API del navegador se sirve por un proxy *same-origin* en la propia web
  (`/api/rpc`) para no exponer ninguna API key en el cliente.
- **Registro de todo** en el Deployment Ledger, imágenes inmutables por digest, secretos solo en
  Secret Manager, una service account de runtime por servicio y cero claves JSON de larga
  duración.

**Coste incremental orientativo:** 40–110 EUR/mes (sin IVA), según instancias mínimas, Load
Balancer/Cloud Armor y tokens del asistente. Debe validarse contra el presupuesto compartido de
280 EUR/mes.

**Plazo orientativo:** 2–3 semanas desde la aprobación de las decisiones de §15, sin contar
posibles bloqueos legales por residencia de datos (§14, R-2).

**Punto crítico:** la plataforma global apaga `vm-stateful-es` de lunes a viernes a las 20:00
(hora de Caracas) y la enciende a las 08:00. Un hotel necesita disponibilidad 24×7: sin una
excepción (VM siempre encendida o nodo de estado dedicado), **no se puede poner en producción
esta aplicación**. Es la primera decisión que se solicita.

---

## 2. Situación actual y destino

| Elemento | Actual (`plataforma-txbarlovento`) | Destino (`plataforma-anlu-es`) |
|---|---|---|
| Cuenta / proyecto | `txbarlovento@gmail.com` · `plataforma-txbarlovento` | `anlucorporationses@gmail.com` · `plataforma-anlu-es` |
| Región | `europe-west1` | `us-central1` |
| Cómputo web/worker/mcp/monitor | Cloud Run, despliegue directo con `gcloud` desde GitLab CI | Cloud Run, pipeline central de `plataforma-cicd` |
| Base de datos | Cloud SQL `hotel-mcp-pg` (PostgreSQL 18, IP privada) | PostgreSQL 17 en `vm-stateful-es` (contenedor, datos propios) |
| Redis | VM dedicada `hotel-mcp-redis` | **No existe** en la plataforma global → contenedor `hotel-redis` nuevo |
| Cadena | Anvil global en Cloud Run (`vm-blockchain.tailb951ba.ts.net`, chainId 31337) | **Anvil global de la plataforma** (`evm-anvil`, `10.20.0.11:8545`, chainId 31337) |
| Registry | `europe-west1-docker.pkg.dev/plataforma-txbarlovento/hotel-mcp` | `us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo` |
| Secretos | Secret Manager del proyecto antiguo | Secret Manager de `plataforma-anlu-es` (`hotel-*`, ver §8) |
| Identidad CI | SA de despliegue con permisos propios | `sa-gitlab-deployer` + WIF + pipeline central; la app solo construye y publica |
| Catálogo / ledger | Inexistente | Catálogo central + Deployment Ledger |
| Estado de datos | BD reiniciada a estado virgen (2026-12-01); contratos en Anvil | Arranque limpio: nuevo esquema, nuevos contratos, cuentas de operador regeneradas |

> El estado virgen actual permite un arranque limpio en el proyecto global. Si existieran NFT
> emitidos en la cadena anterior, **no serían migrables** automáticamente a una cadena Anvil
> nueva (habría que re-emitir y conciliar); se asume que no es el caso.

---

## 3. Principios de la plataforma que condicionan el diseño

1. **Camino por defecto** para recursos compartidos: Cloud Run + pipeline central; la app no
   recibe permisos de despliegue.
2. **Plataforma alternativa con `PlatformGrant`** para lo que no es Cloud Run (Postgres, Redis,
   Anvil).
3. **Catálogo central** como fuente de verdad de configuración; cualquier cambio de SA, ingress,
   secretos, target o nombre pasa por MR.
4. **Ledger** para todo intento, incluidos fallos.
5. **Imágenes inmutables**: tag por commit SHA o digest; nunca `latest`.
6. **Ingress interno y `allow_unauthenticated: false` por defecto**; la tienda pública requiere
   una excepción aprobada.
7. **Sin secretos** en repositorio, CI, imagen, manifests o ledger.
8. **Runtime SA propia por servicio**, de mínimo privilegio; sin `owner`/`editor`, sin SAs
   compartidas (`platgcp-sa`, `dsh-anlu-es`, SA de Compute).
9. **Sin IP pública ni exposición directa** de los servicios internos; `Private Google Access`
   está deshabilitado.
10. **Sin estado local** en contenedores; el estado vive en la VM de estado y sus backups.

---

## 4. Arquitectura propuesta

```text
INTERNET
  │ HTTPS 443
  ├─► HTTPS Load Balancer + Cloud Armor + cert gestionado + dominio hotel
  │      └─► Cloud Run hotel-web (ingress internal-and-cloud-load-balancing)
  │             · tienda pública, catálogo, compra, reventa, subastas, Mis noches, check-in
  │             · back-office/recepción/suites con autenticación propia (password + TOTP + JWT)
  │             · /api/rpc  ──► proxy JSON-RPC *same-origin* (la API key no llega al navegador)
  └─► Cloud Run (solo interno, no expuesto)
         hotel-worker (min=1, schedulers + listener + outbox + emails)
         hotel-mcp    (solo lectura de contrato + conocimiento; invocado por la web)
         hotel-monitor (sondea /health y alerta)

GCP plataforma-anlu-es · us-central1
  ├─ Artifact Registry microservices-repo (tags git-<sha>, digest)
  ├─ Secret Manager (hotel-*)
  ├─ Cloud Monitoring / Logging / Cloud Scheduler
  ├─ Cloud Build (o CI) ── imágenes linux/amd64 ──► microservices-repo
  └─ WIF (gitlab-pool) ──► sa-gitlab-deployer ──► pipeline central ──► Cloud Run + Ledger

VPC vpc-microservices-net · subred subnet-workloads 10.20.0.0/24
  └─ vm-stateful-es (10.20.0.3)
       ├─ PostgreSQL 17 (10.20.0.6:5432)  → base hotel_nft + rol hotel_app
       ├─ hotel-redis (nuevo)             → 10.20.0.3:<puerto interno>, AOF, backup
       ├─ evm-anvil (global existente)    → 10.20.0.11:8545, chainId 31337
       │      estado persistente de la plataforma (/srv/chain/anvil)
       ├─ rpc-gateway (10.20.0.5:8443)    → solo tráfico interno de la web (con X-API-Key)
       └─ backups: pg_dumpall + snapshots; Redis/AOF; estado Anvil incluido por la plataforma

Cloud Run ── Direct VPC Egress (solo rangos privados) ──► 10.20.0.0/24
  (firewall GCP y UFW de la VM deben permitir 5432/6379/8545 desde la subred)
```

**Flujos clave**

- **Usuario público**: navegador → LB/Cloud Armor → `hotel-web`. El navegador solo conoce el
  dominio de la web; las llamadas a la cadena pasan por `/api/rpc` de la propia web.
- **Wallet**: el usuario firma en su wallet; la transacción se envía por el proxy `/api/rpc` →
  rpc-gateway/Anvil interno.
- **Web ↔ MCP**: servidor a servidor, autenticado con `MCP_SHARED_SECRET` (y/o OIDC), tráfico
  interno; nunca desde el navegador.
- **Worker**: eventos on-chain (Anvil), cola Redis (BullMQ), PostgreSQL, SMTP y Vertex AI si
  aplica; sin acceso entrante público.
- **Back-office**: mismas rutas de `hotel-web` bajo autenticación de la aplicación; opcionalmente
  IAP delante de `/admin`, `/recepcion`, `/mantenimiento` y `/ama-de-llaves` si la plataforma lo
  aprueba.

---

## 5. Mapeo de componentes

| Componente | Plataforma | Workload type | SA de runtime | Ingress / auth | Escalado | Health | Notas |
|---|---|---|---|---|---|---|---|
| `hotel-web` | Cloud Run | `http-stateless` | `sa-hotel-web` | LB externo + Cloud Armor; `internal-and-cloud-load-balancing`; `allow_unauthenticated=true` **con aprobación** | prod `min=1` (o 0 si se acepta arranque en frío), `max=4`; 1 vCPU, 1 GiB | `/health` (añadir alias; hoy `/health/live`, `/health/ready`, `/api/health`) | Único servicio con excepción de exposición pública |
| `hotel-worker` | Cloud Run | `http-stateless` (proceso largo con health) | `sa-hotel-worker` | interno, `allow_unauthenticated=false` | `min=1`, `max=1`, CPU siempre asignada | `/health` | Sin réplica doble para no duplicar schedulers/anclajes |
| `hotel-mcp` | Cloud Run | `http-stateless` | `sa-hotel-mcp` | interno, `allow_unauthenticated=false` | `min=0`, `max=2` | `/health` | Solo lectura de contrato + índice de conocimiento |
| `hotel-monitor` | Cloud Run | `http-stateless` (sondeo continuo) | `sa-hotel-monitor` | interno, `allow_unauthenticated=false` | `min=1`, `max=1` | `/health` | Alternativa de coste: mover el sondeo a Cloud Scheduler + HTTP |
| PostgreSQL | `vm-stateful-es` (`vm-compose`) | stateful | — | solo VPC/Tailscale | — | contenedor | Base `hotel_nft`, rol `hotel_app` propio; no compartir credenciales `db-master-password` |
| Redis | `vm-stateful-es` (`vm-compose`) | stateful | — | solo VPC | — | contenedor | **No existe hoy**; crear `hotel-redis` con contraseña, AOF y backup |
| Anvil | `vm-stateful-es` (`vm-compose`) | stateful | — | solo VPC | — | contenedor existente | **Se usa el Anvil global de la plataforma (`evm-anvil`, 10.20.0.11:8545, chainId 31337)**; no se crea instancia nueva |
| Faucet | — | — | — | — | — | — | **Deshabilitado en producción** (`NEXT_PUBLIC_FAUCET_ADDRESS` vacío); opcional el `faucet-mvp` global en staging |
| Contratos | cadena Anvil (stateful) | — | — | — | — | — | `HotelNights`, `HotelOperations`, `NightAuction` (y `Faucet` solo si staging) |

Justificación de los mínimos fijos (requisito 6.4/6.13): `hotel-worker` y `hotel-monitor` son
procesos de larga duración con endpoint HTTP de salud; se despliegan en Cloud Run con
`min_instances=1` y CPU siempre asignada para que los schedulers, el listener y el sondeo no se
detengan. `hotel-web` mantiene `min=1` en producción para evitar arranques en frío en la tienda.

---

## 6. Adaptaciones necesarias en el repositorio

Estas son las modificaciones de código/configuración previas al despliegue. Ninguna requiere
rediseño de la aplicación.

1. **Health `/health` en la web.** Añadir `apps/web/src/app/health/route.ts` que reutilice
   `checkLiveness` (hoy existe `/health/live`, `/health/ready` y `/api/health`). Alternativa:
   que la plataforma acepte `/health/live` como ruta de salud en el catálogo.
2. **Proxy RPC same-origin.** Nuevo `apps/web/src/app/api/rpc/route.ts`: recibe JSON-RPC del
   navegador, valida método/tamaño/lote y lo reenvía al rpc-gateway interno añadiendo
   `X-API-Key` desde `HOTEL_RPC_API_KEY` (Secret Manager). Aplicar rate limiting y lista blanca
   de métodos. `NEXT_PUBLIC_RPC_URL` pasa a ser `https://<dominio-web>/api/rpc`.
3. **Direct VPC Egress.** En el catálogo, `hotel-web`, `hotel-worker`, `hotel-mcp` y
   `hotel-monitor` con egreso directo a `subnet-workloads` (solo rangos privados) para alcanzar
   PostgreSQL, Redis y Anvil. No requiere `Private Google Access`; el tráfico a APIs de Google
   (Vertex AI) sigue por la salida gestionada de Cloud Run.
4. **Nuevas dependencias de red/estado.** Solicitar `hotel-redis` en `vm-stateful-es`
   (PlatformGrant) y acceso al **Anvil global existente** (`evm-anvil`, 10.20.0.11:8545 /
   `rpc-gateway` 10.20.0.5:8443), más reglas de firewall/UFW desde `10.20.0.0/24` a los
   puertos 5432, 6379 y 8545. **No se crea ningún nodo Anvil nuevo.**
5. **Nuevo `infra/anlu/`.** Manifiestos locales de preflight (copia de las entradas de catálogo),
   `PlatformGrant`, script de build/push con tag `git-<sha>`, disparo del pipeline central y
   documentación. Los scripts `infra/gcp/*` del proyecto antiguo quedan obsoletos para el
   despliegue (no se ejecutan desde CI) y se marcan como legacy.
6. **CI de aplicación sin despliegue.** En `.gitlab-ci.yml`:
   - mantener `lint`, `test` (Vitest + Foundry), `typecheck`, cobertura y Slither;
   - construir las 4 imágenes `linux/amd64` con `--build-arg APP=web|worker|mcp|monitor`;
   - publicar en `microservices-repo` con tag `git-<sha>` y registrar el digest;
   - eliminar los jobs que hoy ejecutan `gcloud run deploy`/cambios directos;
   - disparar el pipeline central con servicio, imagen/digest, commit y rama.
7. **Resolución de direcciones de contrato en build.** `NEXT_PUBLIC_CONTRACT_ADDRESS`,
   `NEXT_PUBLIC_CHAIN_ID`, `NEXT_PUBLIC_DEPLOYMENT_BLOCK`, `NEXT_PUBLIC_AUCTION_ADDRESS` y
   `NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK` se inyectan en el build desde el registro de
   despliegue vigente (`packages/shared/deployments/31337.json`, generado tras el despliegue de
   contratos) o desde variables protegidas del CI. El registro no debe faltar en la imagen; para
   runtime se mantienen `CONTRACT_ADDRESS`, `DEPLOYMENT_BLOCK`, `HOTEL_OPERATIONS_*`.
8. **Configuración de entorno.** Sustituir valores/URLs del proyecto `txbarlovento` por los del
   proyecto `plataforma-anlu-es` (RPC, Auth, secretos, SMTP, Vertex). Revisar los guardianes de
   documentación (`documentation-guardian`, `documentation-sync-guardian`) y regenerar
   manuales/ayuda si cambian direcciones o topología.
9. **Vertex AI por ADC.** El asistente usa Vertex AI (`gemini-3-flash-preview`, `global`).
   En Cloud Run, `sa-hotel-web` con `roles/aiplatform.user` y ADC sustituye a
   `GOOGLE_APPLICATION_CREDENTIALS_JSON`; no se sube ninguna clave JSON. Alternativa: clave de
   API en secreto y proveedor `gemini`/`anthropic` según `ASSISTANT_PROVIDER`.
10. **Usuario no root en la imagen (recomendado).** El `Dockerfile` actual no define `USER`;
    añadir un usuario sin privilegios y `USER` final. Verificar que `pnpm start` y los ficheros
    temporales funcionan con él.
11. **Apagado ordenado (recomendado).** Revisar manejo de `SIGTERM` en worker/HTTP servers para
    vaciar trabajo aceptado antes de la terminación de Cloud Run.

---

## 7. Catálogo central y `PlatformGrant`

### 7.1 Entradas de catálogo (ruta por defecto)

Se propone una entrada por servicio, todas con origen en el mismo repositorio y la misma imagen
multi-APP. Ejemplo de la entrada de `hotel-web`:

```yaml
apiVersion: anlu.plataforma/v1
kind: Deployment
metadata:
  name: hotel-web
spec:
  owner:
    gitlab_project: anlucorporations/hotel-room-mcp-trazable
  workload_type: http-stateless
  target: cloudrun
  gcp:
    project: plataforma-anlu-es
    region: us-central1
    registry: us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo
  image:
    name: hotel-web
    tag_from: commit_sha
  version_source: git_tag
  runtime:
    service_account: sa-hotel-web@plataforma-anlu-es.iam.gserviceaccount.com
    ingress: internal-and-cloud-load-balancing   # excepción aprobada: expuesto por LB + Cloud Armor
    allow_unauthenticated: true                  # excepción aprobada: tienda pública
    port: 8080
  scaling:
    min_instances: 1
    max_instances: 4
  resources:
    cpu: "1"
    memory: "1Gi"
  health:
    path: /health
  secrets:
    - env: DATABASE_URL
      secret: hotel-database-url
      version: "1"
    - env: REDIS_URL
      secret: hotel-redis-url
      version: "1"
    - env: SESSION_SECRET
      secret: hotel-session-secret
      version: "1"
    - env: JWT_SECRET
      secret: hotel-jwt-secret
      version: "1"
    - env: HOTEL_RPC_API_KEY
      secret: hotel-rpc-api-key
      version: "1"
  labels:
    managed-by: plataforma-cicd
    platform: anlu-es
    app: hotel
    owner: anlucorporations
    commit: "${CI_COMMIT_SHA}"
```

Resumen del resto de entradas:

| Servicio | ingress | allow_unauth | min/max | CPU/mem | health | secretos principales |
|---|---|---|---|---|---|---|
| `hotel-web` | `internal-and-cloud-load-balancing` | `true` (excepción) | 1/4 | 1 / 1Gi | `/health` | `hotel-database-url`, `hotel-redis-url`, `hotel-session-secret`, `hotel-jwt-secret`, `hotel-ticket-signing-secret`, `hotel-checkin-secret-key`, `hotel-aes-secret-key`, `hotel-rpc-api-key`, `hotel-mcp-shared-secret` |
| `hotel-worker` | `internal` | `false` | 1/1 | 1 / 1Gi | `/health` | `hotel-database-url`, `hotel-redis-url`, claves de relayer, `hotel-smtp-*`, `hotel-checkin-secret-key`, `hotel-aes-secret-key` |
| `hotel-mcp` | `internal` | `false` | 0/2 | 1 / 512Mi | `/health` | `hotel-database-url`, `hotel-mcp-shared-secret` |
| `hotel-monitor` | `internal` | `false` | 1/1 | 0.5 / 512Mi | `/health` | `hotel-monitor-alert-email`, `hotel-smtp-*` |

Todas las entradas añaden las etiquetas obligatorias
(`managed-by`, `platform`, `app=hotel`, `owner`, `commit`). Las versiones de secreto se fijan en
el catálogo; la rotación consiste en publicar una versión nueva y actualizar el MR del catálogo.

### 7.2 `PlatformGrant` para la parte stateful

```yaml
apiVersion: anlu.plataforma/v1
kind: PlatformGrant
metadata:
  name: hotel-stateful-vm-compose
spec:
  gitlab_project: anlucorporations/hotel-room-mcp-trazable
  platform: vm-compose
  target: vm-stateful-es
  identity:
    mode: workload_identity
    service_account: sa-hotel-stateful-deploy@plataforma-anlu-es.iam.gserviceaccount.com
  scope:
    services: [hotel-db, hotel-redis]
    environments: [staging, production]
  validity:
    from: 2026-12-16
    to: 2027-12-31
  approval:
    approved_by: <pendiente>
    ticket: <pendiente>
  registration:
    required: true
```

Alcance concreto solicitado:

1. Base de datos `hotel_nft` y rol `hotel_app` en el PostgreSQL existente (sin superusuario; rol
   propietario de su base, acceso limitado a su red).
2. Contenedor `hotel-redis` con contraseña, persistencia AOF/RDB y healthcheck.
3. Acceso al **Anvil global existente** (`evm-anvil`, `chainId 31337`), sin instancia ni
   contenedor nuevo: la cadena, su estado persistente y su reinicio son responsabilidad de la
   plataforma.
4. Reglas de UFW/firewall desde `10.20.0.0/24` a los puertos de esos servicios.
5. Inclusión de `hotel_nft` y Redis en el plan de backup y en los snapshots; confirmación de que
   el estado del Anvil global está cubierto por el backup de la plataforma.

El despliegue de estos componentes se hará por el **adaptador central** o por el procedimiento
break-glass auditado de la plataforma; nunca desde el pipeline de aplicación.

---

## 8. Identidad, IAM y secretos

### 8.1 Service accounts

| Identidad | Uso | Permisos propuestos |
|---|---|---|
| `sa-hotel-web` | Runtime de `hotel-web` | `secretAccessor` solo sobre sus secretos; `roles/aiplatform.user` si el asistente usa Vertex AI |
| `sa-hotel-worker` | Runtime de `hotel-worker` | `secretAccessor` solo sobre sus secretos |
| `sa-hotel-mcp` | Runtime de `hotel-mcp` | `secretAccessor` solo sobre sus secretos |
| `sa-hotel-monitor` | Runtime de `hotel-monitor` | `secretAccessor` solo sobre sus secretos |
| `sa-hotel-build` | Build/push de imágenes | `roles/artifactregistry.writer` limitado a `microservices-repo`; sin `run.developer` ni `iam.serviceAccountUser` |
| `sa-gitlab-deployer` (existente) | Pipeline central | Usado solo por `plataforma-cicd`; vinculado por WIF a este proyecto y refs protegidas |
| `sa-hotel-stateful-deploy` | Solo si se aprueba despliegue stateful con identidad propia | Permisos mínimos definidos con la plataforma; sin claves JSON |

Reglas: ninguna SA de runtime es `platgcp-sa`, `dsh-anlu-es` ni la de Compute; ninguna tiene
`roles/owner` o `roles/editor`; las vinculaciones WIF se restringen a
`anlucorporations/hotel-room-mcp-trazable` y a `main`/tags protegidos.

### 8.2 Secretos (nombres propuestos en Secret Manager de `plataforma-anlu-es`)

| Secreto | Contenido | Consumidores | Notas |
|---|---|---|---|
| `hotel-database-url` | URL de conexión a `hotel_nft` con rol dedicado | web, worker, mcp | No reutilizar la contraseña maestra de la VM |
| `hotel-redis-url` | URL con contraseña de `hotel-redis` | web, worker | Nuevo |
| `hotel-session-secret` | Firma de cookie de sesión | web | Generar nuevo; no migrar el del proyecto antiguo |
| `hotel-jwt-secret` | Firma JWT | web | Nuevo |
| `hotel-ticket-signing-secret` | Firma de tickets/QR | web | Nuevo |
| `hotel-checkin-secret-key` | Cifrado de secreto de check-in | web, worker | Nuevo |
| `hotel-aes-secret-key` | Cifrado AES de datos | web, worker | Nuevo |
| `hotel-mcp-shared-secret` | Autenticación web → MCP | web, mcp | Nuevo |
| `hotel-rpc-api-key` | API key del gateway RPC | web (servidor, proxy `/api/rpc`) | No es `NEXT_PUBLIC_*` |
| `hotel-smtp-host` / `hotel-smtp-port` / `hotel-smtp-user` / `hotel-smtp-pass` / `hotel-smtp-from` | Envío de correo | worker, monitor | Proveedor a definir; si es SendGrid, usuario `apikey` |
| `hotel-minter-relayer-private-key`, `hotel-anchor-relayer-private-key`, `hotel-burner-private-key`, `hotel-reception-private-key`, `hotel-admin-private-key` | Claves de operación on-chain | worker | Solo las estrictamente necesarias por servicio; rotar las del entorno antiguo |
| `hotel-deployer-private-key` | Despliegue de contratos y bootstrap de roles | pipeline de contratos / break-glass | No accesible a SAs de runtime; rotar tras la entrega |
| `hotel-vapid-private-key` / `hotel-vapid-public-key` | Web Push | web | Si se mantiene la funcionalidad |
| `hotel-vertex-*` (opcional) | Clave API si no se usa ADC | web | Preferible ADC con `sa-hotel-web` |

Prácticas: todos los secretos generados de nuevo para este entorno; sin versiones `latest` en
producción (pinneadas en catálogo); `secretAccessor` por secreto y no por proyecto; nunca
imprimir valores en logs ni exponerlos en `/health`; custodia y rotación documentadas en el
runbook.

---

## 9. CI/CD, imágenes y Deployment Ledger

### 9.1 Pipeline de aplicación (este repositorio)

1. `lint`, `typecheck`, `test` (Vitest: shared, web, worker, mcp, monitor) y `forge test` +
   Slither; publicación de artefactos de test/cobertura.
2. Build de las 4 imágenes `linux/amd64` (Cloud Build o runner con Docker) con `--build-arg
   APP=<app>` y los `NEXT_PUBLIC_*` de contrato/red necesarios para la web.
3. Push a `microservices-repo` con tag `git-<commit-sha>` y anotación del digest; prohibido
   `latest`.
4. Job de despliegue que **solo dispara** el pipeline central, sin credenciales de despliegue:

```yaml
trigger-central:
  stage: deploy
  rules:
    - if: '$CI_COMMIT_BRANCH == "main" || $CI_COMMIT_TAG'
  variables:
    DEPLOY_SERVICES: "hotel-worker,hotel-mcp,hotel-monitor,hotel-web"
    IMAGE_DIGESTS: "<digest-por-servicio>"
    GIT_COMMIT_SHA: "${CI_COMMIT_SHA}"
  trigger:
    project: anlucorporations/plataforma-cicd
    branch: main
    strategy: depend
```

Rama `main` y tags de release protegidos; entorno de producción con aprobación humana según la
tier de GitLab.

### 9.2 Pipeline central

Valida catálogo, política, imagen/digest, commit, SA y secretos; asume `sa-gitlab-deployer` por
WIF; despliega en orden **worker/mcp/monitor → web** (o el orden que fije el catálogo); verifica
`/health`; registra evidencia y URL; escribe en el Deployment Ledger una fila por servicio
(incluidos fallos). Para la parte stateful usa el adaptador autorizado por el `PlatformGrant` o
el procedimiento break-glass, registrando también el despliegue.

### 9.3 Campos mínimos del ledger

`deployment_id`, `attempt`, fechas UTC, `gitlab_project`, `gcp_project=plataforma-anlu-es`,
`service`, `source_platform`, `target_platform=cloudrun|vm-compose`, `deployment_route`,
`region=us-central1`, `app_version` (tag/versión declarada), `git_commit_sha` completo y corto,
`commit_count`, `branch`, `pipeline_id`, `job_id`, `triggered_by`, `approved_by`,
`platform_grant_id` (stateful), `image`/`image_digest`, `target_revision`,
`target_endpoint`, `previous_revision`, `rollback_target`, `health_result`, `status`,
`error_summary`, `policy_version`, `catalog_commit`. Sin secretos.

### 9.4 Rollback

- **Cloud Run**: redesplegar la revisión anterior (registrada como `previous_revision` /
  `rollback_target` en el ledger); tráfico al 100 % a la revisión estable.
- **Contratos**: inmutables; no se hace rollback de cadena. Un error de contrato se corrige con
  nuevo despliegue y actualización de registro/env, o con pausa de roles si aplica.
- **Base de datos**: migraciones de la app deben ser compatibles hacia atrás; restauración desde
  backup/snapshot de `hotel_nft` documentada y probada.
- **Anvil**: el estado de la cadena se restaura desde el estado persistente/snapshot acordado.
- Mantener el proyecto antiguo (`plataforma-txbarlovento`) en solo lectura como rollback de
  emergencia hasta validar el nuevo y completar el periodo de hypercare; después se desmantela.

---

## 10. Red y exposición

1. **Tienda pública**: HTTPS Load Balancer externo + certificado gestionado + Cloud Armor
   (rate limiting, reglas básicas, WAF OWASP si se aprueba) → Serverless NEG → `hotel-web` con
   ingress `internal-and-cloud-load-balancing`. La excepción de `allow_unauthenticated=true` se
   aprueba explícitamente y se limita al servicio `hotel-web`.
2. **Back-office**: mismas rutas con la autenticación de la aplicación (password + TOTP + JWT);
   opcionalmente IAP o allowlist de IPs para `/admin`, `/recepcion`, `/mantenimiento` y
   `/ama-de-llaves`.
3. **Servicios internos**: `hotel-worker`, `hotel-mcp`, `hotel-monitor` con ingress `internal` y
   sin usuarios anónimos. La web los invoca servidor a servidor con `MCP_SHARED_SECRET`/OIDC.
4. **RPC del navegador**: solo a través de `/api/rpc` de `hotel-web`; la API key del gateway RPC
   nunca se inyecta en el bundle (`NEXT_PUBLIC_*`). Lista blanca de métodos y límites de tasa en
   el proxy.
5. **Egress a la VPC**: Direct VPC Egress desde Cloud Run a `subnet-workloads`, solo rangos
   privados. Reglas de firewall GCP y UFW para `10.20.0.0/24` → `10.20.0.3` en 5432, 6379 y
   8545 (o puerto dedicado). No se requiere `Private Google Access`.
6. **Tailscale**: no se crean servicios nuevos (10/10 ocupados en el plan actual). La
   administración de la VM se hace por IAP/OS Login; las bases se consultan desde la VPC o
   tailnet. No dependemos de Tailscale para el runtime de la aplicación.
7. **DNS/TLS**: dominio del hotel pendiente de definir (p. ej. `hotelmarinadelsol.es`) y
   certificado gestionado; para staging, URL interna o subdominio con IAP.

---

## 11. Datos, contratos y puesta en marcha

1. **Base de datos**: crear base `hotel_nft` y rol dedicado en el PostgreSQL de
   `vm-stateful-es`; el migrador de la app (`packages/shared/src/db/migrator.ts`) crea el esquema
   al arrancar. Verificar idempotencia y permisos del rol (propietario de su base, sin
   superusuario).
2. **Redis**: crear `hotel-redis` con contraseña; cola BullMQ. La cola es reconstruible desde
   PostgreSQL (`on_chain_signatures`, outbox) pero se respalda AOF/RDB.
3. **Anvil y contratos**:
   - desplegar `HotelNights`, `HotelOperations` y `NightAuction` en la cadena del hotel con
     `forge script` y bootstrap de roles (ADR-06);
   - registrar direcciones y bloques en `packages/shared/deployments/31337.json` y
     `packages/contracts/deployments/`;
   - fijar `NEXT_PUBLIC_CONTRACT_ADDRESS`, `NEXT_PUBLIC_DEPLOYMENT_BLOCK`,
     `NEXT_PUBLIC_AUCTION_*`, `HOTEL_OPERATIONS_*` y `CONTRACT_ADDRESS` en catálogo/CI;
   - **recomendación**: administrar el rol `DEFAULT_ADMIN_ROLE` con un multisig (Safe) y no con
     una EOA; si no es viable en esta fase, EOA desplegadora en Secret Manager con acceso
     restringido y rotación;
   - faucet: no desplegar en producción; en staging, opcional el `faucet-mvp` global.
4. **Cuentas de back-office**: provisionar `admin@hotel.es` y `recepcion@hotel.es` con nuevas
   contraseñas, semillas TOTP y códigos de rescate; no reutilizar credenciales del entorno
   antiguo.
5. **Datos**: arranque limpio (estado virgen). Si se quieren datos de demostración, ejecutar
   `inject-data.ts` únicamente en staging; producción arranca vacía.
6. **Residencia de datos**: `us-central1` implica tratamiento de datos personales de huéspedes
   (reservas, check-in, incidencias) en EE. UU. Requiere evaluación legal/DPIA y base de
   transferencia; si no se acepta, solicitar excepción de región UE para el proyecto o para la
   capa de datos.
7. **Backups y DR**: `hotel_nft` entra en `pg_dumpall` cifrado a GCS; añadir Redis y estado de
   Anvil; probar restauración. Para producción, evaluar WAL-G/pgBackRest con archiving continuo
   para bajar el RPO actual de ~24 h a ~1 h; documentar RTO y hacer un simulacro.
8. **Cortes y convivencia**: mantener el entorno antiguo accesible hasta completar la validación
   y el hypercare; cambiar DNS al nuevo; no compartir bases ni cadenas entre ambos.

---

## 12. Observabilidad y operación

- **Healthchecks**: `GET /health` en los cuatro servicios (2xx sin autenticación, sin secretos);
  la web añade el alias `/health`. `hotel-web` público con uptime check; `hotel-worker`,
  `hotel-mcp` y `hotel-monitor` con checks internos o desde la plataforma.
- **Logs**: JSON estructurado a stdout/stderr con nivel, timestamp y servicio; sin secretos ni
  PII; añadir identificador de correlación en la web (recomendado). Los sinks de Cloud Logging
  de la plataforma recogen los logs de Cloud Run.
- **Métricas y alertas**: errores 5xx y latencia de la web; fallos de `/health`; retraso de la
  cola de anclajes/emails; saldo de relayers; backup age; certificado; CPU/memoria/disco de la
  VM. Verificar la entrega efectiva del canal de alertas (email) — el informe R-16 indica que no
  se ha comprobado.
- **Runbook**: actualizar `docs/RUNBOOK.md` con el procedimiento Anlu ES: arranque/parada,
  despliegue, rollback, restauración, rotación de secretos, incidentes, contactos y responsables;
  añadir `CODEOWNERS` y `owner` en el catálogo.
- **Etiquetas obligatorias**: `managed-by`, `platform`, `app`, `owner`, `commit` en Cloud Run y
  en los manifests de la VM.

---

## 13. Coste incremental orientativo

> Estimación de orden de magnitud, sin IVA y sujeta a la calculadora de GCP y a la facturación
> real. El presupuesto compartido de la plataforma es de 280 EUR/mes.

| Concepto | Supuesto | Incremento orientativo |
|---|---|---:|
| `vm-stateful-es` 24×7 | Hoy 12×5; pasa a siempre encendida (e2-medium) | ~15–35 EUR/mes |
| Ampliación de la VM de estado | Si Redis + Anvil no caben en e2-medium (4 GB): e2-standard-2/4 | ~25–60 EUR/mes adicionales |
| Cloud Run (min instancias) | `web` y `worker` min=1; `mcp`/`monitor` según §5 | ~20–40 EUR/mes + tráfico |
| HTTPS LB + Cloud Armor | Necesarios para la tienda pública | ~20–30 EUR/mes |
| Artifact Registry + Cloud Build + GCS/backups | 4 imágenes y backups | ~5–15 EUR/mes |
| Vertex AI / asistente | `gemini-3-flash-preview`; depende de uso | Variable; acotar con presupuesto de asistente |
| **Total incremental** | | **~40–110 EUR/mes** (sin LLM o con LLM acotado) |

Palancas de ahorro: `min=0` en staging y en `hotel-mcp`; agregar el sondeo de monitor a Cloud
Scheduler; no mantener el proyecto antiguo después del hypercare; revisar la política de
snapshots y el tamaño de los discos.

---

## 14. Riesgos y mitigaciones

| ID | Riesgo | Impacto | Mitigación / decisión |
|---|---|---|---|
| R-1 | `vm-stateful-es` se apaga 12×5 (noches y fines de semana) | **Bloqueante**: sin BD/cadena/Redis el hotel no opera fuera de horario | Aprobar VM 24×7 o nodo de estado dedicado para el hotel; excepción de coste |
| R-2 | Datos personales de huéspedes en `us-central1` | **Alto** legal/GDPR | Evaluación legal y DPIA; si no se acepta, excepción de región UE para datos |
| R-3 | No hay Redis ni Cloud SQL; PGA deshabilitado | Alto | Crear `hotel-redis` y base/rol en PostgreSQL existente; Direct VPC Egress; reglas de firewall |
| R-4 | 10/10 Tailscale Services ocupados | Medio | No depender de Tailscale; usar VPC egress e IAP |
| R-5 | API key del RPC expuesta si el navegador llama al gateway | Alto | Proxy `/api/rpc` same-origin con lista blanca y rate limit; key solo en servidor |
| R-6 | Anvil global compartido: reinicios, resets o interferencias de otros proyectos | Alto | Coordinar con la plataforma la persistencia/backups del nodo; filtrar eventos por dirección de contrato, mantener registro de direcciones por release y procedimiento de re-despliegue de contratos si la cadena se restaurara |
| R-7 | Exposición pública de la web y back-office | Alto | LB + Cloud Armor + rate limiting; autenticación/TOTP ya existente; opcional IAP para admin; revisión de cabeceras/CORS |
| R-8 | Presupuesto compartido de 280 EUR/mes | Medio | Min instancias ajustados, staging min=0, alertas de presupuesto, revisión mensual |
| R-9 | Credenciales heredadas o filtradas en el proyecto antiguo | Medio | Generar secretos nuevos, rotar claves on-chain, no reutilizar valores, revocar los antiguos |
| R-10 | Direcciones de contrato incrustadas en el build | Medio | Resolver desde registro/CI con trazabilidad; registrar digest y commit en el ledger |
| R-11 | RPO de backups ~24 h y restauración no probada | Alto | Archiving continuo (WAL-G/pgBackRest) si se aprueba; simulacro de restauración antes de producción |
| R-12 | Punto único de fallo: una sola VM para BD, Redis y cadena | Alto | Snapshots, backups externos, runbook de recuperación; aceptación formal si no se despliega redundancia |
| R-13 | Entrega de alertas de Monitoring no verificada | Medio | Verificar canal de email y hacer prueba real de alerta |
| R-14 | Asistente IA: Vertex AI no habilitado o sin permisos | Bajo/Medio | Habilitar API `aiplatform.googleapis.com`; `sa-hotel-web` con `roles/aiplatform.user`; alternativa proveedor con API key |
| R-15 | Un solo repositorio produce 4 servicios; pipeline central debe soportar despliegues múltiples | Medio | Coordinar con la plataforma el trigger multi-servicio y el orden; validar en staging |
| R-16 | El Anvil global no es una red de producción | Medio | Aceptar para piloto; documentar que la producción real requeriría red persistente (Polygon/Besu) fuera de este alcance |

---

## 15. Decisiones solicitadas

| # | Decisión | Opciones | Recomendación |
|---|---|---|---|
| D-1 | Disponibilidad del nodo de estado | 24×7 en `vm-stateful-es` / no producción | 24×7 (imprescindible) |
| D-2 | Región y residencia de datos | Aceptar `us-central1` / excepción UE | Evaluar legalmente; para datos de huéspedes, UE si es obligatorio |
| D-3 | Ruta de despliegue | Híbrida Cloud Run + VM stateful / todo en VM | Híbrida (menor coste y alineada con la política) |
| D-4 | Exposición de la web pública | LB + Cloud Armor / Funnel / otro | LB + Cloud Armor + cert gestionado |
| D-5 | Anvil | Compartir `evm-anvil` (global) / instancia dedicada | **Anvil global de la plataforma** (no crear instancia nueva) |
| D-6 | Redis | Contenedor `hotel-redis` / Memorystore | Contenedor (coherente con la plataforma; revisar memoria) |
| D-7 | Backups y RPO | 24 h actual / archiving continuo ~1 h | Archiving continuo para producción |
| D-8 | Dominio público y staging | Definir dominio definitivo y subdominio de staging | Dominio del hotel + staging con IAP |
| D-9 | Proveedor del asistente | Vertex AI con ADC / gateway LLM / API key | Vertex AI con ADC y `sa-hotel-web` |
| D-10 | Techo de coste | Valor máximo mensual incremental | Fijar 110 EUR/mes y revisar |

---

## 16. Plan de ejecución

| Fase | Actividades | Responsable | Criterio de salida | Estimación |
|---|---|---|---|---|
| F0 · Aprobación | Este documento; decisiones §15; MR inicial al catálogo; solicitud de `PlatformGrant`; MR de excepción de exposición pública | Plataforma + proyecto | Decisiones firmadas y MR abiertos | 3–5 días |
| F1 · Habilitación | SAs y permisos; secretos nuevos; catálogo de los 4 servicios; `PlatformGrant`; Direct VPC Egress + firewall/UFW; 24×7; LB/Cloud Armor/DNS | Plataforma (break-glass auditado) | Recursos provisionados y catálogo aprobado | 3–5 días |
| F2 · Datos y cadena | Base/rol `hotel_nft`; `hotel-redis`; acceso al Anvil global (`evm-anvil`); despliegue de contratos; registro; operadores; backups | Proyecto + plataforma | Contratos y BD operativos; registro sincronizado | 2–3 días |
| F3 · CI/CD | Adaptaciones §6; pipeline de build/push con digest; trigger central; adaptador stateful; staging desplegado | Proyecto | 4 servicios en staging con health OK y ledger escrito | 2–3 días |
| F4 · Validación | E2E navegador, wallet, check-in, reventa/subasta, worker/emails, carga, restauración, a11y y seguridad básica | Proyecto | Criterios de aceptación verdes; restore probado | 3–5 días |
| F5 · Producción y hypercare | Despliegue productivo aprobado; DNS; observabilidad; runbook; soporte y desmantelamiento del antiguo | Ambos | Health OK, alertas activas, ledgers correctos, runbook entregado | 2–3 días |

---

## 17. Criterios de aceptación

1. Los cuatro servicios están en el catálogo central, desplegados por el pipeline central con
   digest inmutable y con fila en el Deployment Ledger.
2. `GET /health` (web) y `/health` de worker, mcp y monitor responden 2xx tras el despliegue; no
   filtran secretos.
3. La tienda pública es accesible por HTTPS con dominio y Cloud Armor; el back-office exige
   autenticación y no hay `allow_unauthenticated` en los servicios internos.
4. Ningún secreto existe en el repositorio, CI, imagen, catálogo visible o logs; la API key del
   RPC no está en el bundle del navegador.
5. El worker procesa eventos de la cadena, emails y anclajes contra la cadena del hotel; los
   schedulers no se detienen por scale-to-zero.
6. Restauración de `hotel_nft` desde backup/snapshot probada y documentada; RPO/RTO acordados.
7. Runbook y contactos actualizados; alertas verificadas; rollback de Cloud Run documentado y
   probado.
8. La validación funcional (E2E del proyecto) pasa en staging y en producción; guardianes de
   documentación y arquitectura en verde.
9. El proyecto antiguo queda desmantelado o en solo lectura según el acuerdo, sin tráfico.

---

## Anexo A — Variables de entorno clave en el destino

| Variable | Valor / origen | Consumidor |
|---|---|---|
| `RPC_URL` | `http://10.20.0.11:8545` (o URL del rpc-gateway interno) | worker, mcp, web (servidor) |
| `CHAIN_ID` | `31337` | todos |
| `CONTRACT_ADDRESS` | Dirección de `HotelNights` en la cadena nueva | worker, mcp, web |
| `DEPLOYMENT_BLOCK` | Bloque de despliegue de `HotelNights` | worker, web |
| `HOTEL_OPERATIONS_CONTRACT_ADDRESS` / `HOTEL_OPERATIONS_DEPLOYMENT_BLOCK` | Contrato de operaciones y bloque | web, worker, mcp |
| `NEXT_PUBLIC_RPC_URL` | `https://<dominio-web>/api/rpc` | web (build) |
| `NEXT_PUBLIC_CHAIN_ID` | `31337` | web (build) |
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | Dirección de `HotelNights` | web (build) |
| `NEXT_PUBLIC_DEPLOYMENT_BLOCK` | Bloque de despliegue | web (build) |
| `NEXT_PUBLIC_AUCTION_ADDRESS` / `_DEPLOYMENT_BLOCK` | `NightAuction` y bloque | web (build) |
| `NEXT_PUBLIC_FAUCET_ADDRESS` | vacío en producción (opcional en staging) | web (build) |
| `NEXT_PUBLIC_SITE_URL` | Dominio público | web (build) |
| `DATABASE_URL` | URL de `hotel_nft` (Secreto `hotel-database-url`) | web, worker, mcp |
| `REDIS_URL` | URL de `hotel-redis` (Secreto `hotel-redis-url`) | web, worker |
| `SESSION_SECRET`, `JWT_SECRET`, `TICKET_SIGNING_SECRET`, `CHECKIN_SECRET_KEY`, `AES_SECRET_KEY` | Secretos nuevos | web, worker |
| `MCP_SHARED_SECRET`, `MCP_BASE_URL` | Secreto compartido y URL interna del MCP | web, mcp |
| `HOTEL_RPC_API_KEY` | API key del gateway RPC (solo servidor) | web |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Proveedor SMTP | worker, monitor |
| `ASSISTANT_PROVIDER=vertex`, `VERTEX_MODEL=gemini-3-flash-preview`, `VERTEX_LOCATION=global`, `GOOGLE_CLOUD_PROJECT=plataforma-anlu-es` | ADC con `sa-hotel-web` | web |
| `MINTER_RELAYER_PRIVATE_KEY`, `ANCHOR_RELAYER_PRIVATE_KEY`, `BURNER_WALLET_PRIVATE_KEY`, `RECEPTION_WALLET_PRIVATE_KEY` | Secretos de operación; solo los necesarios | worker |

## Anexo B — Fuentes consultadas

- `RepoTecnico/entornos_globales.md` (estado anterior y variables del proyecto)
- `RepoTecnico/DESPLIEGUE_INICIAL.md` (despliegue vigente en el proyecto antiguo)
- `infra/gcp/README.md` y `infra/gcp/70-deploy-apps.sh`
- `Dockerfile`, `apps/web/package.json`, `apps/worker/package.json`, `apps/mcp/package.json`,
  `apps/monitor/package.json`
- `packages/shared/src/db/schema.sql`, `packages/shared/src/db/migrator.ts`
- `../../Requisitos_para_Desplegar_Proyectos_v1.0.md`
- `../../Propuesta_Mecanismo_Despliegues_Globales_v1.1.md`
- `../../Informe_Infraestructura_GCP_anlucorporationses_2026-12-16.md`

---

**Fin de la propuesta.**
