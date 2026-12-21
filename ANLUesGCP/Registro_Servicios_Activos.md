# Registro de servicios activos y dependencias

> **Documento histórico (v1).** Su estado («0/4 servicios desplegados», SA/Cloud Run/ledger) ya no
> aplica: el proyecto está desplegado en `https://hotel.tail528be9.ts.net/hotel/` con el
> procedimiento local de Anlu ES. Ver
> [`../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md`](../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md).

| | |
|---|---|
| **Documento** | Registro operativo de servicios v1.0 |
| **Fecha de corte** | 2026-12-18 |
| **Proyecto** | `hotel-room-mcp-trazable` — Hotel Marina del Sol |
| **Destino** | GCP `plataforma-anlu-es` · `us-central1` |
| **Fuentes** | Repositorio (rama `Hotel-DSH-GCP-v4`, cabecera `ca2e169` + cambios locales) · `ANLUesGCP/Decisiones_Plataforma_AnluES.md` · `ANLUesGCP/Plan_Adaptacion_Plataforma_AnluES_v1.0.md` · verificación GCP de solo lectura del 2026-12-18 (`evidencias/verificacion-plataforma-2026-12-18.md`) |
| **Estado** | **Ningún servicio del hotel desplegado todavía**. V0 está en borrador y pendiente de C0 |
| **Clasificación** | Interna. No contiene secretos. |

> Este registro es el resumen operativo de qué está activo y dónde. La fuente de verdad de cada
> despliegue sigue siendo el **Deployment Ledger**; este documento solo lo resume y enlaza. Un
> servicio no se marca como activo sin fila en el ledger y healthcheck verificado.

---

## 1. Estado actual

- **Servicios del hotel desplegados en Anlu ES:** ninguno (0/4).
- **V0:** en `BORRADOR`; C0 no superada. Bloqueos: D-14 abierta (rotación de credenciales en
  curso; `origin/main` conserva el archivo en su historial por decisión del responsable) y
  habilitación de catálogo, SA, secretos, `PlatformGrant` y bucket por la plataforma. El
  pipeline central y el ledger **sí están operativos** (verificado el 2026-12-18).
- **Producción:** no aprobada por D-01 (sin 24×7), D-02 (región UE pendiente), D-07/D-11 (sin
  exposición pública ni dominio) y D-10 (sin correo saliente).
- **Trabajo autorizado:** staging en `us-central1` con datos sintéticos, dentro del horario de la
  VM de estado (P-03).
- **Verificación:** el 2026-12-18 se consultó GCP en solo lectura con la cuenta
  `anlucorporationses@gmail.com` (`run.services.list`, SAs, secretos, buckets, VMs, subredes,
  WIF y BigQuery). No hay acceso al tailnet de la plataforma ni a la VM de estado.

---

## 2. Servicios del proyecto

Los cuatro servicios se despliegan como conjunto por el pipeline central y con el mismo commit.
Las SA indicadas **ya existen** (creadas el 2026-12-18); ningún servicio está desplegado.

| Servicio | Tipo | Puerto | Health | SA de runtime (propuesta) | Dependencias principales | Estado | Evidencia |
|---|---|---|---|---|---|---|---|
| `hotel-web` | HTTP stateless (Next.js) | 8080 | `GET /health` (2xx sin auth) | `sa-hotel-web` | PostgreSQL, Redis, RPC proxy `/api/rpc`, GCS de medios, `hotel-mcp`, secretos | **NO DESPLEGADO** | — |
| `hotel-worker` | Worker + HTTP de health | 8080 | `GET /health` | `sa-hotel-worker` | PostgreSQL, Redis/BullMQ, Anvil global, Secret Manager | **NO DESPLEGADO** | — |
| `hotel-mcp` | HTTP/MCP | 8080 | `GET /health` | `sa-hotel-mcp` | PostgreSQL, `hotel-web` (secreto compartido), Anvil global | **NO DESPLEGADO** | — |
| `hotel-monitor` | Monitor + HTTP de health | 8080 | `GET /health` | `sa-hotel-monitor` | PostgreSQL, Anvil global, logs; sin correo (D-10) | **NO DESPLEGADO** | — |

**Exposición prevista:** sin exposición pública ni dominio (D-07/D-11). `hotel-web` se accede por
URL interna/IAP de staging; `hotel-worker`, `hotel-mcp` y `hotel-monitor` son internos, sin
usuarios anónimos. No hay HTTPS LB ni Cloud Armor.

**Verificación de los servicios cuando se desplieguen:** `/health` de los cuatro, fila(s) del
Deployment Ledger, revisión y digest, labels, SA, versiones de secretos y rollback target.

---

## 3. Dependencias de plataforma consumidas

| Dependencia | Estado de partida | Nota para el proyecto |
|---|---|---|
| `vm-stateful-es` | `RUNNING` en la verificación del 2026-12-18; **no 24×7** (D-01) | Horario de apagado de lunes a viernes 20:00–08:00 (Caracas). Limita staging y bloquea producción |
| PostgreSQL de la plataforma | **Base `hotel_nft` y rol `hotel_app` creados** el 2026-12-18; migraciones aplicadas (61 tablas, `pgcrypto`) | Conexión interna `10.20.0.6:5432`; secreto `hotel-database-url` |
| Redis | **`hotel-redis` creado y healthy** el 2026-12-18 en la VM de estado | `10.20.0.12:6379`, contraseña, AOF/RDB; secreto `hotel-redis-url` |
| Anvil global `evm-anvil` | Activo, chainId 31337 (D-04) | Uso compartido; estado y backups a cargo de la plataforma. El proyecto no crea ni reinicia nodo |
| Contratos de staging `HotelNights`, `HotelOperations` y `NightAuction` | **Desplegados** el 2026-12-18 en el Anvil global | `HotelNights` `0xc4D4…D575` (bloque 2), `HotelOperations` `0x4Dd5…Bb71` (9), `NightAuction` `0x1377…a70a` (12); catálogo y registro actualizados |
| Gateway RPC de la plataforma | Activo (Caddy en la VM de estado) | `hotel-rpc-api-key` creado con el valor del gateway; el web puede usar el RPC directo de Anvil por VPC |
| Artifact Registry `us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo` | Existe; **sin imágenes del hotel** (verificado 2026-12-18) | Destino de las 4 imágenes por digest; prohibido `latest` |
| Cloud Run | Activo; **sin servicios del hotel** (verificado 2026-12-18: 5 servicios, ninguno `hotel-*`) | Destino de `hotel-web`, `hotel-worker`, `hotel-mcp`, `hotel-monitor` |
| Service Accounts de runtime | Creadas el 2026-12-18: `sa-hotel-web`, `sa-hotel-worker`, `sa-hotel-mcp`, `sa-hotel-monitor`; el deployer puede actuar como ellas | La política del MR !1 ya las autoriza |
| Secret Manager | Activo; **15 secretos `hotel-*` creados** (11 base + `hotel-database-url`, `hotel-redis-url`, `hotel-rpc-api-key` y `hotel-admin-private-key`), con IAM por SA | Falta `hotel-llm-gateway-api-key`; el asistente se deshabilita en V0 y el manifiesto staging ya no lo referencia |
| GCS `hotel-media` | **Creado** el 2026-12-18 en `us-central1` con acceso uniforme; `sa-hotel-web` con `storage.objectAdmin` | D-06; sin escritura local en runtime |
| Pipeline central `plataforma-cicd` | **Operativo y verificado**; MR !1 (catálogo/política) fusionado, MR !2 (Direct VPC egress) y MR !3 (configuración staging) fusionados | Listo para recibir los disparos de V0 |
| Runners de CI de proyecto | **Activos en `vm-dev-es`** (contenedor Docker `hotel-gitlab-runner`): `hotel-dev-vm-runner` para `hotel-room-mcp-trazable` y `hotel-platform-ci-runner` para `plataforma-cicd` | Necesarios porque la cuota mensual de shared runners de GitLab está agotada (404/400 min en diciembre). Ejecutor Docker privilegiado; revisar antes de producción |
| Red / VPC egress | **Regla GCP `allow-hotel-stateful-from-workloads`** y reglas UFW 5432/6379/8545 desde `10.20.0.0/24`; el pipeline central soporta `spec.runtime.vpc` | Los manifiestos `-staging` declaran `vpc-microservices-net` / `subnet-workloads` / `private-ranges-only` |
| Deployment Ledger | **Operativo y verificado**: tabla `anlu_platform.deployments` con 2 filas del proyecto `piloto` (`status=success`) | Sin filas `hotel-*`; sin fila no se aprueba C2/C6/C7 |
| Cloud Monitoring / Logging | Activo en la plataforma | Pendiente instrumentar el proyecto; sin alertas por email (D-10) |
| Correo saliente/SMTP | Deshabilitado (D-10, P-05, P-09) | Worker y monitor arrancan con `EMAIL_ENABLED=false` sin SMTP; no hay confirmaciones ni alertas por email, solo panel/logs |

---

## 4. Cambios en este registro

| Fecha | Cambio | Evidencia |
|---|---|---|
| 2026-12-17 | Alta del registro; 0/4 servicios del hotel desplegados; dependencias de plataforma documentadas según corte 2026-12-16 | `ANLUesGCP/Registro_Servicios_Activos.md` |
| 2026-12-17 | Solicitud de onboarding V0 publicada en `plataforma-cicd` (MR !1); sigue 0/4 servicios desplegados | https://gitlab.com/anlucorporations/plataforma-cicd/-/merge_requests/1 |
| 2026-12-17 | MR de Plataforma !1 con pipeline en verde (sin merge); CI de la aplicación corregida en `chain-e2e`, `web-e2e`, `certifications` y `slither`; sigue **0/4 servicios** desplegados | MR !1 de aplicación y de plataforma |
| 2026-12-18 | Ensayo D-14 completo (con todas las ramas/tags): el archivo sensible sale del historial; quedan 10 fixtures en la rama obsoleta `Hotel-DSH` pendientes de decisión y la rotación de credenciales. Sin remotos modificados; sigue **0/4 servicios** desplegados | `ANLUesGCP/evidencias/D-14-purga-historial/ensayo-2026-12-18.md` |
| 2026-12-18 | Purga D-14 ejecutada solo en la rama `Hotel-DSH-GCP-v4` de los 3 remotos (cabecera `dcf986b`); `origin/main` aún contiene el archivo en su historial; rotación en paralelo sin confirmar. Sigue **0/4 servicios** desplegados | `ANLUesGCP/evidencias/D-14-purga-historial/ejecucion-2026-12-18.md` |
| 2026-12-18 | **Verificación GCP de solo lectura**: pipeline central y Deployment Ledger operativos (2 filas del piloto); WIF y subred presentes; **no existen** servicios Cloud Run, SAs, secretos, imágenes ni bucket `hotel-media` del hotel. Sigue **0/4 servicios** desplegados | `ANLUesGCP/evidencias/verificacion-plataforma-2026-12-18.md` |
| 2026-12-18 | **Aprovisionamiento parcial**: creadas 4 SAs de runtime, 11 secretos `hotel-*` con IAM, bucket `hotel-media` y variables GitLab `ANLU_*`; añadidos manifiestos `*-staging` en el MR !1 de Plataforma. Sigue **0/4 servicios** desplegados y `ANLU_DEPLOY_ENABLED` sin activar | `ANLUesGCP/evidencias/aprovisionamiento-v0-2026-12-18.md` |
| 2026-12-18 | **Stateful y contratos**: base/rol PostgreSQL y migraciones (61 tablas), `hotel-redis` healthy, reglas GCP/UFW, secretos `hotel-database-url`, `hotel-redis-url`, `hotel-rpc-api-key` y `hotel-admin-private-key`; desplegados `HotelNights`, `HotelOperations` y `NightAuction`; VPC egress y configuración staging fusionados en `plataforma-cicd`; variables de build y `ANLU_DEPLOY_ENABLED=true`. Sigue **0/4 servicios** desplegados | `ANLUesGCP/evidencias/aprovisionamiento-stateful-v0-2026-12-18.md`, `ANLUesGCP/evidencias/despliegue-contratos-v0-2026-12-18.md` |
| 2026-12-18 | **Runners locales** registrados en GitLab (`hotel-dev-vm-runner` y `hotel-platform-ci-runner`) porque la cuota de shared runners está agotada; pipeline `v0.1.2` (`3219656994`) reanudado. Backups: script de la VM ampliado para incluir `hotel-redis`; el último backup de plataforma falló en MongoDB y sigue pendiente de revisión. Sigue **0/4 servicios** desplegados | `ANLUesGCP/Bitacora_Adaptacion_AnluES.md` |

**Regla de actualización:** cualquier despliegue, rollback o cambio de SA/ingress/secreto se
anota aquí en la misma ventana de la fase, con commit, digest, revisión, fila del ledger y
resultado de health. Si hay contradicción entre este registro y el ledger, prevalece el ledger y
se corrige este documento.

---

**Fin del documento.**
