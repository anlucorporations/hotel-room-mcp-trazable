# 04 · Despliegue — 09 · Entorno `plataforma-txbarlovento` (versión literal)

> **Para quién**: personal técnico y de operación del Hotel Marina del Sol.
> **Entorno**: proyecto de Google Cloud `plataforma-txbarlovento` (región `europe-west1`,
> release vigente **`v4-txblv-9`, de 2026-11-18**), operado por la cuenta `txbarlovento@gmail.com`.
> **Regla de seguridad**: aquí solo se nombran los secretos (sus nombres en Secret Manager).
> Nunca se escribe su contenido ni tokens.

---

## Empezar en 5 minutos

Con esto compruebas en un minuto que todo el entorno está vivo. Abre estas 4 URLs:

1. **Web pública** (la que vería el cliente):
   <https://hotel-mcp-web-173076294289.europe-west1.run.app>
   Debe cargar la web del hotel.
2. **Salud del worker** (indexador, correo, quema):
   <https://hotel-mcp-worker-173076294289.europe-west1.run.app/health>
   Debe decir `ok`, con `lag 0` y `emailDegraded=false`.
3. **Salud del MCP** (motor de reglas/IA):
   <https://hotel-mcp-mcp-173076294289.europe-west1.run.app/health>
   Debe decir `ok`.
4. **Cadena (bloques avanzando)**, en una terminal:
   ```bash
   cast block-number --rpc-url https://hotel-anvil-proxy-173076294289.europe-west1.run.app
   cast chain-id --rpc-url https://hotel-anvil-proxy-173076294289.europe-west1.run.app
   ```
   El número de bloque debe subir cada pocos segundos y `chain-id` debe ser `31337`.

Si las 4 están bien, el entorno está completo y operativo.
Si alguna falla, ve a la sección «Qué hacer si algo falla» al final de este manual.

<!-- GENERAR_IMAGEN: doc-arquitectura-txblv.png -->
```mermaid
flowchart LR
  subgraph Cliente["Navegador / usuario"]
    U[Web del hotel]
  end
  subgraph GCP["GCP plataforma-txbarlovento · europe-west1"]
    WEB[hotel-mcp-web<br/>Cloud Run]
    MCP[hotel-mcp-mcp<br/>Cloud Run]
    WORKER[hotel-mcp-worker<br/>Cloud Run]
    PROXY[hotel-anvil-proxy<br/>Cloud Run nginx]
    MONITOR[hotel-mcp-monitor<br/>worker pool sin HTTP]
    PG[(PostgreSQL 18 en Docker<br/>hotel-postgres · VM vm-databases<br/>10.140.0.2:5433)]
    REDIS[(Redis 7 en VM<br/>hotel-mcp-redis · 10.10.0.10)]
    VPC[VPC hotel-mcp-vpc]
  end
  subgraph Externo["VM externa vm-blockchain"]
    PROXYTCP[Proxy TCP :8546]
    ANVIL[Anvil chainId 31337 :8545<br/>interfaz Tailscale]
  end
  U --> WEB
  U -- RPC público --> PROXY
  WEB --> MCP
  WEB -- peering VPC --> PG
  WEB --> REDIS
  MCP -- peering VPC --> PG
  MCP --> REDIS
  WORKER -- peering VPC --> PG
  WORKER --> REDIS
  WORKER -- lee bloques --> ANVIL
  PROXY -- peering VPC --> PROXYTCP
  PROXYTCP --> ANVIL
  MONITOR -- sondea /health --> WORKER
  MONITOR -- sondea /health --> MCP
  MONITOR -- avisa por correo --> MAIL[txbarlovento@gmail.com]
```

---

## Tema 1 — Arquitectura: qué corre y dónde

### 1.1 — Lo que hay en el entorno, en una tabla

| Plano | Qué es | Dónde vive |
|---|---|---|
| Página pública | `hotel-mcp-web`, `hotel-mcp-mcp`, `hotel-anvil-proxy` | Cloud Run, región `europe-west1` |
| Trabajos internos | `hotel-mcp-worker` (revisa correos, quema de noches, indexador) | Cloud Run, `europe-west1` |
| Vigilancia | `hotel-mcp-monitor` (mira las salud y avisa por correo) | Worker pool de Cloud Run |
| Base de datos | **PostgreSQL 18 en Docker** (`hotel-postgres`) en la VM `vm-databases`, IP interna `10.140.0.2`, puerto **5433** | Red privada por peering (la Cloud SQL antigua quedó **retirada** el 2026-11-16) |
| Caché y sesiones | Redis 7.0.15 en una VM pequeña (`hotel-mcp-redis`, IP 10.10.0.10) | Red privada |
| Cadena de bloques | Anvil (chainId `31337`) en una VM externa (`vm-blockchain`) | Tailscale + un proxy TCP |
| Imágenes | Registro Docker del proyecto | Artifact Registry |
| Claves y contraseñas | Secret Manager (nombres con prefijo `hotel-`) | GCP |

### 1.2 — Los servicios de Cloud Run y sus URLs

Release vigente **`v4-txblv-9`** (2026-11-18); URLs estables por servicio:

| Servicio | Revisión vigente | URL | Cómo saber si está bien |
|---|---|---|---|
| web | `hotel-mcp-web-00019-jem` (imagen `web:v4-txblv-9`, 100 % del tráfico; manuales y `/ayuda` actualizados en producción) | <https://hotel-mcp-web-173076294289.europe-west1.run.app> | carga y `READY` (postgres/redis/RPC UP) |
| worker | `hotel-mcp-worker-00025-mez` (imagen `worker:v4-txblv-6`) | <https://hotel-mcp-worker-173076294289.europe-west1.run.app> | `/health` = `ok`, lag 0, `emailDegraded=false` |
| mcp | `hotel-mcp-mcp-00006-guz` (imagen `mcp:v4-txblv-6`) | <https://hotel-mcp-mcp-173076294289.europe-west1.run.app> | `/health` = `ok` |
| proxy de la cadena | `hotel-anvil-proxy` | <https://hotel-anvil-proxy-173076294289.europe-west1.run.app> | chainId 31337 y bloques avanzando |

Para **volver atrás en la web**: revisión anterior `hotel-mcp-web-00017-loh`
(`v4-txblv-8`). El despliegue de `v4-txblv-9` fue **solo de la web** (commit `06e2033`,
promoción con la doble `update-traffic --to-latest`). Histórico: `v1-txblv` …
`v4-txblv-8` (la `v4-txblv-8` fue la primera con las 13 rutas de back-office nuevas en la
suite de accesibilidad).

Detalles sencillos:

- Cada despliegue crea una **revisión** (una copia) del servicio.
- Regla de la casa: cuando una revisión nueva va bien, **borra la anterior**.
  Así no se acumulan copias ni confusiones de tráfico.
- **Despliegue canario obligatorio**: se publica la revisión nueva **sin tráfico**
  (`70-deploy-apps.sh --canary`), se comprueba su URL, y después se promueve con **DOS**
  comandos `gcloud run services update-traffic --to-latest` seguidos (uno solo ha dejado
  revisiones sin servir; es un patrón conocido y probado en cada release desde `v4-txblv-6`).
- Los servicios solo salen a internet por la red privada cuando toca
  (configuración "Direct VPC egress" restringida a rangos privados).
- Escalado: el worker siempre está encendido (mínimo 1); mcp y web se apagan si
  no hay tráfico y arrancan solos.

### 1.3 — La red, explicada fácil

1. Hay una **red privada** (VPC `hotel-mcp-vpc`) con una subred `10.10.0.0/24`.
   Ahí vive la VM de Redis y por ahí salen los servicios de Cloud Run.
2. La base de datos vive en otra VM (`vm-databases`, IP interna `10.140.0.2`) en la red
   `plataforma-vpc`. **No tiene IP pública**: nadie la puede alcanzar desde internet.
   Cloud Run llega hasta ella por el **puente** entre las dos redes (peering
   `peer-plataforma`) y una regla de firewall que solo abre el puerto 5433.
3. Ese mismo **puente** (peering) es lo que deja llegar a Cloud Run hasta la cadena de bloques.
4. La cadena es un Anvil que corre en una VM externa (`vm-blockchain`) y solo
   escucha por Tailscale. Un pequeño proxy TCP (puerto 8546, IP `10.140.0.4`) la expone al
   puente, y el servicio `hotel-anvil-proxy` de Cloud Run la expone como HTTPS público.
   El navegador del cliente habla solo con ese HTTPS público.

**Lección importante (histórica, de cuando la base era Cloud SQL)**: el puente de los
servicios de Google no es transitivo. Desde otra red no puedes llegar "de rebote"; siempre
hace falta un puente preparado a propósito. Ver «Incidencias».

### 1.4 — La base de datos (PostgreSQL 18 en Docker, VM `vm-databases`)

> **Ya NO es Cloud SQL** (migrado el 2026-11-16). La instancia Cloud SQL `hotel-mcp-pg`
> quedó **retirada**; solo se cita como historia de la migración.

- La BD vive en un **contenedor Docker** llamado `hotel-postgres` (imagen `postgres:18`)
  dentro de la VM `vm-databases` (IP interna `10.140.0.2`).
- Se entra por SSH a la VM; el contenedor abre el puerto **5433**
  (el 5432 de esa VM lo ocupa otro PostgreSQL compartido).
- Base de datos `hotel_nft`, usuario `hotel_admin` (misma contraseña del secreto
  `hotel-database-url` v2).
- La extensión `pgcrypto` está instalada (la necesita el sistema).
- Los servicios la usan con el secreto `hotel-database-url` (URL completa por red privada).
- **Sin copia de seguridad automática** (al salir de Cloud SQL se perdió el backup gestionado):
  el respaldo es por **volcados manuales hacia un bucket**, y el cron que los automatice está
  **pendiente de confirmar**.

### 1.5 — Redis

- VM pequeña `hotel-mcp-redis` (IP interna 10.10.0.10), sin IP pública.
- Redis 7.0.15 con contraseña. Solo acepta conexiones desde la subred privada
  (puerto 6379).
- La URL completa (con contraseña) vive en el secreto `hotel-redis-url`.
- Para entrar por SSH se usa IAP (túnel de Google), no IP pública.
- Anécdota: al principio Redis solo escuchaba "en sí mismo" (`bind 127.0.0.1`)
  y los servicios recibían "conexión rechazada". Se cambió a `bind 0.0.0.0`
  manteniendo la contraseña: la única protección real es el firewall de la subred.

### 1.6 — La cadena de bloques (Anvil 31337)

- La cadena vigente es el **Anvil global** de la VM `vm-blockchain`, con `chainId 31337`.
  (La red antigua Besu de Codecrypto, con `81234`, quedó **retirada** del código y de la
  operación en la release `v4-txblv-6`; solo se cita como historia.)
- Contratos desplegados (registro `packages/shared/deployments/31337.json`):
  - `HotelNights`: `0x3829e9ca6a17E3530233FF376F5DF3B1261373FC` (bloque 6803).
  - `NightAuction` (subastas): `0x27f82c0a31FA30c827bd31d978c65e22B82D2f02` (bloque 6812).
  - Grifo de pruebas: **no desplegado** en la cadena vigente (el registro no tiene campo `faucet`; RF-19 pendiente).
  - Roles: admin/minter/pauser = acct1, quemador = acct2, recepción = acct3.
  Las claves de estas cuentas están fuera del repositorio (archivo local con permisos 600).
- El 2026-11-17 se reiniciaron los saldos de las 10 cuentas del Anvil a **10 ETH cada una**
  (verificado on-chain el 2026-11-18; la cifra «10.000 ETH» citada al inicio fue una
  sobrestimación del registro), sin reiniciar el nodo: los contratos del hotel y de subastas
  quedaron **intactos** (registro en `RepoTecnico/BaseOperaciones/cuentas_anvil.md`).
- El navegador usa el RPC público del proxy (`hotel-anvil-proxy`), no la red privada.

### 1.7 — Secretos (nombres, nunca contenido)

Todos viven en Secret Manager de este proyecto. Regla del script: si un secreto
ya existe, NO se rota solo; la rotación es manual:

```bash
gcloud secrets versions add <NOMBRE> --data-file=-
```

Lista de secretos y para qué sirven:

| Secreto | Para qué |
|---|---|
| `hotel-db-password` | Contraseña de la base de datos (valida contra `hotel-postgres` en `vm-databases`) |
| `hotel-database-url` | URL completa de la base de datos (DSN privado, versión v2 = `10.140.0.2:5433/hotel_nft`) |
| `hotel-redis-url` | URL de Redis con contraseña |
| `hotel-session-secret` | Sesiones de la web |
| `hotel-jwt-secret` | Tokens JWT |
| `hotel-ticket-signing-secret` | Firma de resguardos |
| `hotel-checkin-secret-key` | Clave de check-in |
| `hotel-aes-secret-key` | Cifrado de credenciales MFA/TOTP (obligatoria) |
| `hotel-vapid-private-key` | Notificaciones push web |
| `hotel-reception-private-key` | Wallet de recepción (check-in) |
| `hotel-burner-private-key` | Quema programada diaria |
| `hotel-relayer-private-key` | Botón «Quemar» manual del panel |
| `hotel-minter-relayer-private-key` | Relayer de minteo |
| `hotel-mcp-shared-secret` | Autenticación web → MCP |
| `hotel-smtp-password` | Token de correo (Mailtrap Sending) |
| `opcode-gateway-api-key` | Clave del gateway de IA OpenCode (asistente vigente) |

**Nunca** pegues el contenido de un secreto en correos, tickets o este manual.

### 1.8 — Identidades (cuentas de servicio)

- `hotel-mcp-run`: la identidad que usan todos los servicios de Cloud Run.
  Puede leer secretos, usar la red privada y escribir logs. (Tiene un rol de Cloud SQL del
  montaje antiguo que ya no se usa: la BD vigente es el PostgreSQL de `vm-databases`.)
- `ci-deployer`: la identidad que usan los despliegues automáticos (CI/CD).
  Puede publicar imágenes y desplegar en Cloud Run.
- No hay claves JSON de estas cuentas: la CI entra por Workload Identity
  Federation (OIDC de GitHub/GitLab), solo para el repo
  `anlucorporations/hotel-room-mcp-trazable`.

---

## Tema 2 — Despliegue paso a paso (con los comandos reales)

### 2.1 — Preparar la plataforma (una vez por entorno)

Los scripts de `infra/gcp/` se configuran con variables. Para este entorno, los
valores reales son:

| Variable | Valor en txbarlovento |
|---|---|
| `GCP_PROJECT_ID` | `plataforma-txbarlovento` |
| `GCP_PROJECT_NUMBER` | `173076294289` |
| `GCP_REGION` | `europe-west1` |
| `GCP_BILLING_ACCOUNT` | `01E9E1-5892F8-EC5643` |
| `GCP_SQL_VERSION` | `POSTGRES_18` |
| `GCP_CHAIN_ID` | `31337` |

Pasos que se ejecutaron (en orden), y qué dejó cada uno:

1. `00-bootstrap-project.sh` — **se saltó**: el proyecto ya existía con facturación.
2. `10-enable-apis.sh` — activó las APIs necesarias (Cloud Run, Artifact Registry,
   Cloud Build, Secret Manager, VPC, Compute).
3. `20-iam-and-wif.sh` — creó las cuentas `hotel-mcp-run` y `ci-deployer` y el
   acceso de la CI sin claves.
4. `30-artifact-registry.sh` — creó el registro Docker `hotel-mcp`.
5. `40-cloud-sql.sh` — red privada + peering + (histórico) la instancia Cloud SQL que
   después quedó retirada: desde el 2026-11-16 la BD vigente es el PostgreSQL 18 en
   Docker de la VM `vm-databases`.
6. `50-secrets.sh` — creó los secretos base (ver lista del Tema 1).
7. `60-cloud-run.sh` — servicio de prueba de plataforma (privado).

<!-- GENERAR_IMAGEN: doc-flujo-despliegue-txblv.png -->
```mermaid
flowchart TD
  A[Variables de entorno<br/>proyecto + región + tag] --> B[10-60<br/>APIs, IAM, registro, SQL, secretos]
  B --> C[f8-build-images.sh --execute<br/>construye 4 imágenes con el tag de release<br/>vigente v4-txblv-9]
  C --> D[70-deploy-apps.sh<br/>worker → mcp → web]
  D --> E[deploy-monitor.sh<br/>crea/actualiza el vigilante]
  E --> F[Verificar: 3 URLs de salud + bloques avanzando]
  F -- algo falla --> G[Ver Tema 4 · Incidencias]
  F -- todo ok --> H[Entorno operativo]
```

### 2.2 — Construir las imágenes (cuando cambia el código)

Las 4 imágenes (web, worker, mcp, monitor) se construyen con Cloud Build.
Por defecto el script **simula**; añade `--execute` para construir de verdad.

Comando real de la release vigente, desde la raíz del repositorio
(el primer despliegue histórico usó el tag `v1-txblv`; el patrón es el mismo.
El despliegue de `v4-txblv-9` fue **solo de la web** — para redesplegar worker, mcp o
monitor sigue el mismo patrón con el tag vigente):

```bash
GCP_PROJECT_ID=plataforma-txbarlovento GCP_REGION=europe-west1 \
GCP_CHAIN_ID=31337 \
GCP_CHAIN_RPC_URL=https://hotel-anvil-proxy-173076294289.europe-west1.run.app \
GCP_WEB_URL=https://hotel-mcp-web-173076294289.europe-west1.run.app \
GCP_IMAGE_TAG=v4-txblv-9 \
bash infra/gcp/f8-build-images.sh --execute
```

Notas:

- `--only=<servicio>` reconstruye solo lo que cambió.
- La **subasta sí existe** en este entorno: el contrato `NightAuction`
  (`0x27f82c0a31FA30c827bd31d978c65e22B82D2f02`) va inyectado en la web vigente.

### 2.3 — Desplegar las aplicaciones

Despliega en orden: **worker → mcp → web** (la web necesita las URLs de los otros).

Comando real del despliegue de la release vigente, desde la raíz del repositorio
(el primer despliegue histórico usó el tag `v1-txblv`):

```bash
GCP_PROJECT_ID=plataforma-txbarlovento GCP_PROJECT_NUMBER=173076294289 \
GCP_REGION=europe-west1 GCP_CHAIN_ID=31337 \
GCP_CHAIN_RPC_URL=https://hotel-anvil-proxy-173076294289.europe-west1.run.app \
GCP_WEB_URL=https://hotel-mcp-web-173076294289.europe-west1.run.app \
GCP_IMAGE_TAG=v4-txblv-9 GCP_ADMIN_EMAIL=txbarlovento@gmail.com \
GCP_SMTP_MODE=live GCP_SMTP_USER=api \
GCP_SMTP_FROM="Hotel Marina del Sol <reservas@demomailtrap.co>" \
ENABLE_BURN_SCHEDULER=1 ENABLE_RELAYER_BURN=1 \
bash infra/gcp/70-deploy-apps.sh --canary
```

Qué activa cada cosa:

- **Correo en vivo (SMTP)**: usa Mailtrap con el token del secreto
  `hotel-smtp-password`. El remitente actual es demo
  (`reservas@demomailtrap.co`); ver Tema 3.
- **Quema programada diaria**: `ENABLE_BURN_SCHEDULER=1` exige el secreto
  `hotel-burner-private-key`. Si falta, el despliegue para con error (no sigue en silencio).
- **Quema manual**: `ENABLE_RELAYER_BURN=1` exige `hotel-relayer-private-key`.
- **Check-in**: se activa solo si existe `hotel-reception-private-key`.
  Sin ella, el check-in responde "no configurado" (503).
- **Notificaciones push**: exigen `hotel-vapid-private-key`.
- **Asistente IA**: usa el **gateway OpenCode de la plataforma** (proveedor vigente
  `opencode`), que vive en la VM `vm-dsh-dev` (`10.140.0.3:4090`, por la red privada), con el
  modelo `opencode-go/claude-haiku-5-5`, la clave del secreto `opcode-gateway-api-key`, un
  límite de 60 s por llamada y un presupuesto máximo de **5 USD al mes** (modo estricto).
  La alternativa Vertex (Gemini) sigue existiendo en el código, pero **no es la vigente**.

**Cómo se promueve el canario (imprescindible)**: publicar sin tráfico con `--canary`,
comprobar la URL de la revisión (`/health/ready` y rutas clave) y luego promover con **DOS**
comandos:

```bash
gcloud run services update-traffic <servicio> --region=europe-west1 --to-latest
gcloud run services update-traffic <servicio> --region=europe-west1 --to-latest
```

Un solo comando ha dejado revisiones sin servir: el segundo es imprescindible (patrón conocido
en cada release desde `v4-txblv-6`). Para volver atrás: revisión anterior de cada servicio.

Extras útiles del script: `--only=<servicio>` para desplegar uno solo, y
`--canary` para publicar una revisión sin tráfico.

Cada servicio monta solo los secretos que necesita (worker: base de datos,
Redis, push, SMTP, quemadora; mcp: base de datos y Redis; web: casi todos).

### 2.4 — Desplegar el vigilante (monitor)

En este proyecto el vigilante **no existía** y hubo que crearlo (en el proyecto
antiguo ya estaba). No tiene web: sondea los salud del worker y del mcp y avisa
por correo a `txbarlovento@gmail.com` si algo cae.

Comando real, desde la raíz del repositorio:

```bash
bash infra/gcp/deploy-monitor.sh \
  europe-west1-docker.pkg.dev/plataforma-txbarlovento/hotel-mcp/monitor:v4-txblv-3
```

(Detalle técnico: se hace por la API REST de Cloud Run porque el comando
`gcloud run worker-pools update` falla con este SDK.)

### 2.5 — Datos operativos (habitaciones, operadores, noches)

La inyección de datos se completó el 2026-11-12 y dejó la plataforma **completa**:
50 habitaciones, 6 noches vendidas en primaria, 1 reventa con royalty, y los
operadores `admin@hotel.es` y `recepcion@hotel.es` con contraseña + código TOTP +
8 códigos de rescate. Las credenciales de operadores se imprimieron **una sola
vez**; no se pueden volver a mostrar.

Cómo se hizo (resumen del patrón, si hiciera falta repetirlo):

1. RPC de la cadena: por el proxy público (chainId 31337).
2. Base de datos: en la inyección histórica (2026-11-12, cuando la BD era Cloud SQL) se usó
   un Auth Proxy temporal + túnel IAP; **recursos temporales retirados al terminar**. Hoy la
   BD vigente es el PostgreSQL de `vm-databases` (10.140.0.2:5433), alcanzable por el peering
   entre redes (ver Tema 1, §1.4).
3. `AES_SECRET_KEY` se toma del secreto `hotel-aes-secret-key`.
4. Siempre ejecutar primero en simulación (dry-run) y después en modo real.

El job `hotel-mcp-inject-data` de Cloud Run quedó creado pero **sin usar**: le
falta `AES_SECRET_KEY` en su configuración y su acceso a la base de datos no
está resuelto. Si se quiere usar, primero arregla eso.

---

## Tema 3 — Operación diaria

<!-- GENERAR_IMAGEN: doc-operacion-txblv.png -->
```mermaid
flowchart TD
  M[(Cada día)] --> A[Mirar las 3 URLs de salud<br/>y que los bloques avancen]
  A -- ok --> B[¿Hay avisos del monitor<br/>en txbarlovento@gmail.com?]
  B -- no --> C[No hay nada que hacer]
  A -- falla algo --> D[Ver Tema 4 · Qué hacer si algo falla]
  subgraph Automatico["Ya funciona solo"]
    Q1[12:00 Europe/Madrid<br/>quema programada de noches]
    Q2[Monitor sondea /health<br/>y avisa por correo]
    W[Worker indexa la cadena<br/>y envía correos]
  end
```

### 3.1 — Comprobaciones de cada día

1. Abre las 3 URLs de salud (ver «Empezar en 5 minutos»).
2. Comprueba que los bloques avanzan (comando `cast block-number`).
3. Revisa el correo `txbarlovento@gmail.com`: si el vigilante detectó algo, ahí avisa.
4. Si todo está bien, no hay nada más que hacer.

El `/health` del worker debe decir: `ok`, `lag 0` (la cadena está al día) y
`emailDegraded=false` (el correo va bien).

### 3.2 — Correo saliente (importante, limitación actual)

- Proveedor: Mailtrap Sending, en modo **live** (real). Verificado y funcionando
  (revisión `hotel-mcp-worker-00004-5vg`).
- **Limitación actual**: el remitente es `reservas@demomailtrap.co`, un dominio
  demo de Mailtrap. Ese remitente **solo entrega al correo dueño de la cuenta
  Mailtrap** (`txbarlovento@gmail.com`). Los avisos de venta se envían y no se
  pierden, pero **un cliente real no los recibe** todavía.
- Causa: el dominio del hotel (`hotelmarinadelsol.es`) no está verificado (a
  fecha 2026-11-12 ni siquiera está registrado).
- Ritmo: el plan gratuito limita a ~1 correo cada 11 segundos. Es normal.

**Cómo arreglarlo cuando el cliente tenga el dominio (5 pasos):**

1. En Mailtrap (Settings → Sending → Domains): añadir el dominio del hotel y
   copiar los registros DNS que pide.
2. En el registrador del dominio: publicar esos registros DNS y esperar
   propagación (se comprueba con `dig`).
3. En Mailtrap: pulsar «Verify» hasta que quede verde.
4. Redesplegar el worker con el remitente real, desde la raíz del repositorio:

   ```bash
   GCP_PROJECT_ID=plataforma-txbarlovento GCP_PROJECT_NUMBER=173076294289 \
   GCP_REGION=europe-west1 GCP_CHAIN_ID=31337 \
   GCP_CHAIN_RPC_URL=https://hotel-anvil-proxy-173076294289.europe-west1.run.app \
   GCP_WEB_URL=https://hotel-mcp-web-173076294289.europe-west1.run.app \
   GCP_IMAGE_TAG=v4-txblv-9 GCP_ADMIN_EMAIL=txbarlovento@gmail.com GCP_SMTP_MODE=live \
   GCP_SMTP_USER=api GCP_SMTP_FROM="Hotel Marina del Sol <reservas@hotelmarinadelsol.es>" \
   ENABLE_BURN_SCHEDULER=1 ENABLE_RELAYER_BURN=1 \
   bash infra/gcp/70-deploy-apps.sh --only=worker
   ```

5. Verificar: enviar una prueba y confirmar que llega a un buzón **externo**
   (no el de la cuenta). Y `/health` del worker con `emailDegraded=false`.

### 3.3 — Quema de noches

- **Programada**: todos los días a las **12:00 (hora de Madrid)**, con la wallet
  del secreto `hotel-burner-private-key`. Se ve en `/health` como
  `burn.scheduler=enabled`. La wallet guarda un mínimo de 1 ETH para pagar el gas.
- **Manual**: el botón «Quemar» del panel usa el secreto
  `hotel-relayer-private-key`. Si no estuviera configurado, el botón responde
  "no configurado" (503).

### 3.4 — Check-in

- El check-in firma en la cadena con la wallet de recepción
  (`hotel-reception-private-key`, cuenta acct3). Se activa solo si el secreto existe.
- Verificado funcionando de punta a punta el 2026-11-12 (publicación de
  habitación con doble control TOTP, mint on-chain y compra real desde la web).
- Si el secreto faltara, la web arranca pero el check-in responde 503
  «anclaje no configurado».

### 3.5 — Límites conocidos del entorno (todos decididos para el piloto)

- La cadena es un **Anvil de desarrollo**, no una red de producción. Vive en una
  VM externa gestionada con systemd.
- **Subastas**: el contrato `NightAuction` sí está desplegado en este entorno
  (`0x27f82c0a31FA30c827bd31d978c65e22B82D2f02`) y la web vigente lo lleva inyectado.
- **Correo**: solo llega al dueño de la cuenta Mailtrap hasta verificar el
  dominio del hotel.
- **Máquinas pequeñas** (Redis de gama baja, PostgreSQL en Docker en la VM
  `vm-databases`, web máximo 3 instancias): dimensionadas para piloto, no para carga real.
- **Sin copia de seguridad automática** de la base de datos: el respaldo es por
  volcados manuales hacia bucket y el cron que los automatice está **pendiente de confirmar**.
- **Pendientes abiertos de la release** (declarados en el informe de entrega
  [`docs/INFORME-ENTREGA.md`](../../INFORME-ENTREGA.md)): el cron de volcados de base de
  datos (arriba), el manual completo de subastas (el código rota `/admin/subastas` como CU-48
  sin manual propio), la limpieza de PDF del reparto antiguo de suites (7→5) y el hallazgo
  **H-1** de la batería de cartera: **la opción de conectar ciertas carteras (las inyectadas,
  sin anuncio) no aparece en el selector de la web** — ver
  [09 · Pruebas → 02 · Corrida y hallazgos](../09-pruebas/02-corrida-hallazgos.md).

Diferencias con el entorno antiguo (`hotel-mcp`) en una línea: el nuevo es
propiedad de `txbarlovento@gmail.com` (el antiguo quedó inaccesible), usa Anvil
31337 en vez de Besu 81234, PostgreSQL 18 en contenedor Docker en `vm-databases`
(en vez de Cloud SQL), correo en vivo desde el
primer día, y aquí se **creó** el vigilante (el antiguo lo heredaba).

---

## Tema 4 — Qué hacer si algo falla (incidencias ya vividas)

### 4.1 — El worker no arranca (se apaga solo al iniciar)

- **Síntoma**: el worker muere nada más arrancar.
- **Causa**: le falta la variable de correo `SMTP_USER`, que es obligatoria.
- **Solución ya aplicada**: poner `SMTP_USER=api` (el valor del modo live de
  Mailtrap). Sin correo real, los correos quedan en cola de reconciliación.
- **Lección**: al desplegar un worker nuevo, pon siempre las variables de correo
  (aunque sea el placeholder) o asume explícitamente la cola.

### 4.2 — Errores de "conexión rechazada" contra Redis

- **Síntoma**: los servicios no conectan a Redis (`ECONNREFUSED`).
- **Causa**: Redis solo escuchaba en la propia VM (`bind 127.0.0.1`).
- **Solución ya aplicada**: cambiar a `bind 0.0.0.0` en
  `/etc/redis/redis.conf`, con la contraseña intacta, y reiniciar.
- **Lección**: al montar una VM de Redis en red privada, el bind interno es
  parte del montaje. Comprueba un `PONG` real desde un servicio de la subred
  antes de dar el paso por cerrado.

### 4.3 — No llega ningún aviso del monitor

- **Síntoma**: nada vigila el sistema; si algo cae, no se entera nadie.
- **Causa**: en un proyecto nuevo el vigilante NO se hereda del proyecto antiguo.
- **Solución ya aplicada**: crear el pool `hotel-mcp-monitor` (ver Tema 2.4)
  apuntando a los salud de ESTE proyecto y avisando a
  `txbarlovento@gmail.com`.
- **Lección**: en un entorno nuevo, comprueba que SU monitor existe y apunta a
  SUS URLs de salud.

### 4.4 — No se puede llegar a la base de datos desde fuera (**HISTÓRICO**: era Cloud SQL)

- **Síntoma**: desde la máquina de trabajo (o por el peering de redes) no hay
  manera de alcanzar la base de datos.
- **Causa**: cuando la base era Cloud SQL, su puente de red no era transitivo.
  Es normal, no es un fallo.
- **Solución aplicada entonces (temporal y retirada)**: Auth Proxy de Cloud SQL en
  modo privado dentro de la red + túnel IAP, y luego apuntar a `127.0.0.1`.
- **Hoy**: la BD vive en `vm-databases` (10.140.0.2:5433) y Cloud Run la alcanza por
  el peering entre redes (`peer-plataforma`) y la regla de firewall
  `allow-hotel-pg-5433` (puerto 5433 desde la subred de la plataforma).
- **Lección**: el acceso a una base privada SIEMPRE necesita una ruta preparada a
  propósito (peering + firewall, Auth Proxy + IAP o VPN). No intentes rutas "de rebote".

### 4.5 — Checklist para el próximo despliegue de un entorno nuevo

1. Variables de correo presentes (aunque sea placeholder) o cola aceptada.
2. Bind de Redis y firewall de la subred verificados con un `PONG` real.
3. Pool de monitor creado y apuntando a los `/health` del proyecto nuevo.
4. Ruta a la base de datos privada planificada de antemano (peering + firewall,
   o Auth Proxy + IAP si es un servicio gestionado).
5. `AES_SECRET_KEY` incluido en cualquier trabajo que cree operadores con TOTP.

---

*Versión literal del manual técnico `RepoTecnico/Manuales/04-Despliegue/09-entorno-txbarlovento.md`
· Fase 5 (Manuales) · 2026-11-12 · valores reales del entorno `plataforma-txbarlovento` ·
actualizado a la release vigente `v4-txblv-9` (2026-11-18, despliegue solo web:
`hotel-mcp-web-00019-jem`, manuales y `/ayuda` en producción): BD en PostgreSQL 18 en Docker
(`vm-databases`, 10.140.0.2:5433), asistente IA `opencode`, grifo on-chain y despliegue
canario con doble promoción de tráfico · pendientes abiertos declarados en
[`docs/INFORME-ENTREGA.md`](../../INFORME-ENTREGA.md).*
