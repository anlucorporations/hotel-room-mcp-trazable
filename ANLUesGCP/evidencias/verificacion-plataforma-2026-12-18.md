# Verificación del estado de la plataforma Anlu ES (2026-12-18)

| | |
|---|---|
| **Fecha** | 2026-12-18, ~16:00 UTC |
| **Cuenta / proyecto** | `anlucorporationses@gmail.com` · `plataforma-anlu-es` (`231532956579`) |
| **Método** | Consultas `gcloud`/`bq` de solo lectura y API de GitLab |
| **Resultado** | Bootstrap de la plataforma **operativo**; recursos del hotel **sin provisionar** |
| **Clasificación** | Interna. Sin secretos. |

## 1. Recursos del hotel (ausentes)

| Recurso | Comprobación | Resultado |
|---|---|---|
| Cloud Run | `gcloud run services list --region=us-central1` | 5 servicios de plataforma (`llm-proxy`, `mcp-orchestrator-bot`, `pgadmin-tool`, `piloto`, `preview-services`); **ninguno `hotel-*`** |
| Service Accounts | `gcloud iam service-accounts list` filtrado por `hotel` | Ninguna `sa-hotel-*` |
| Secret Manager | `gcloud secrets list` | 18 secretos de plataforma; **ninguno `hotel-*`** |
| Artifact Registry | `gcloud artifacts docker images list .../microservices-repo` | Sin imágenes `hotel-*` |
| GCS | `gcloud storage buckets list` / `describe gs://hotel-media` | Buckets `plataforma-anlu-es-backups` y `plataforma-anlu-es-deployments`; **`hotel-media` no existe (404)** |
| Contratos de staging | — | No desplegados (requieren provisión/ventana y P-10) |

## 2. Plataforma base (operativa)

| Recurso | Comprobación | Resultado |
|---|---|---|
| Deployment Ledger | `bq` sobre `plataforma-anlu-es.anlu_platform.deployments` | Tabla existente con **2 filas**, ambas del proyecto `piloto`, `status=success` (última 2026-12-17 20:08 UTC) |
| Bucket de evidencia | `gcloud storage ls gs://plataforma-anlu-es-deployments/` | Prefijo `deployments/` presente |
| Pipeline central | Pipeline de `plataforma-cicd` MR !1 (`1cbda64`) | `success` (pipeline `3215122818`) |
| WIF | `gcloud iam workload-identity-pools list` | Pool `gitlab-pool` presente |
| Red | `gcloud compute networks subnets list` | `subnet-workloads` en `us-central1` sobre `vpc-microservices-net` |
| VM de estado | `gcloud compute instances list` | `vm-stateful-es` en `us-central1-a`, estado `RUNNING` en el momento de la consulta (sigue sin ser 24×7) |
| SAs de plataforma | `gcloud iam service-accounts list` | `sa-gitlab-builder`, `sa-gitlab-deployer`, `sa-stateful`, entre otras |

## 3. Solicitud de onboarding

- MR !1 de `plataforma-cicd` (rama `feat/hotel-onboarding-v0`, cabecera `1cbda64`): **abierto,
  mergeable, pipeline en verde, 0 notas de revisión**. Incluye catálogo de los 4 servicios,
  política de SAs, borrador de `PlatformGrant` y la solicitud.
- No hay todavía respuesta de Plataforma a los bloqueos §7.1 (modelo de staging), §7.2 (correo,
  ya resuelto por `EMAIL_ENABLED=false`), §7.3 (mecanismo de despliegue de contratos) ni a las
  aprobaciones de §9.

## 4. Conclusión

El bootstrap del pipeline central y del ledger, que la documentación daba por no evidenciado,
**está operativo**. Lo que falta para V0 es la actuación de Plataforma sobre la solicitud:
merge del MR !1, creación de las 4 SAs de runtime, secretos `hotel-*`, bucket `hotel-media`,
`PlatformGrant`/red/DB/Redis y confirmación del modelo de staging y del mecanismo de contratos.
El proyecto no debe sustituir esas piezas por un despliegue manual (D-03 y política central).

Comandos principales ejecutados (solo lectura):

```bash
gcloud run services list --project=plataforma-anlu-es --region=us-central1
gcloud iam service-accounts list --project=plataforma-anlu-es
gcloud secrets list --project=plataforma-anlu-es
gcloud artifacts docker images list us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo --include-tags
gcloud storage buckets list --project=plataforma-anlu-es
gcloud compute instances list --project=plataforma-anlu-es
gcloud compute networks subnets list --project=plataforma-anlu-es
gcloud iam workload-identity-pools list --location=global --project=plataforma-anlu-es
bq --project_id=plataforma-anlu-es query --use_legacy_sql=false \
  'SELECT COUNT(*) AS n, MAX(started_at) AS last_start FROM `plataforma-anlu-es.anlu_platform.deployments`'
```
