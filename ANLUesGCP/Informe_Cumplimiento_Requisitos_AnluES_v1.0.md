# Informe de evaluación de cumplimiento

## Requisitos para desplegar un proyecto en la infraestructura Anlu ES

**Proyecto evaluado:** `hotel-room-mcp-trazable` (Hotel Marina del Sol)
**Documento de referencia:** `Requisitos_para_Desplegar_Proyectos_v1.0.md` (copia en esta carpeta)
**Commit evaluado:** `01ff7b9` (`main`, 2026-12-01)
**Fecha del informe:** 2026-12-16
**Destino previsto:** GCP `plataforma-anlu-es` (`231532956579`), `us-central1`, cuenta `anlucorporationses@gmail.com`
**Alcance:** revisión estática del repositorio y de sus artefactos versionados. No se modificaron
recursos GCP, GitLab ni el código de la aplicación.

---

## 1. Veredicto ejecutivo

### **NO APTO en su estado actual para el onboarding en la plataforma Anlu ES**

El proyecto tiene una base funcional y de calidad sólida (monorepo con tests, lint, typecheck,
E2E, escaneo Slither, contratos, runbooks y documentación extensa). Sin embargo, **el modelo de
despliegue y gobierno del proyecto no cumple el mecanismo global**, y existen **dos bloqueantes
críticos de seguridad/entrega** que deben resolverse antes de solicitar la aprobación:

1. **Credenciales en claro versionadas y empujadas a `origin/main`**:
   `Viejo/RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md` está trackeado en Git (a pesar de estar en
   `.gitignore`) y contiene contraseñas, semillas TOTP, códigos de rescate y credenciales de base
   de datos. Requisito 5.8 / prohibición 9.3.
2. **El despliegue se hace con scripts manuales (`gcloud run deploy`, `gcloud builds submit`,
   cambios REST), fuera del pipeline central, sin catálogo, sin `PlatformGrant`, sin ledger y con
   SA e IAM de la plataforma antigua.** Requisitos 4.1, 4.4, 4.5, 4.8–4.10, 4.13, 5.1, 5.3, 8.x
   y prohibiciones 9.6/9.14.

Adicionalmente, la configuración actual de Cloud Run expone **todos los servicios con
`--allow-unauthenticated` y sin `--ingress`** (por defecto `all`), usa **una sola service account
para los cuatro servicios**, publica imágenes con **tags mutables (`v4-global`, `f8`)** en el
registry del proyecto antiguo, y la aplicación **escribe imágenes subidas en el disco local del
contenedor** (`docs/imagenes`), lo que impide escalar horizontalmente y perdería datos al reiniciar.

### Resumen numérico

De **94 requisitos** evaluados (secciones 2–8 del documento normativo):

| Estado | Requisitos | % |
|---|---:|---:|
| **CUMPLE** | 14 | 14,9 % |
| **CUMPLE PARCIAL** | 30 | 31,9 % |
| **NO CUMPLE** | 38 | 40,4 % |
| **PENDIENTE / NO VERIFICABLE** | 12 | 12,8 % |
| **Total** | **94** | **100 %** |

De los **78 requisitos marcados BLOQUEANTE**:

| Estado | Bloqueantes |
|---|---:|
| CUMPLE | 11 |
| CUMPLE PARCIAL | 21 |
| NO CUMPLE | 35 |
| PENDIENTE / NO VERIFICABLE | 11 |

> Además de esos 78 bloqueantes estrictos, hay **5 requisitos condicionales** —3.14
> (vulnerabilidades, cuando se habilite), 4.11 (ruta alternativa), 6.7 (VPC si aplica), 7.11
> (backups stateful) y 8.8 (`PlatformGrant`)— que se evaluaron igualmente en §5 y §7.
>
> Nota: varios NO CUMPLE son **artefactos de onboarding que la plataforma creará o autorizará**
> (entradas de catálogo, SAs, `PlatformGrant`, ledger, WIF, protección de ramas). No son defectos
> de código, pero sí impiden aprobar el despliegue hasta que existan. Los bloqueantes que **debe
> corregir el proyecto en su repositorio** se detallan en §4 y §8.

**Recomendación:** no solicitar todavía la aprobación de onboarding. Ejecutar primero el plan P0
de §8 (credenciales, pipeline central, IAM, exposición/red, estado local y artefacto inmutable),
en paralelo con la preparación del catálogo y del `PlatformGrant` descritos en
[`Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md`](../Viejo/RepoTecnico/Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md).

---

## 2. Método y limitaciones

- Se copió el documento normativo a `ANLUesGCP/Requisitos_para_Desplegar_Proyectos_v1.0.md`
  (SHA-256 `2f7f7889…`).
- Se revisaron, entre otros: `Dockerfile`, `.dockerignore`, `.gcloudignore`, `.gitignore`,
  `.gitlab-ci.yml`, `.github/workflows/ci.yml`, `infra/gcp/*`, `apps/*/src`, `packages/shared/src`,
  `docs/RUNBOOK.md`, `RepoTecnico/*` y el estado de Git (`git ls-files`, `git log`, `git remote`).
- **No se verificaron en vivo** (no son verificables desde el repositorio): protección de ramas y
  tags en GitLab, entornos/aprobaciones de GitLab, IAM real del proyecto GCP, estado de APIs,
  escaneo de vulnerabilidades del registry, disponibilidad del registry destino. Se marcan como
  `PENDIENTE / NO VERIFICABLE` y deben confirmarse con la plataforma.
- No se ejecutó la batería de tests completa durante esta auditoría; la evaluación de CI se basa
  en la configuración versionada y en la evidencia documentada del proyecto.
- No se muestran valores de credenciales en este informe. Cuando se cita el archivo sensible, se
  describen solo sus categorías.

---

## 3. Resumen de cumplimiento por sección

| Sección | Requisitos | CUMPLE | PARCIAL | NO CUMPLE | PENDIENTE |
|---|---:|---:|---:|---:|---:|
| §2 Proyecto y servicio | 12 | 3 | 2 | 5 | 2 |
| §3 Código, build y artefacto | 17 | 3 | 7 | 4 | 3 |
| §4 CI/CD | 15 | 1 | 4 | 8 | 2 |
| §5 Identidad, IAM y secretos | 14 | 3 | 3 | 7 | 1 |
| §6 Runtime y red | 13 | 2 | 4 | 5 | 2 |
| §7 Observabilidad, salud y operación | 12 | 2 | 9 | 1 | 0 |
| §8 Versionado, trazabilidad y ledger | 11 | 0 | 1 | 8 | 2 |
| **Total** | **94** | **14** | **30** | **38** | **12** |

---

## 4. Hallazgos críticos

### H-01 · Credenciales en el repositorio (grave) — requisitos 5.8, 9.3, 3.8

`Viejo/RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md` está versionado (`git ls-files` lo lista) y
entró en el commit `01ff7b9`, que ya está en `origin/main`. Aunque `.gitignore:77` lo excluye,
se añadió con `git add -f`. El documento contiene, en claro:

- contraseña de PostgreSQL de la aplicación;
- contraseñas de operadores, semillas TOTP y códigos de rescate;
- referencias a claves privadas y direcciones de cuentas de la cadena.

**Impacto:** incumple directamente 5.8 (cero contraseñas/tokens/claves en el repositorio) y la
prohibición 9.3. Las credenciales deben considerarse **comprometidas** porque el commit ya está
en el remoto.

**Acción inmediata:**

1. Rotar todas las credenciales expuestas (BD, operadores, semillas TOTP, códigos de rescate,
   claves de relayer/despliegue, cualquier API key mencionada) y revisar accesos.
2. Retirar el archivo del índice (`git rm --cached`), mantener la regla de `.gitignore` y
   verificar que no vuelve a entrar.
3. Purgar el archivo del historial (`git filter-repo`, BFG u equivalente) y forzar la
   actualización de ramas/etiquetas afectadas en los remotos; si el repositorio es compartido,
   coordinar la reescritura.
4. Añadir un escáner de secretos bloqueante en CI (gitleaks, trufflehog o equivalente).

> Mitigación existente: `.dockerignore:22` y `.gcloudignore:27` excluyen `RepoTecnico`, por lo que
> el archivo no debería estar en la imagen. Eso no elimina el incumplimiento del repositorio.
>
> Observación adicional: `.env.example` incluye claves privadas deterministas de cuentas de
> desarrollo de Anvil. No son secretos reales de producción, pero los escáneres las marcarán y
> no deben reutilizarse en ningún entorno de la plataforma.

### H-02 · Despliegue manual fuera del mecanismo global (grave) — 4.1, 4.4–4.10, 4.13, 8.1–8.11, 9.6, 9.14

- `.gitlab-ci.yml` llega hasta la etapa `security` (`líneas 197–206`); **no hay jobs de build de
  imagen, push a Artifact Registry, trigger del pipeline central, healthcheck post-despliegue ni
  registro en el Deployment Ledger**.
- El despliegue real se ejecuta con `infra/gcp/f8-build-images.sh` (`gcloud builds submit`),
  `infra/gcp/70-deploy-apps.sh` (`gcloud run deploy`) y `infra/gcp/deploy-monitor.sh` (Cloud Run
  API REST), todos manuales desde una estación.
- No existe `.gitlab-ci.yml` integrado con la plantilla/componente de `plataforma-cicd`, ni
  variables de catálogo, ni `PlatformGrant`, ni evidencia de fila en el ledger.
- El proyecto está en `origin/main` con commit `01ff7b9`, pero la imagen desplegada el
  2026-12-01 usa el tag mutable `v4-global` (`Viejo/RepoTecnico/DESPLIEGUE_INICIAL.md:3,22`).

**Impacto:** incompatibilidad total con la ruta por defecto y con la trazabilidad obligatoria
(ledger). Además, el pipeline de aplicación no tiene permisos de despliegue (correcto), pero
tampoco construye ni publica las imágenes; el hueco lo cubre el despliegue manual, expresamente
prohibido.

### H-03 · Identidad e IAM (grave) — 5.1, 5.3, 5.4, 5.13, 4.12, 2.7

- Los cuatro servicios usan **la misma** SA de runtime:
  `hotel-mcp-run@…` (`infra/gcp/gcp-env.sh:27`, usada en `70-deploy-apps.sh:249,267,285`).
- El script de secretos concede `secretAccessor` a **esa SA y a la SA de CI para todos los
  secretos** en bloque (`infra/gcp/50-secrets.sh:60–67`), no por secreto.
- La SA de CI del proyecto antiguo tiene `roles/artifactregistry.writer`, `roles/run.admin`,
  `roles/cloudsql.client`, `roles/iam.serviceAccountUser`, `roles/logging.logWriter`,
  `roles/monitoring.metricWriter` y `roles/secretmanager.secretAccessor`
  (`infra/gcp/20-iam-and-wif.sh:48–52`). Un pipeline de aplicación no debe tener `run.admin` ni
  `iam.serviceAccountUser` (4.12).
- No existen las SAs de destino (`sa-hotel-web`, `sa-hotel-worker`, `sa-hotel-mcp`,
  `sa-hotel-monitor`) ni el reparto de permisos propuesto en §8 de la propuesta.

**Impacto:** no se cumple el principio de SA propia por servicio ni de mínimo privilegio; el
modelo de IAM actual debe sustituirse, no migrarse tal cual.

### H-04 · Exposición pública y red (grave) — 6.1, 6.2, 6.6

- Los deployments actuales no fijan `--ingress`, por lo que quedan en el valor por defecto `all`
  (permitido por la plataforma solo en casos justificados; la política exige `internal` o
  `internal-and-cloud-load-balancing`).
- `70-deploy-apps.sh:251,268,286` usa `--allow-unauthenticated` en worker, mcp y web. La política
  exige `false` por defecto; solo la web pública es candidata a una excepción aprobada.
- En el destino, la tienda pública debe exponerse por HTTPS Load Balancer + Cloud Armor +
  certificado gestionado, con el resto de servicios internal-only. Esta excepción aún no está
  tramitada.

### H-05 · Estado local en el contenedor (grave) — 3.6, 6.10, 9.9

Las rutas de administración de imágenes escriben los ficheros subidos en el sistema de ficheros
local del contenedor:

- `apps/web/src/app/api/admin/rooms/[id]/images/route.ts:95–103` → `mkdir` + `writeFile` en
  `roomImagesDir()`;
- `apps/web/src/app/api/admin/content/images/route.ts:80–85` → mismo patrón;
- `apps/web/src/lib/room-images.ts:24–28` → `ROOM_IMAGES_DIR` o `docs/imagenes` bajo el
  directorio de trabajo.

**Impacto:** en Cloud Run el disco es efímero y cada revisión/instancia tiene el suyo. Las
imágenes subidas se pierden al reiniciar/escalar y no son visibles entre instancias. Incumple
"sin estado local" y "tolera reinicios y escalado horizontal". Debe moverse a un almacén
compartido (GCS, o el mecanismo de contenido que la plataforma apruebe) y servir por URL/objeto.

### H-06 · Artefacto no inmutable y registry incorrecto (grave) — 3.12, 3.13, 9.1

- No hay build/push de imágenes en el pipeline de la aplicación hacia
  `us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo`.
- Las imágenes se publican con tags de release mutables: `TAG="${GCP_IMAGE_TAG:-f8}"`
  (`infra/gcp/f8-build-images.sh:22`) y `v4-global`
  (`Viejo/RepoTecnico/DESPLIEGUE_INICIAL.md:3,22`), en el registry del proyecto antiguo.
- El registry destino no contiene las imágenes de este proyecto; no hay digest ni etiqueta
  `git-<sha>` ni evidencia de push desde CI.
- Nota: el job de Slither usa `ghcr.io/trailofbits/eth-security-toolbox:latest`
  (`.gitlab-ci.yml:710`). No es imagen de runtime, pero es un tag mutable a fijar por digest.

### H-07 · Health y puerto (bloqueante) — 3.4, 3.5, 6.3

- La web **no tiene `/health` ni `/healthz`**; expone `/health/live`, `/health/ready` y
  `/api/health` (`apps/web/src/app/health/live/route.ts`, `…/ready/route.ts`,
  `apps/web/src/app/api/health/route.ts`). La norma exige `/health` o `/healthz` (2xx sin auth).
- El worker y el monitor leen `process.env.PORT` (`apps/worker/src/config.ts:20`,
  `apps/monitor/src/config.ts:115`). El MCP solo define `MCP_PORT` (`apps/mcp/src/config.ts:33`),
  no lee `PORT` genérico.
- El deployment web actual fuerza `--port=3000` (`70-deploy-apps.sh:286`) y el `Dockerfile` no
  documenta un puerto por defecto 8080. Next.js puede leer `PORT`, pero la configuración vigente y
  el default no cumplen el requisito 3.4. Hay que fijar `PORT=8080`/lectura de `PORT` en los
  cuatro procesos y verificar el arranque en Cloud Run.

### H-08 · Secretos fijados a `latest` y sin catálogo (bloqueante) — 2.8, 5.10

- Los despliegues usan secretos con versión `:latest`
  (`infra/gcp/70-deploy-apps.sh:289` y siguientes; `infra/gcp/60-cloud-run.sh:15`), y no existe
  un catálogo central que declare nombre y versión por servicio.
- La rotación debe versionar los secretos y actualizar el catálogo central (MR), no consumir
  `latest` en producción.

### H-09 · Observabilidad parcial (mejora necesaria) — 3.11, 7.2, 7.3

- Worker, MCP y monitor usan el logger estructurado de `@hotel/shared`
  (`packages/shared/src/logger.ts`).
- La web usa `console.error`/`console.warn` con prefijos de texto en múltiples rutas (p. ej.
  `apps/web/src/app/api/housekeeping/...`), sin JSON con nivel/timestamp/servicio homogéneo.
- Existe el campo `requestId` en el logger compartido, pero no se encontró su uso en el flujo de
  peticiones: no hay identificador de correlación propagado.

### H-10 · Empaquetado y documentación de versión (no bloqueante) — 2.2, 2.9, 3.2, 3.10, 3.17, 7.6, 8.11

- `Dockerfile` no define `USER` (contenedor corre como root; recomendación 3.10).
- La imagen base `node:24-bookworm-slim` no está fijada por digest y el `apt-get` no tiene
  versiones fijas; la reproducibilidad depende del lockfile de pnpm (que sí existe).
- `version` de todos los paquetes es `0.0.0`; los tags existentes son
  `release-v82-2026-10-20`, `release-v83-2026-10-20`, `entrega-final-2026-10-20`, etc. Hay que
  declarar `version_source` (idealmente tag semver) y, si se mantiene `package.json`, que sea
  coherente.
- No existe `CODEOWNERS` ni `CHANGELOG`/release notes.
- README desactualizado: habla de Besu `81234` y Polygon, mientras la operación vigente es Anvil
  `31337`; puede confundir en el onboarding.

### H-11 · Brechas de la plataforma destino (fuera del repositorio) — no bloquea el código, sí el despliegue

Según el informe de infraestructura y la propuesta, falta decidir/provisionar:

- disponibilidad 24×7 del nodo de estado (hoy se apaga 12×5: bloqueante para un hotel);
- residencia legal de datos personales en `us-central1`;
- Redis (no existe) y acceso al Anvil global de la plataforma (`evm-anvil`, sin instancia nueva);
- Direct VPC Egress + firewall/UFW desde Cloud Run a la VM de estado;
- excepción de exposición pública para la tienda y LB/Cloud Armor/DNS;
- habilitación de escaneo de vulnerabilidades (Fase 0) y aprobación de imágenes base;
- `PlatformGrant`, catálogo, SAs, secretos y ledger.

Detalle en [Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md](../Viejo/RepoTecnico/Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md).

---

## 5. Evaluación detallada por requisito

> Estados: **CUMPLE** (evidencia directa), **CUMPLE PARCIAL** (existe base pero falta un
> requisito o evidencia), **NO CUMPLE** (brecha actual), **PENDIENTE** (no verificable desde el
> repo / requiere configuración de plataforma).

### 5.1 §2 Proyecto y servicio

| # | Requisito (resumen) | Nivel | Estado | Evidencia / brecha |
|---|---|---|---|---|
| 2.1 | Repo en GitLab `anlucorporations/<proyecto>` | BLOQUEANTE | CUMPLE | `origin = https://gitlab.com/anlucorporations/hotel-room-mcp-trazable.git` |
| 2.2 | Owner y contacto operativo; `CODEOWNERS` | BLOQUEANTE | CUMPLE PARCIAL | Hay correos/documentación y `OWNER_EMAIL`, pero no existe `CODEOWNERS` ni entrada de catálogo |
| 2.3 | Nombre de servicio `^[a-z][a-z0-9-]{1,40}$` | BLOQUEANTE | PENDIENTE | Los nombres propuestos (`hotel-web`, `hotel-worker`, `hotel-mcp`, `hotel-monitor`) cumplen; no están registrados |
| 2.4 | Registro en catálogo central de `plataforma-cicd` | BLOQUEANTE | NO CUMPLE | No existe MR/entrada; solo hay propuesta |
| 2.5 | Tipo de carga declarado | BLOQUEANTE | PENDIENTE | Son HTTP stateless (con mínimos justificados); falta declararlo en catálogo |
| 2.6 | Proyecto, región, registry y plataforma destino declarados | BLOQUEANTE | NO CUMPLE | No hay catálogo; la propuesta define `plataforma-anlu-es`/`us-central1`/`microservices-repo` |
| 2.7 | Runtime SA definida y autorizada | BLOQUEANTE | NO CUMPLE | Hoy una sola SA compartida; las SAs de destino no existen |
| 2.8 | Secretos declarados por nombre y versión | BLOQUEANTE | NO CUMPLE | Sin catálogo; scripts usan `:latest` |
| 2.9 | Fuente de versión declarada | BLOQUEANTE | CUMPLE PARCIAL | Hay tags (`release-v83-2026-10-20`, etc.) pero `package.json` es `0.0.0` y no hay `version_source` |
| 2.10 | Entorno y aprobadores definidos | BLOQUEANTE | NO CUMPLE | No hay environments/entornos protegidos ni aprobadores en el pipeline |
| 2.11 | Dependencias externas documentadas | RECOMENDADO | CUMPLE | README, `docs/RUNBOOK.md`, `entornos_globales.md`; con divergencias de red/README |
| 2.12 | Dependencia de datos personales identificada | RECOMENDADO | CUMPLE | `docs/COMPLIANCE.md`, `docs/LEGAL*`, `RepoTecnico/legal/`; falta evaluación de región destino |

### 5.2 §3 Código, build y artefacto

| # | Requisito (resumen) | Nivel | Estado | Evidencia / brecha |
|---|---|---|---|---|
| 3.1 | `Dockerfile` versionado | BLOQUEANTE | CUMPLE | `Dockerfile` multi-APP en la raíz |
| 3.2 | Build reproducible; lockfile/versiones fijas | BLOQUEANTE | CUMPLE PARCIAL | `pnpm-lock.yaml` + `--frozen-lockfile`; imagen base y `apt` sin digest/versión fija |
| 3.3 | Imagen `linux/amd64` | BLOQUEANTE | PENDIENTE | Serverless Cloud Build suele producir amd64, pero no hay build en CI que lo garantice ni `--platform` explícito |
| 3.4 | Puerto por `PORT`, por defecto 8080 | BLOQUEANTE | CUMPLE PARCIAL | Worker/monitor leen `PORT`; MCP solo `MCP_PORT`; web se despliega con `--port=3000`; `Dockerfile` sin default 8080 |
| 3.5 | `/health` o `/healthz` 2xx sin auth | BLOQUEANTE | CUMPLE PARCIAL | Worker/MCP/monitor sí; la web no tiene `/health` (sí `/health/live`, `/api/health`) |
| 3.6 | Sin estado local como fuente de verdad | BLOQUEANTE | NO CUMPLE | Subida de imágenes a `docs/imagenes` en disco local |
| 3.7 | Tests, lint y build en CI | BLOQUEANTE | CUMPLE PARCIAL | GitLab: tests, typecheck, lint, coverage, E2E, Slither; no hay job de build completo de la imagen (GitHub sí hace `pnpm build` parcial) |
| 3.8 | Imagen sin secretos en capas/ARG/ENV | BLOQUEANTE | CUMPLE | `.dockerignore` excluye `.env*` y `RepoTecnico`; `ARG`/`ENV` solo públicos o placeholders de build no persistidos; verificar con escaneo |
| 3.9 | Apagado ordenado y `SIGTERM` | RECOMENDADO | CUMPLE PARCIAL | Worker y monitor manejan `SIGTERM`; MCP sin manejador explícito; web depende de Next |
| 3.10 | Contenedor no root | RECOMENDADO | NO CUMPLE | `Dockerfile` no define `USER` |
| 3.11 | Logs estructurados a stdout/stderr, sin secretos | BLOQUEANTE | CUMPLE PARCIAL | Logger JSON en worker/mcp/monitor; web con `console.*` y texto libre |
| 3.12 | Imagen en `us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo` | BLOQUEANTE | NO CUMPLE | CI no publica imágenes; despliegue actual usa el registry del proyecto antiguo |
| 3.13 | Tag inmutable `git-<sha>`/digest; sin `latest` | BLOQUEANTE | NO CUMPLE | Tags `v4-global`/`f8` mutables; Slither usa `:latest` (no runtime) |
| 3.14 | Escaneo de vulnerabilidades sin críticos abiertos | BLOQUEANTE (si habilitado) | PENDIENTE | `containerscanning` deshabilitado en la plataforma; auditoría npm informativa y no bloqueante |
| 3.15 | Sin privilegios ni socket Docker | BLOQUEANTE | CUMPLE | Dockerfile no usa privilegios ni monta el socket |
| 3.16 | Imágenes base de registros aprobados | BLOQUEANTE | PENDIENTE | `node:24-bookworm-slim` de Docker Hub; falta confirmación de aprobación y fijar digest |
| 3.17 | Tamaño razonable y capas mínimas | RECOMENDADO | CUMPLE PARCIAL | Imagen única con monorepo completo y dependencias de desarrollo; no se midió tamaño ni se optimizó |

### 5.3 §4 CI/CD

| # | Requisito (resumen) | Nivel | Estado | Evidencia / brecha |
|---|---|---|---|---|
| 4.1 | `.gitlab-ci.yml` integrado con plantilla/componente de `plataforma-cicd` | BLOQUEANTE | NO CUMPLE | Pipeline propio sin include/plantilla central |
| 4.2 | Tests, lint, build y validación de catálogo/política | BLOQUEANTE | CUMPLE PARCIAL | Tests/lint/typecheck/E2E sí; no hay build completo de imágenes ni validación de catálogo |
| 4.3 | `main` y tags de release protegidos | BLOQUEANTE | PENDIENTE | No verificable desde el repo; requiere configuración GitLab |
| 4.4 | La app construye/publica la imagen pero no despliega recursos compartidos | BLOQUEANTE | NO CUMPLE | No construye ni publica imágenes en CI; el despliegue se hace fuera |
| 4.5 | Despliegue disparado en pipeline central | BLOQUEANTE | NO CUMPLE | No hay trigger ni job central |
| 4.6 | WIF, sin claves JSON de larga duración | BLOQUEANTE | CUMPLE PARCIAL | Scripts del proyecto antiguo crean WIF (`20-iam-and-wif.sh`), pero el pipeline no lo usa ni apunta a `plataforma-anlu-es`; no hay claves JSON en CI |
| 4.7 | Aprobación humana / entorno protegido en producción | BLOQUEANTE | NO CUMPLE | No hay environments ni aprobadores |
| 4.8 | Pipeline central valida catálogo, política, imagen, commit, SA y secretos | BLOQUEANTE | NO CUMPLE | No existe despliegue central |
| 4.9 | Registro/invocación del Deployment Ledger | BLOQUEANTE | NO CUMPLE | Sin ledger ni registro |
| 4.10 | Evidencia: URL, imagen/digest, revisión, healthcheck | BLOQUEANTE | NO CUMPLE | Evidencia manual en docs; no generada por pipeline central |
| 4.11 | `PlatformGrant` + acceso + registro (ruta alternativa) | BLOQUEANTE (si aplica) | PENDIENTE | Propuesta lista; grant no tramitado |
| 4.12 | Pipeline de app sin `run.developer`/`iam.serviceAccountUser` | BLOQUEANTE | CUMPLE PARCIAL | El pipeline GitLab no tiene esos permisos, pero `20-iam-and-wif.sh:48–52` provisiona una SA de CI con `run.admin`+`serviceAccountUser` que debe retirarse |
| 4.13 | Sin deploys manuales con `gcloud`/`docker` en producción | BLOQUEANTE | NO CUMPLE | `70-deploy-apps.sh`, `f8-build-images.sh`, `deploy-monitor.sh` son el mecanismo real |
| 4.14 | Artefactos de test/cobertura y logs publicados | RECOMENDADO | CUMPLE | Artifacts de coverage, Playwright, certifications, evidencias |
| 4.15 | Changelog/release notes por versión | RECOMENDADO | CUMPLE PARCIAL | Tags de release, pero sin `CHANGELOG` ni notas |

### 5.4 §5 Identidad, IAM y secretos

| # | Requisito (resumen) | Nivel | Estado | Evidencia / brecha |
|---|---|---|---|---|
| 5.1 | SA de runtime propia por servicio | BLOQUEANTE | NO CUMPLE | Una sola `hotel-mcp-run` para worker, mcp y web |
| 5.2 | SA distinta de default/`platgcp-sa`/`dsh-anlu-es`/owner/editor | BLOQUEANTE | CUMPLE PARCIAL | La SA actual es dedicada; no existen las SAs de destino ni el reparto final |
| 5.3 | Permisos mínimos de runtime | BLOQUEANTE | NO CUMPLE | SA compartida con `secretAccessor` sobre todos los secretos en bloque |
| 5.4 | SA de build solo puede escribir en el registry permitido | BLOQUEANTE | NO CUMPLE | No hay SA de build en el pipeline; la CI antigua tiene permisos amplios |
| 5.5 | Identidad de despliegue solo desde pipeline central | BLOQUEANTE | NO CUMPLE | Deploys manuales con la identidad de la estación/usuario |
| 5.6 | Sin claves JSON de SA en CI | BLOQUEANTE | CUMPLE | No se encontraron claves JSON en CI; el modelo previsto es WIF |
| 5.7 | Secretos solo por referencia a Secret Manager | BLOQUEANTE | CUMPLE | `--set-secrets` en los scripts; variables cargadas por entorno |
| 5.8 | Cero contraseñas/tokens/claves en repo, `.env`, CI o imagen | BLOQUEANTE | NO CUMPLE | Archivo con credenciales en claro trackeado y en `origin/main`; `.env.example` con claves dev |
| 5.9 | Secretos no impresos en logs/errores/URLs/health | BLOQUEANTE | CUMPLE PARCIAL | Los health endpoints no exponen secretos; no se auditó toda la salida de logs |
| 5.10 | Nombres y versiones de secretos declarados en catálogo | BLOQUEANTE | NO CUMPLE | Sin catálogo; scripts usan `:latest` |
| 5.11 | Rotación de secretos y responsable definidos | RECOMENDADO | CUMPLE PARCIAL | `docs/RUNBOOK.md` §6 Rotación; falta responsable formal y procedimiento verificado tras la fuga |
| 5.12 | La app no escribe secretos en disco ni los devuelve por API | BLOQUEANTE | CUMPLE | Revisión estática no encontró escritura de secretos; no consta exposición en health |
| 5.13 | Permisos de SA limitados al proyecto/recursos necesarios | BLOQUEANTE | NO CUMPLE | Mismos hallazgos de 5.1/5.3; CI con permisos amplios |
| 5.14 | Variables CI sensibles `protected` y `masked` | RECOMENDADO | PENDIENTE | No verificable; el pipeline actual no usa secretos de despliegue |

### 5.5 §6 Runtime y red (Cloud Run)

| # | Requisito (resumen) | Nivel | Estado | Evidencia / brecha |
|---|---|---|---|---|
| 6.1 | Ingress `internal` o `internal-and-cloud-load-balancing`; no `all` | BLOQUEANTE | NO CUMPLE | `70-deploy-apps.sh` no fija `--ingress`; queda el valor por defecto |
| 6.2 | `allow_unauthenticated: false` por defecto | BLOQUEANTE | NO CUMPLE | `--allow-unauthenticated` en worker, mcp y web (`70-deploy-apps.sh:251,268,286`) |
| 6.3 | Escucha en el puerto declarado (8080 por defecto) | BLOQUEANTE | CUMPLE PARCIAL | Web en 3000; MCP sin lectura de `PORT`; ver H-07 |
| 6.4 | Límites de CPU, memoria, mín/máx y timeout definidos | BLOQUEANTE | CUMPLE PARCIAL | Scripts fijan recursos y escalado de web/worker/mcp; timeout no declarado; catálogo destino pendiente |
| 6.5 | Labels `managed-by`, `platform`, `app`, `owner`, `commit` | BLOQUEANTE | NO CUMPLE | Solo `app`/`role` en el placeholder; sin `commit` |
| 6.6 | Sin IP pública ni exposición directa a Internet | BLOQUEANTE | NO CUMPLE | Servicios actuales con `run.app` públicos y `--allow-unauthenticated` |
| 6.7 | Red privada/VPC justificada y aprobada (PGA deshabilitado) | BLOQUEANTE (si aplica) | PENDIENTE | La propuesta pide Direct VPC Egress; falta aprobación y reglas |
| 6.8 | Sin privilegios elevados ni socket Docker | BLOQUEANTE | CUMPLE | No se usan |
| 6.9 | Tolera reinicios y escalado horizontal | BLOQUEANTE | CUMPLE PARCIAL | Web sí en diseño; worker/monitor con `max=1` por diseño (justificable); imágenes en disco rompen horizontalidad |
| 6.10 | No depende de estado en memoria/local | BLOQUEANTE | NO CUMPLE | Subidas a disco local; revisar también caches/sesiones en memoria |
| 6.11 | Arranque dentro del timeout de Cloud Run | BLOQUEANTE | PENDIENTE | No medido en destino; el arranque local/CI no lo garantiza |
| 6.12 | Concurrencia y escalado justificados | RECOMENDADO | CUMPLE PARCIAL | Parámetros definidos en scripts; justificación parcial en la propuesta |
| 6.13 | Workers sin HTTP: plataforma alternativa o health + min justificado | BLOQUEANTE | CUMPLE | Worker y monitor tienen `/health` y `min=1` justificado |

### 5.6 §7 Observabilidad, salud y operación

| # | Requisito (resumen) | Nivel | Estado | Evidencia / brecha |
|---|---|---|---|---|
| 7.1 | Healthcheck verificado tras el despliegue | BLOQUEANTE | CUMPLE PARCIAL | Evidencia manual en `DESPLIEGUE_INICIAL.md`; no lo verifica el pipeline |
| 7.2 | Logs estructurados con nivel, timestamp, servicio y sin secretos | BLOQUEANTE | CUMPLE PARCIAL | Shared logger en worker/mcp/monitor; web con `console.*` |
| 7.3 | Identificador de solicitud/correlación en logs | RECOMENDADO | NO CUMPLE | `requestId` definido en el logger pero sin uso propagado encontrado |
| 7.4 | Métricas de tráfico/errores/latencia | RECOMENDADO | CUMPLE PARCIAL | Métricas de plataforma Cloud Run/Monitoring; métricas de aplicación no instrumentadas |
| 7.5 | Runbook de operación | BLOQUEANTE | CUMPLE | `docs/RUNBOOK.md` (despliegue, incidencias, rotación, release) |
| 7.6 | Responsable y canal de contacto para incidentes | BLOQUEANTE | CUMPLE PARCIAL | Correos/documentación; sin `CODEOWNERS` ni catálogo |
| 7.7 | Rollback documentado y reversible | BLOQUEANTE | CUMPLE | `docs/RUNBOOK.md`; evidencia de rollback en `RepoTecnico/evidencias/` |
| 7.8 | Procedimiento ante indisponibilidad de dependencias externas | RECOMENDADO | CUMPLE PARCIAL | Runbook de incidencias común; no hay matriz específica de dependencias |
| 7.9 | Alertas específicas del servicio | RECOMENDADO | CUMPLE PARCIAL | Monitor de la app y alertas del proyecto antiguo; en destino faltan alertas y verificación de entrega |
| 7.10 | Sin único punto de fallo no respaldado para datos críticos | BLOQUEANTE | CUMPLE PARCIAL | Backups del proyecto antiguo; en destino la VM única exige backups/snapshots y prueba de restore |
| 7.11 | Backups y restauración definidos con plataforma (si stateful) | BLOQUEANTE (si aplica) | CUMPLE PARCIAL | `test:dr`, evidencias y backups; falta incluir `hotel_nft`, Redis y Anvil en el plan de la plataforma |
| 7.12 | Apagado ordenado sin perder trabajo aceptado | RECOMENDADO | CUMPLE PARCIAL | Worker/monitor manejan `SIGTERM`; MCP/web sin prueba de cierre ordenado |

### 5.7 §8 Versionado, trazabilidad y Deployment Ledger

| # | Requisito (resumen) | Nivel | Estado | Evidencia / brecha |
|---|---|---|---|---|
| 8.1 | Versión identificable por despliegue de producción | BLOQUEANTE | CUMPLE PARCIAL | Tags `release-*`/`entrega-final-*`; no semver ni fuente de versión declarada |
| 8.2 | SHAs completo y corto en el ledger | BLOQUEANTE | NO CUMPLE | No existe ledger |
| 8.3 | `commit_count` en el ledger | BLOQUEANTE | NO CUMPLE | No existe ledger |
| 8.4 | Imagen por tag de commit/digest en el ledger | BLOQUEANTE | NO CUMPLE | Sin ledger; imágenes por tag mutable |
| 8.5 | Pipeline, job, rama, plataforma, fecha y estado | BLOQUEANTE | NO CUMPLE | Sin registro central |
| 8.6 | Healthcheck y revisión desplegada | BLOQUEANTE | NO CUMPLE | Sin registro central |
| 8.7 | Revisión anterior / rollback target | BLOQUEANTE | NO CUMPLE | Rollback documentado, pero no en ledger |
| 8.8 | `PlatformGrant` registrado | BLOQUEANTE (si aplica) | PENDIENTE | Aún no existe el grant |
| 8.9 | Registro único por intento, incluidos fallos | BLOQUEANTE | NO CUMPLE | Sin ledger |
| 8.10 | Registro sin secretos | BLOQUEANTE | PENDIENTE | No hay ledger; además existe fuga de secretos en el repo |
| 8.11 | Release notes/changelog por versión | RECOMENDADO | NO CUMPLE | Sin `CHANGELOG` ni notas de versión |

---

## 6. Prohibiciones (§9)

| # | Prohibición | Estado | Evidencia |
|---|---|---|---|
| 9.1 | Tags mutables (`latest` u otros) | NO CUMPLE | Deploys con `v4-global`/`f8`; Slither `:latest` |
| 9.2 | Imágenes fuera del Artifact Registry permitido | NO CUMPLE | Se publica en el registry del proyecto antiguo, no en `microservices-repo` |
| 9.3 | Secretos en repo/Dockerfile/ARG/ENV/CI/logs | NO CUMPLE | Credenciales en claro versionadas y en remoto; claves dev en `.env.example` |
| 9.4 | SA propietaria/`platgcp-sa`/`dsh-anlu-es`/default como identidad | CUMPLE PARCIAL | La SA actual es dedicada; el destino no tiene SAs provisionadas |
| 9.5 | Claves JSON de SA de larga duración en CI | CUMPLE | No presentes en los pipelines |
| 9.6 | `gcloud run deploy`, `docker push` o cambios directos en VM en producción | NO CUMPLE | Scripts manuales son el mecanismo de despliegue |
| 9.7 | Ingress `all` o `allow_unauthenticated` sin aprobación | NO CUMPLE | Worker/mcp/web con `--allow-unauthenticated`; sin `--ingress` |
| 9.8 | Contenedores privilegiados o socket Docker | CUMPLE | No se usan |
| 9.9 | Estado local/datos críticos en el contenedor | NO CUMPLE | Subida de imágenes a `docs/imagenes` |
| 9.10 | Desplegar BD/cadenas/stateful desde el pipeline de aplicación | CUMPLE PARCIAL | El pipeline no despliega nada; los scripts manuales sí provisionan despliegue de apps. No hay un adapter estatal autorizado |
| 9.11 | Cambiar SA/target/secretos/ingress sin MR al catálogo | NO CUMPLE | No hay catálogo ni proceso MR |
| 9.12 | Plataforma alternativa sin `PlatformGrant` | PENDIENTE | No hay grant todavía |
| 9.13 | Usar identidad de despliegue compartida en plataforma alternativa | PENDIENTE | Sin grant; se propone identidad WIF acotada |
| 9.14 | Deploys manuales en recursos compartidos sin break-glass auditado | NO CUMPLE | Deploys manuales sin procedimiento de break-glass |

---

## 7. Evidencia mínima para aprobar el onboarding (§10)

| Evidencia requerida | Estado actual |
|---|---|
| MR al catálogo central | No existe (solo propuesta) |
| Pipeline de build verde | Parcial: GitLab CI verde de tests/lint, sin build de imágenes |
| Imagen publicada y digest | No en el registry destino; tags mutables en el antiguo |
| Runtime SA y permisos revisados | No: SA única compartida, sin SAs destino |
| Secretos declarados y referenciados | No: sin catálogo; `:latest` y credenciales en repo |
| Pipeline central ejecutado | No |
| Healthcheck OK | Evidencia manual histórica; sin verificación automatizada en destino |
| Registro en Deployment Ledger | No |
| Rollback probado o documentado | Documentado en `docs/RUNBOOK.md` y evidencias históricas |
| Runbook y contacto | Runbook sí; `CODEOWNERS`/catálogo pendientes |
| `PlatformGrant` (si aplica) | No tramitado |
| Aprobación | No existe aún |

---

## 8. Plan de remediación priorizado

### P0 — bloqueantes antes de cualquier solicitud de aprobación

| Acción | Requisitos que cierra | Responsable | Estimación |
|---|---|---|---|
1. Rotar credenciales expuestas, retirar el archivo del índice y purgar el historial de Git | 5.8, 9.3, 3.8 | Proyecto + seguridad | 1 día |
2. Implementar en `.gitlab-ci.yml` build/push de las 4 imágenes a `microservices-repo` con tag `git-<sha>` + digest, y trigger del pipeline central | 3.12, 3.13, 4.1, 4.4, 4.5, 9.1, 9.2, 9.6, 9.14 | Proyecto + plataforma | 2–3 días |
3. Eliminar los permisos de despliegue del pipeline/SA de CI y sustituir el despliegue manual por el central | 4.12, 4.13, 5.4, 5.5, 9.6, 9.14 | Proyecto + plataforma | incluido en 2 |
4. Crear SAs de runtime por servicio, secretos por servicio con versiones fijadas y entradas de catálogo | 2.4, 2.6–2.8, 2.10, 5.1, 5.3, 5.10, 5.13 | Plataforma + proyecto | 2–3 días |
5. Corregir exposición: `hotel-web` por LB+Cloud Armor con excepción aprobada; worker/mcp/monitor internal y sin anónimos | 6.1, 6.2, 6.6, 9.7 | Plataforma + proyecto | 1–2 días |
6. Mover la subida de imágenes a almacenamiento compartido (GCS u opción aprobada) y eliminar escritura local | 3.6, 6.10, 9.9 | Proyecto | 1–2 días |
7. Añadir `/health` en la web y unificar `PORT=8080` en los cuatro procesos; verificar arranque | 3.4, 3.5, 6.3 | Proyecto | 0,5 día |
8. Tramitar `PlatformGrant` y provisionar PostgreSQL/Redis en la VM de estado, y acceso al Anvil global existente; 24×7, VPC egress y backups | 2.x, 6.7, 7.10, 7.11, 9.10, 9.12 | Plataforma | 3–5 días |

### P1 — necesarios para la aprobación y operación

| Acción | Requisitos | Estimación |
|---|---|---|
1. Integrar el ledger y conservar evidencia (imagen/digest, revisión, health) desde el pipeline central | 4.9, 4.10, 8.2–8.7, 8.9 | 1 día |
2. Entornos protegidos, aprobación humana y protección de `main`/tags | 4.3, 4.7, 2.10 | 0,5 día |
3. Logs JSON y correlación en la web; verificar ausencia de secretos en logs | 3.11, 7.2, 7.3 | 1 día |
4. Definir `version_source`/tags semver, `CODEOWNERS` y release notes | 2.2, 2.9, 7.6, 8.1, 8.11 | 0,5 día |
5. Documento de rotación y responsable de custodia de secretos; probar rotación | 5.11 | 0,5 día |
6. Verificar/aprobar imágenes base y fijarlas por digest; habilitar escaneo de vulnerabilidades | 3.2, 3.14, 3.16 | según plataforma |
7. Runbook de dependencias externas y matriz de alertas del servicio | 7.8, 7.9 | 0,5 día |

### P2 — mejoras

| Acción | Requisitos |
|---|---|
1. `USER` no root y reducción del tamaño de la imagen | 3.10, 3.17 |
2. Cierre ordenado de MCP/web (`SIGTERM`) y prueba | 3.9, 7.12 |
3. Actualizar README (red vigente, Anvil 31337) y documentación divergente | 2.11 |
4. Medir tiempo de arranque y justificar concurrencia/escalado en el catálogo | 6.11, 6.12 |

---

## 9. Conclusión

El proyecto **no puede aprobarse para despliegue en la plataforma Anlu ES en su estado actual**.
La arquitectura propuesta en
[`Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md`](../Viejo/RepoTecnico/Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md)
es compatible con la ruta por defecto (Cloud Run + pipeline central + catálogo + ledger) y con la
ruta alternativa (`PlatformGrant` para PostgreSQL/Redis y acceso al Anvil global), pero exige ejecutar las
adaptaciones de §6 de la propuesta y el plan P0 de este informe.

**Prioridad absoluta:** H-01 (credenciales comprometidas en el repositorio/remoto). Debe tratarse
como incidente de seguridad y resolverse antes de cualquier otra tarea de despliegue.

---

## Anexo A · Archivos examinados (principales)

`Dockerfile`; `.dockerignore`; `.gcloudignore`; `.gitignore`; `.gitlab-ci.yml`;
`.github/workflows/ci.yml`; `package.json`; `pnpm-lock.yaml`; `pnpm-workspace.yaml`;
`infra/gcp/gcp-env.sh`; `infra/gcp/20-iam-and-wif.sh`; `infra/gcp/50-secrets.sh`;
`infra/gcp/60-cloud-run.sh`; `infra/gcp/70-deploy-apps.sh`; `infra/gcp/f8-build-images.sh`;
`infra/gcp/deploy-monitor.sh`; `infra/docker/cloudbuild.yaml`; `apps/web/src/app/health/*`;
`apps/web/src/app/api/health/route.ts`; `apps/worker/src/config.ts`; `apps/mcp/src/config.ts`;
`apps/monitor/src/config.ts`; `apps/web/src/app/api/admin/rooms/[id]/images/route.ts`;
`apps/web/src/app/api/admin/content/images/route.ts`; `apps/web/src/lib/room-images.ts`;
`packages/shared/src/logger.ts`; `docs/RUNBOOK.md`; `README.md`;
`Viejo/RepoTecnico/DESPLIEGUE_INICIAL.md`; `Viejo/RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md`
(solo categorías, sin reproducir valores); `RepoTecnico/BaseOperaciones/*`;
`Requisitos_para_Desplegar_Proyectos_v1.0.md`; informes y propuesta de infraestructura global.

---

**Fin del informe.**
