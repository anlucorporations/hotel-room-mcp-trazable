# Requisitos para desplegar un proyecto en la infraestructura Anlu ES

## Documento normativo v1.0 — checklist de cumplimiento

| | |
|---|---|
| **Fecha** | 2026-12-16 |
| **Base** | Propuesta `Mecanismo global de despliegues y publicaciones` v1.1 |
| **Cuenta GCP** | `anlucorporationses@gmail.com` |
| **Proyecto base** | `plataforma-anlu-es` (`231532956579`) |
| **Región / zona** | `us-central1` / `us-central1-a` |
| **Grupo GitLab** | `anlucorporations` |
| **Clasificación** | Interna. No contiene secretos. |

> **Alcance.** Este documento define las características que debe cumplir un proyecto de software (repositorio GitLab) para poder desplegarse en la infraestructura. El **camino por defecto** es el pipeline central de `plataforma-cicd`; un proyecto puede usar una **plataforma alternativa** con el acceso adecuado y una `PlatformGrant`, cumpliendo además los requisitos base y registrando el despliegue en el Deployment Ledger.
>
> **Niveles:** `BLOQUEANTE` = sin esto no se aprueba el despliegue por el camino por defecto. `RECOMENDADO` = buena práctica, no bloquea el onboarding inicial.

---

## 0. Checklist rápido

- [ ] Repositorio en GitLab `anlucorporations/<proyecto>` con responsable y contacto.
- [ ] Servicio registrado en el catálogo central de `plataforma-cicd`.
- [ ] Tipo de carga compatible con Cloud Run (stateless HTTP) o plataforma alternativa aprobada.
- [ ] `Dockerfile` reproducible, imagen `linux/amd64`, puerto 8080 configurable.
- [ ] Endpoint `/health` o `/healthz` que responde 2xx sin autenticación.
- [ ] Tests, lint y build en el pipeline; rama y tag protegidos.
- [ ] Imagen publicada en Artifact Registry con tag por commit SHA o digest; nunca `latest`.
- [ ] Runtime service account dedicada, de mínimo privilegio y autorizada.
- [ ] Secretos solo por referencia a Secret Manager; cero secretos en repositorio, CI o imagen.
- [ ] Pipeline de aplicación sin permisos de despliegue sobre los recursos compartidos.
- [ ] Pipeline central valida catálogo/política/imagen y despliega con WIF.
- [ ] Healthcheck verificado después del despliegue.
- [ ] Registro escrito en el Deployment Ledger con todos los campos obligatorios.
- [ ] Rollback identificado y probado.
- [ ] Runbook, contacto y responsables documentados.
- [ ] Si aplica plataforma alternativa: `PlatformGrant` vigente, acceso IAM/credenciales propios, adaptador o pipeline autorizado y registro en el ledger.
- [ ] No se incumple ninguna prohibición de §9.

---

## 1. Resumen de cumplimiento

Un proyecto es apto para desplegarse cuando cumple cuatro bloques:

| Bloque | Qué exige | Evidencia |
|---|---|---|
| **1. Proyecto y servicio** | Identidad, responsable, servicio registrado, tipo de carga, destino | MR al catálogo central |
| **2. Código, build y artefacto** | Dockerfile, tests, puerto, health, imagen inmutable y publicada | Pipeline de build + digest de imagen |
| **3. Identidad, secretos y CI/CD** | Runtime SA dedicada, Secret Manager, WIF, pipeline central y aprobaciones | SA, secretos referenciados, pipeline |
| **4. Operación y trazabilidad** | Healthcheck, rollback, runbook, labels y registro central | Resultado de salud, ledger, runbook |

El **camino por defecto** es el pipeline central con `target: cloudrun` en `plataforma-anlu-es`. Las **plataformas alternativas** se permiten con `PlatformGrant`, acceso a la plataforma y registro del despliegue; no sustituyen los requisitos base.

---

## 2. Proyecto y servicio

| # | Requisito | Nivel | Evidencia |
|---|---|---|---|
| 2.1 | Repositorio en el grupo GitLab `anlucorporations`, con ruta `anlucorporations/<proyecto>` | BLOQUEANTE | URL del repositorio |
| 2.2 | Responsable del servicio y contacto operativo identificados | BLOQUEANTE | Campo `owner` del catálogo y `CODEOWNERS` |
| 2.3 | Nombre de servicio en minúsculas, con guiones, sin espacios ni barras: patrón sugerido `^[a-z][a-z0-9-]{1,40}$` | BLOQUEANTE | Entrada de catálogo |
| 2.4 | Servicio registrado en el catálogo central de `plataforma-cicd` | BLOQUEANTE | MR aprobado al catálogo |
| 2.5 | Tipo de carga declarado: **stateless HTTP/contenedor** para la ruta por defecto; cargas con estado, workers sin HTTP, bases de datos o cadenas requieren plataforma alternativa aprobada | BLOQUEANTE | Campo `workload_type` del catálogo |
| 2.6 | Proyecto GCP, región, registro y plataforma destino declarados | BLOQUEANTE | Catálogo central |
| 2.7 | Runtime service account definida y autorizada | BLOQUEANTE | Correo de la SA en el catálogo |
| 2.8 | Secretos necesarios declarados por nombre y versión | BLOQUEANTE | Campos `secrets` del catálogo |
| 2.9 | Fuente de versión declarada (tag semver, `VERSION`, `package.json`, `pyproject.toml`, etc.) | BLOQUEANTE | Campo `version_source` |
| 2.10 | Entorno de despliegue y aprobadores definidos | BLOQUEANTE | Catálogo + entorno protegido |
| 2.11 | Dependencias externas (bases de datos, APIs, cadenas, colas) documentadas | RECOMENDADO | Runbook / README |
| 2.12 | Dependencia de datos personales o regulados identificada | RECOMENDADO | Runbook / ficha de servicio |

---

## 3. Código, build y artefacto

| # | Requisito | Nivel | Evidencia |
|---|---|---|---|
| 3.1 | `Dockerfile` versionado en el repositorio | BLOQUEANTE | Archivo en el repo |
| 3.2 | Build reproducible: dependencias fijadas con lockfile o versión exacta | BLOQUEANTE | Lockfile y pipeline |
| 3.3 | Imagen `linux/amd64` | BLOQUEANTE | Inspección de imagen |
| 3.4 | Puerto de escucha configurable por `PORT`; por defecto 8080 | BLOQUEANTE | `Dockerfile` y código |
| 3.5 | Endpoint `/health` o `/healthz` que devuelve 2xx sin autenticación y sin filtrar secretos | BLOQUEANTE | `curl`/pipeline |
| 3.6 | Aplicación sin estado local: no escribir en disco local como fuente de verdad | BLOQUEANTE | Revisión de código / runbook |
| 3.7 | Tests unitarios/integración, lint y build ejecutados en CI | BLOQUEANTE | Pipeline verde |
| 3.8 | La imagen no contiene secretos ni credenciales; tampoco en `ARG`, `ENV` o capas de build | BLOQUEANTE | Escaneo de imagen / revisión |
| 3.9 | Apagado ordenado y manejo de `SIGTERM` | RECOMENDADO | Código / prueba |
| 3.10 | Contenedor no ejecuta como root cuando la aplicación lo permite | RECOMENDADO | `USER` en el Dockerfile |
| 3.11 | Logs estructurados a `stdout`/`stderr`, sin datos sensibles | BLOQUEANTE | Revisión de logs |
| 3.12 | Imagen publicada en `us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo` | BLOQUEANTE | Artifact Registry |
| 3.13 | Tag inmutable: `git-<commit-SHA>` o digest; **prohibido `latest`** | BLOQUEANTE | Pipeline + Artifact Registry |
| 3.14 | Escaneo de vulnerabilidades habilitado y sin hallazgos críticos abiertos | BLOQUEANTE (cuando esté habilitado en Fase 0) | Resultado del escaneo |
| 3.15 | La aplicación no requiere privilegios ni acceso al socket de Docker | BLOQUEANTE | Dockerfile / revisión |
| 3.16 | No se usan imágenes base de registros no aprobados en runtime | BLOQUEANTE | Revisión de Dockerfile |
| 3.17 | Tamaño de imagen razonable y capas mínimas | RECOMENDADO | Inspección de imagen |

---

## 4. CI/CD

| # | Requisito | Nivel | Evidencia |
|---|---|---|---|
| 4.1 | `.gitlab-ci.yml` versionado e integrado con la plantilla/componente de `plataforma-cicd` | BLOQUEANTE | Pipeline |
| 4.2 | Etapas de validación: tests, lint, build y validación del catálogo/política | BLOQUEANTE | Pipeline verde |
| 4.3 | Rama `main` y tags de release protegidos | BLOQUEANTE | Configuración de GitLab |
| 4.4 | El pipeline de aplicación construye y publica la imagen, pero **no** despliega los recursos compartidos | BLOQUEANTE | `.gitlab-ci.yml` |
| 4.5 | El despliegue por defecto se dispara en el pipeline central de `plataforma-cicd` | BLOQUEANTE | Job de trigger |
| 4.6 | Autenticación a GCP por Workload Identity Federation; sin claves JSON de larga duración en CI | BLOQUEANTE | Configuración ID token / WIF |
| 4.7 | Aprobación humana o entorno protegido para producción | BLOQUEANTE | Environment / MR |
| 4.8 | El pipeline central valida catálogo, política, imagen, commit, SA y secretos antes de desplegar | BLOQUEANTE | Log del pipeline central |
| 4.9 | El pipeline registra o invoca el registro en el Deployment Ledger | BLOQUEANTE | Fila/objeto del ledger |
| 4.10 | El pipeline conserva evidencia: URL, imagen/digest, revisión, healthcheck | BLOQUEANTE | Artifact/logs |
| 4.11 | Para plataforma alternativa: `PlatformGrant`, acceso propio o adaptador central, y registro del despliegue | BLOQUEANTE (solo ruta alternativa) | Grant + job de registro |
| 4.12 | El pipeline de aplicación no tiene `run.developer`, `iam.serviceAccountUser` ni permisos equivalentes sobre la plataforma compartida | BLOQUEANTE | IAM auditable |
| 4.13 | No se ejecutan deploys manuales con `gcloud`/`docker` en producción | BLOQUEANTE | Revisión y logs |
| 4.14 | Se publican artefactos de test/cobertura y logs del pipeline | RECOMENDADO | Job artifacts |
| 4.15 | El proceso de release genera changelog o notas de versión | RECOMENDADO | Tag/release |

---

## 5. Identidad, IAM y secretos

| # | Requisito | Nivel | Evidencia |
|---|---|---|---|
| 5.1 | Runtime service account propia por servicio | BLOQUEANTE | IAM/catálogo |
| 5.2 | La SA de runtime no es la SA por defecto de Compute, `platgcp-sa`, `dsh-anlu-es` ni una cuenta con `roles/owner` o `roles/editor` | BLOQUEANTE | IAM/catálogo |
| 5.3 | La SA de runtime tiene solo los permisos necesarios para su función | BLOQUEANTE | Revisión IAM |
| 5.4 | La SA de build/publicación solo puede escribir en el repositorio de Artifact Registry permitido | BLOQUEANTE | IAM |
| 5.5 | La identidad de despliegue (`sa-gitlab-deployer`) solo se usa desde el pipeline central autorizado | BLOQUEANTE | WIF/IAM |
| 5.6 | No se usan claves JSON de service account en variables CI, repositorios ni imágenes | BLOQUEANTE | Revisión CI/Git |
| 5.7 | Todos los secretos se referencian desde Secret Manager | BLOQUEANTE | Catálogo y código |
| 5.8 | Cero contraseñas, tokens o claves API en repositorio, `.env` versionado, manifiestos, CI o imágenes | BLOQUEANTE | Escaneo de secretos |
| 5.9 | Los secretos no se imprimen en logs, errores, URLs ni respuestas de healthcheck | BLOQUEANTE | Revisión de logs |
| 5.10 | Los nombres de secretos y versiones están declarados en el catálogo | BLOQUEANTE | Catálogo |
| 5.11 | Rotación de secretos y responsable de custodia definidos | RECOMENDADO | Runbook |
| 5.12 | La aplicación no escribe secretos en disco local ni los devuelve por API | BLOQUEANTE | Revisión de código |
| 5.13 | Permisos de la SA de runtime limitados al proyecto y a los recursos estrictamente necesarios | BLOQUEANTE | IAM |
| 5.14 | Variables CI sensibles marcadas `protected` y `masked` | RECOMENDADO | Configuración GitLab |

---

## 6. Runtime y red (ruta por defecto: Cloud Run)

| # | Requisito | Nivel | Evidencia |
|---|---|---|---|
| 6.1 | Ingress `internal` o `internal-and-cloud-load-balancing`; prohibido `all` por defecto | BLOQUEANTE | Configuración del servicio |
| 6.2 | `allow_unauthenticated: false` por defecto; cualquier excepción requiere aprobación explícita | BLOQUEANTE | Catálogo/Cloud Run |
| 6.3 | Servicio escuchando en el puerto declarado (8080 por defecto) | BLOQUEANTE | Deploy/healthcheck |
| 6.4 | Límites de CPU, memoria, mínimo/máximo de instancias y timeout definidos | BLOQUEANTE | Catálogo |
| 6.5 | Labels obligatorias: `managed-by`, `platform`, `app`, `owner`, `commit` | BLOQUEANTE | Cloud Run/catálogo |
| 6.6 | No requiere IP pública ni exposición directa a Internet | BLOQUEANTE | Catálogo |
| 6.7 | Si necesita red privada/VPC, está justificado y aprobado (Private Google Access está deshabilitado) | BLOQUEANTE si aplica | Catálogo/diseño |
| 6.8 | Sin privilegios elevados ni acceso al host/socket de Docker | BLOQUEANTE | Configuración |
| 6.9 | El servicio tolera reinicios y escalado horizontal | BLOQUEANTE | Prueba/arquitectura |
| 6.10 | El servicio no depende de estado en memoria local | BLOQUEANTE | Revisión de código |
| 6.11 | Tiempo de arranque dentro del timeout de Cloud Run | BLOQUEANTE | Prueba de arranque |
| 6.12 | Concurrencia y límites de escalado justificados | RECOMENDADO | Ficha de servicio |
| 6.13 | Para workers sin HTTP: plataforma alternativa aprobada o diseño con health endpoint y min instances justificado | BLOQUEANTE | Catálogo/aprobación |

---

## 7. Observabilidad, salud y operación

| # | Requisito | Nivel | Evidencia |
|---|---|---|---|
| 7.1 | Healthcheck verificado tras el despliegue | BLOQUEANTE | Resultado del pipeline |
| 7.2 | Logs estructurados con nivel, timestamp y servicio; sin secretos | BLOQUEANTE | Revisión de logs |
| 7.3 | Identificador de solicitud/correlación en logs | RECOMENDADO | Código |
| 7.4 | Métricas mínimas de tráfico/errores/latencia expuestas o instrumentadas | RECOMENDADO | Código/monitorización |
| 7.5 | Runbook de operación: arranque, parada, rollback, dependencias y contactos | BLOQUEANTE | Documento en el repo |
| 7.6 | Responsable y canal de contacto para incidentes | BLOQUEANTE | Catálogo/CODEOWNERS |
| 7.7 | Rollback documentado y reversible | BLOQUEANTE | Runbook + prueba |
| 7.8 | Procedimiento ante indisponibilidad de dependencias externas | RECOMENDADO | Runbook |
| 7.9 | Alertas específicas del servicio definidas o justificadas | RECOMENDADO | Monitoring |
| 7.10 | El servicio no depende de un único punto no respaldado para datos críticos | BLOQUEANTE | Diseño/runbook |
| 7.11 | Si es stateful, backups y restauración definidos con el equipo de plataforma | BLOQUEANTE si aplica | Plan de backup/restore |
| 7.12 | El servicio se apaga de forma ordenada y no pierde trabajo aceptado | RECOMENDADO | Prueba |

---

## 8. Versionado, trazabilidad y Deployment Ledger

| # | Requisito | Nivel | Evidencia |
|---|---|---|---|
| 8.1 | Cada despliegue de producción usa una versión identificable (tag semver recomendado; en su defecto versión declarada) | BLOQUEANTE | Tag/versión + ledger |
| 8.2 | Se registra el SHA completo y corto del commit | BLOQUEANTE | Ledger |
| 8.3 | Se registra `commit_count` (`git rev-list --count HEAD`) | BLOQUEANTE | Ledger |
| 8.4 | Se registra la imagen por tag de commit o, preferiblemente, por digest | BLOQUEANTE | Ledger |
| 8.5 | Se registran pipeline, job, rama, plataforma, fecha y estado | BLOQUEANTE | Ledger |
| 8.6 | Se registran resultado del healthcheck y la revisión desplegada | BLOQUEANTE | Ledger |
| 8.7 | Se registra la revisión anterior o el rollback target | BLOQUEANTE | Ledger |
| 8.8 | Se registra el `PlatformGrant` en plataformas alternativas | BLOQUEANTE si aplica | Ledger |
| 8.9 | El proyecto se despliega con un registro único por intento, incluidos los fallos | BLOQUEANTE | Ledger |
| 8.10 | El registro no contiene secretos | BLOQUEANTE | Revisión |
| 8.11 | Release notes/changelog por versión | RECOMENDADO | Git release |

El **Deployment Ledger** central es la fuente de verdad de despliegues: proyecto, fecha, plataforma, versión, SHA, `commit_count`, imagen/digest, revisión, estado, salud, responsables etc. La ruta por defecto lo escribe automáticamente; la ruta alternativa debe invocar el registro central.

---

## 9. Prohibiciones

No se permite:

1. Desplegar con `latest` o tags mutables.
2. Publicar imágenes fuera de Artifact Registry para la ruta por defecto.
3. Incluir secretos en repositorio, `Dockerfile`, `ARG`, `ENV`, build args, manifiestos, variables CI no protegidas o logs.
4. Usar la cuenta propietaria, `platgcp-sa`, `dsh-anlu-es` o la SA por defecto de Compute como identidad de runtime o de CI.
5. Usar claves JSON de service account de larga duración en CI.
6. Ejecutar `gcloud run deploy`, `docker push` o cambios directos en VM como atajo en producción.
7. Exponer un servicio con ingress `all` o `allow_unauthenticated` sin aprobación.
8. Ejecutar contenedores privilegiados o montar el socket de Docker.
9. Guardar estado local o datos críticos en el contenedor.
10. Deployar bases de datos, cadenas o servicios stateful desde el pipeline de aplicación.
11. Cambiar runtime SA, target, secretos o ingress sin MR al catálogo central.
12. Desplegar en una plataforma alternativa sin `PlatformGrant` vigente o sin registrar el despliegue.
13. Usar la identidad de despliegue de la plataforma compartida para una plataforma alternativa.
14. Hacer despliegues manuales en los recursos compartidos sin procedimiento break-glass auditado.

---

## 10. Evidencia mínima para aprobar el onboarding

| Evidencia | Dónde se ve |
|---|---|
| MR al catálogo central | GitLab |
| Pipeline de build verde | GitLab CI |
| Imagen publicada y digest | Artifact Registry |
| Runtime SA y permisos revisados | IAM / catálogo |
| Secretos declarados y referenciados | Catálogo / Secret Manager |
| Pipeline central ejecutado | GitLab / logs |
| Healthcheck OK | Pipeline / endpoint |
| Registro en el Deployment Ledger | BigQuery / GCS / Cloud Logging |
| Rollback probado o documentado | Runbook / pipeline |
| Runbook y contacto | Repositorio / catálogo |
| `PlatformGrant` (si aplica) | Catálogo / ledger |
| Aprobación | Entorno protegido / MR |

---

## 11. Ejemplo de entrada de catálogo

```yaml
apiVersion: anlu.plataforma/v1
kind: Deployment
metadata:
  name: mi-servicio
spec:
  owner:
    gitlab_project: anlucorporations/mi-servicio
  workload_type: http-stateless
  target: cloudrun
  gcp:
    project: plataforma-anlu-es
    region: us-central1
    registry: us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo
  image:
    name: mi-servicio
    tag_from: commit_sha
  version_source: git_tag
  runtime:
    service_account: sa-mi-servicio@plataforma-anlu-es.iam.gserviceaccount.com
    ingress: internal
    allow_unauthenticated: false
    port: 8080
  scaling:
    min_instances: 0
    max_instances: 2
  resources:
    cpu: "1"
    memory: "512Mi"
  health:
    path: /health
  secrets: []
  labels:
    managed-by: gitlab-ci
    platform: anlu-es
    app: mi-servicio
```

> El catálogo central es la fuente de verdad de la configuración; una copia local del manifiesto en el repositorio es opcional y solo sirve para preflight.

---

## 12. Documentos relacionados

- [Propuesta del mecanismo global v1.1](./Propuesta_Mecanismo_Despliegues_Globales_v1.1.md)
- [Flujo de trabajo del despliegue](./Diagramas/Flujo_Despliegue.md)
- [Informe de infraestructura GCP](./Informe_Infraestructura_GCP_anlucorporationses_2026-12-16.md)

---

**Fin del documento.**
