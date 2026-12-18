# Registro de servicios activos y dependencias

| | |
|---|---|
| **Documento** | Registro operativo de servicios v1.0 |
| **Fecha de corte** | 2026-12-18 |
| **Proyecto** | `hotel-room-mcp-trazable` — Hotel Marina del Sol |
| **Destino** | GCP `plataforma-anlu-es` · `us-central1` |
| **Fuentes** | Repositorio (commit `83c22aa` + cambios locales) · `ANLUesGCP/Decisiones_Plataforma_AnluES.md` · `ANLUesGCP/Plan_Adaptacion_Plataforma_AnluES_v1.0.md` · paquete de plataforma `PlatANLUesDIC26` (corte 2026-12-16) |
| **Estado** | **Ningún servicio del hotel desplegado todavía**. V0 está en borrador y pendiente de C0 |
| **Clasificación** | Interna. No contiene secretos. |

> Este registro es el resumen operativo de qué está activo y dónde. La fuente de verdad de cada
> despliegue sigue siendo el **Deployment Ledger**; este documento solo lo resume y enlaza. Un
> servicio no se marca como activo sin fila en el ledger y healthcheck verificado.

---

## 1. Estado actual

- **Servicios del hotel desplegados en Anlu ES:** ninguno (0/4).
- **V0:** en `BORRADOR`; C0 no superada. Bloqueos: purga D-14 del 2026-12-18 y habilitación de
  catálogo, SA, secretos, `PlatformGrant`, pipeline central y ledger por la plataforma.
- **Producción:** no aprobada por D-01 (sin 24×7), D-02 (región UE pendiente), D-07/D-11 (sin
  exposición pública ni dominio) y D-10 (sin correo saliente).
- **Trabajo autorizado:** staging en `us-central1` con datos sintéticos, dentro del horario de la
  VM de estado (P-03).
- **Limitación de verificación:** desde este entorno no hay permiso `run.services.list` ni acceso
  al tailnet de la plataforma; el estado de las dependencias de plataforma se toma del paquete
  documental de corte 2026-12-16 y debe revalidarse antes de una operación crítica.

---

## 2. Servicios del proyecto

Los cuatro servicios se despliegan como conjunto por el pipeline central y con el mismo commit.
Las SA indicadas son las **propuestas** en el plan; no existen hasta que la plataforma las cree.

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
| `vm-stateful-es` | Activa según corte 2026-12-16; **no 24×7** (D-01) | Horario de apagado de lunes a viernes 20:00–08:00 (Caracas). Limita staging y bloquea producción |
| PostgreSQL de la plataforma | Activa | Pendiente crear base `hotel_nft` y rol `hotel_app` vía `PlatformGrant` |
| Redis | Pendiente `hotel-redis` | Decisión D-05: contenedor en la VM de estado, con contraseña y AOF/RDB |
| Anvil global `evm-anvil` | Activo, chainId 31337 (D-04) | Uso compartido; estado y backups a cargo de la plataforma. El proyecto no crea ni reinicia nodo |
| Contratos de staging `HotelNights`, `HotelOperations` y `NightAuction` | **Pendientes** | P-10: se despliegan en V0 sobre el Anvil global de staging; direcciones/bloques se registran y se incorporan al catálogo |
| Gateway RPC de la plataforma | Activo según corte | Acceso a definir; la API key solo en servidor (`hotel-rpc-api-key`) |
| Artifact Registry `us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo` | Existe según paquete de plataforma; **sin imágenes del hotel** | Destino de las 4 imágenes por digest; prohibido `latest` |
| Cloud Run | Activo en la plataforma; **sin servicios del hotel** | Destino de `hotel-web`, `hotel-worker`, `hotel-mcp`, `hotel-monitor` |
| Secret Manager | Activo | Pendiente crear los secretos `hotel-*` con versiones fijadas |
| GCS `hotel-media` | Pendiente | D-06; SA con IAM mínimo; sin escritura local en runtime |
| Pipeline central `plataforma-cicd` | Requisito del mecanismo global; **no evidenciado como operativo en el paquete de plataforma** | Bloquea V0/C2 y C7: sin pipeline central no hay despliegue válido ni fila del ledger |
| Deployment Ledger | Pendiente / no evidenciado | Bloquea C2/C6/C7: sin fila no se aprueba una fase |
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

**Regla de actualización:** cualquier despliegue, rollback o cambio de SA/ingress/secreto se
anota aquí en la misma ventana de la fase, con commit, digest, revisión, fila del ledger y
resultado de health. Si hay contradicción entre este registro y el ledger, prevalece el ledger y
se corrige este documento.

---

**Fin del documento.**
