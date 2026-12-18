# Aprovisionamiento stateful de V0 (2026-12-18)

| | |
|---|---|
| **Fecha** | 2026-12-18, ~17:20–17:35 UTC |
| **Autorización** | Responsable del proyecto: acceso temporal a `vm-stateful-es` y provisión de DB/Redis/Anvil |
| **Acceso** | `gcloud compute ssh --tunnel-through-iap` (OS Login) y túneles SSH locales para Anvil/PostgreSQL |
| **Alcance** | PostgreSQL (`hotel_nft`/`hotel_app`), Redis (`hotel-redis`), reglas de red y secretos asociados |
| **Clasificación** | Interna. **No contiene secretos.** |

## 1. PostgreSQL

- Base `hotel_nft` y rol `hotel_app` creados en el PostgreSQL de `vm-stateful-es` (contenedor
  `postgres`, pgvector/pg17). El rol es `NOSUPERUSER NOCREATEDB NOCREATEROLE` y es dueño de la base.
- Exposición interna en `10.20.0.6:5432`. Se añadió `role hotel_app` con contraseña nueva (no se
  reutiliza ninguna del entorno anterior).
- Migraciones ejecutadas con el script del proyecto: `Migraciones ejecutadas correctamente`.
- Verificación: **61 tablas** en `public`; extensión `pgcrypto` instalada; conexión autenticada con
  `hotel_app` comprobada. La consulta de verificación usa `127.0.0.1` desde el contenedor; la
  conexión desde la VPC usa `10.20.0.6`.
- Secreto creado: `hotel-database-url`, con `secretAccessor` para `sa-hotel-web`,
  `sa-hotel-worker`, `sa-hotel-mcp` y `sa-hotel-deployer`.

## 2. Redis

- Contenedor `hotel-redis` (`redis:7`) en `vm-stateful-es`, creado con
  `/srv/compose/hotel/docker-compose.hotel-redis.yml` (fuera del compose principal de la VM).
- Escucha en `10.20.0.12:6379` y en la red `docker_db_net` con IP fija `172.30.240.13`.
- `requirepass` desde el secreto Docker `/dev/shm/secrets/hotel_redis_password` (no está en el
  compose); `appendonly yes`, `appendfsync everysec`, `save 60 1`; volumen `hotel_redis_data`.
- Healthcheck `redis-cli ping` con autenticación: estado **healthy**.
- Verificado: `PING` con clave → `PONG`; `PING` sin clave → `NOAUTH Authentication required`;
  `CONFIG GET appendonly` → `yes` y `save` → `60 1`.
- Secreto creado: `hotel-redis-url`, con `secretAccessor` para `sa-hotel-web`,
  `sa-hotel-worker` y `sa-hotel-deployer`.

## 3. Red

- GCP: nueva regla `allow-hotel-stateful-from-workloads` en `vpc-microservices-net`,
  `INGRESS`, prioridad 1000, origen `10.20.0.0/24`, tag `stateful-node`, puertos TCP 5432, 6379
  y 8545.
- UFW en la VM: permitidas las entradas desde `10.20.0.0/24` a los puertos 5432, 6379 y 8545.
- El pipeline central de `plataforma-cicd` admite ya `spec.runtime.vpc` (Direct VPC egress) y
  los manifiestos `hotel-*-staging` declaran `vpc-microservices-net` / `subnet-workloads` /
  `private-ranges-only` (MR !2 fusionado; MR !3 con la configuración de staging).

## 4. Anvil global y secretos adicionales

- `evm-anvil` (10.20.0.11:8545, chainId 31337) estaba operativo; no se reinició ni se creó nodo.
- Creado `hotel-admin-private-key` (EOA administradora/deployer, D-12), accesible solo para
  `sa-gitlab-deployer`. La EOA recibió 100 ETH de la cuenta de desarrollo de Anvil (cuenta 0)
  para gas.
- Creado `hotel-rpc-api-key` con el valor del gateway RPC de la plataforma (verificado por hash
  contra `/dev/shm/secrets/faucet_api_key`; es la clave con la que Caddy autentica `/eth`); con
  `secretAccessor` para `sa-hotel-web` y el deployer. La API directa al Anvil global no la exige,
  pero el proxy de la web la enviará.

## 5. Pendiente

- Backups/snapshots de `hotel_nft` y Redis y confirmación de los del Anvil global (F5-T5).
- `hotel-llm-gateway-api-key` (y URL/usuario del gateway OpenCode): no se solicita para V0; el
  asistente queda deshabilitado.
- Variables y secrets de V1 (VAPID, etc.) según se autoricen.
- Rotación de la clave administradora (D-12) y revisión de roles antes de producción.

## 6. Comprobaciones de acceso

- `gcloud compute ssh vm-stateful-es --tunnel-through-iap` funciona con `anlucorporationses@gmail.com`.
- Túnel SSH local temporal `-L 18545:10.20.0.11:8545` usado para las operaciones de contratos;
  túnel `-L 15432:10.20.0.6:5432` usado para las migraciones. Ambos se cerraron al terminar.
