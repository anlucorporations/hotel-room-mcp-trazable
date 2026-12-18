# Aprovisionamiento V0 en `plataforma-anlu-es` (2026-12-18)

| | |
|---|---|
| **Fecha** | 2026-12-18, ~16:00–16:15 UTC |
| **Autorización** | Responsable del proyecto: ejecutar todo el aprovisionamiento que se pueda con `gcloud` |
| **Cuenta** | `anlucorporationses@gmail.com` (`roles/owner` en `plataforma-anlu-es`) |
| **Alcance** | SAs de runtime, secretos generables, bucket `hotel-media`, IAM y variables GitLab; **sin** tocar DB/Redis/Anvil de la VM ni desplegar servicios |
| **Clasificación** | Interna. **No contiene secretos.** |

## 1. Service Accounts creadas

| SA | Uso |
|---|---|
| `sa-hotel-web@plataforma-anlu-es.iam.gserviceaccount.com` | Runtime `hotel-web` / `hotel-web-staging` |
| `sa-hotel-worker@plataforma-anlu-es.iam.gserviceaccount.com` | Runtime `hotel-worker` / `hotel-worker-staging` |
| `sa-hotel-mcp@plataforma-anlu-es.iam.gserviceaccount.com` | Runtime `hotel-mcp` / `hotel-mcp-staging` |
| `sa-hotel-monitor@plataforma-anlu-es.iam.gserviceaccount.com` | Runtime `hotel-monitor` / `hotel-monitor-staging` |

`sa-gitlab-deployer` recibió `roles/iam.serviceAccountUser` sobre las cuatro SAs.

## 2. Secretos creados (versión 1, valores nuevos y únicos para Anlu ES)

| Secreto | Consumidor | Estado |
|---|---|---|
| `hotel-session-secret` | web | Creado v1; `secretAccessor` para `sa-hotel-web` y deployer |
| `hotel-jwt-secret` | web | Creado v1; `sa-hotel-web` y deployer |
| `hotel-ticket-signing-secret` | web | Creado v1; `sa-hotel-web` y deployer |
| `hotel-checkin-secret-key` | web, worker | Creado v1; `sa-hotel-web`, `sa-hotel-worker` y deployer |
| `hotel-aes-secret-key` | web, worker | Creado v1; `sa-hotel-web`, `sa-hotel-worker` y deployer |
| `hotel-mcp-shared-secret` | web, mcp | Creado v1; `sa-hotel-web`, `sa-hotel-mcp` y deployer |
| `hotel-relayer-private-key` | web | Creado v1; `sa-hotel-web` y deployer |
| `hotel-reception-private-key` | web | Creado v1; `sa-hotel-web` y deployer |
| `hotel-burner-private-key` | worker | Creado v1; `sa-hotel-worker` y deployer |
| `hotel-anchor-relayer-private-key` | worker | Creado v1; `sa-hotel-worker` y deployer |
| `hotel-minter-relayer-private-key` | worker | Creado v1; `sa-hotel-worker` y deployer |

**Pendientes de valor** (no se crean con placeholders; requieren la provisión stateful o una
credencial de Plataforma):

| Secreto | Motivo |
|---|---|
| `hotel-database-url` | Requiere base `hotel_nft` y rol `hotel_app` en PostgreSQL de la VM de estado |
| `hotel-redis-url` | Requiere contenedor `hotel-redis` con contraseña |
| `hotel-rpc-api-key` | Requiere la clave real del gateway RPC de la plataforma |
| `hotel-llm-gateway-api-key` | Requiere la clave del gateway OpenCode (D-09/P-04) |

Las direcciones públicas de las wallets generadas (para asignar roles en el bootstrap de
contratos; las claves privadas solo están en Secret Manager):

| Wallet | Dirección |
|---|---|
| `relayer` | `0x059CC68D1eA74bD30b0e3565f0fa480bdC03d26B` |
| `reception` | `0x850Ba3d8e6562de8a123d783459be0535e310dEC` |
| `burner` | `0x78d4f0acd2bF323C3b519DF2055Be1c1E43b0AD5` |
| `anchor-relayer` | `0x9cAabd8e2a0c43FbA29005639DB0016c04FEfa4b` |
| `minter-relayer` | `0xeCd16D70D380445891fa217739B5987B539B9607` |

## 3. Almacenamiento

- Bucket `gs://hotel-media` (`us-central1`, acceso uniforme a nivel de bucket), creado.
- `sa-hotel-web` con `roles/storage.objectAdmin` sobre el bucket (lectura/escritura/borrado de
  `images/`); sin acceso para las demás SAs.

## 4. GitLab (proyecto de la aplicación)

Variables añadidas (sin valores sensibles): `ANLU_ARTIFACT_REGISTRY`, `ANLU_CENTRAL_REF`,
`ANLU_CENTRAL_PROJECT_PATH_ENCODED`, `ANLU_GCP_PROJECT_ID`, `ANLU_GCP_REGION`,
`ANLU_GCP_BUILDER_SERVICE_ACCOUNT`, `ANLU_GCP_WIF_PROVIDER_GITLAB_COM`,
`ANLU_GCP_WIF_PROVIDER_CODECRYPTO`, `ANLU_SERVICE_SUFFIX=-staging`. Ya existía
`CENTRAL_TRIGGER_TOKEN` (protegida y enmascarada).

`ANLU_DEPLOY_ENABLED` **no se activa** todavía: faltan el 4º grupo de secretos, DB/Redis/red,
contratos de staging y las variables `NEXT_PUBLIC_*` del build web.

## 5. Manifiestos y Plataforma

- Añadidos en `plataforma-cicd` (rama `feat/hotel-onboarding-v0`, MR !1) los manifiestos
  `catalog/hotel-web-staging.yaml`, `hotel-worker-staging.yaml`, `hotel-mcp-staging.yaml` y
  `hotel-monitor-staging.yaml` (modelo P-08 con sufijo), validados con
  `deploy_guard.py validate` y `python3 -m unittest discover -s tests` (11/11).
- Decisión P-08 registrada en la solicitud: nombres con sufijo `-staging`.
- El MR !1 debe fusionarse para que el catálogo/política entren en `main`; se hace tras el
  pipeline de la rama.

## 6. Pendiente para poder desplegar V0

1. Base `hotel_nft` y rol `hotel_app` en PostgreSQL (`vm-stateful-es`).
2. Contenedor `hotel-redis` con contraseña y persistencia.
3. Acceso al Anvil global `evm-anvil`, VPC egress/firewall/UFW.
4. Despliegue de `HotelNights`, `HotelOperations` y `NightAuction` en el Anvil global y
   actualización de las direcciones/bloques en los manifiestos `-staging`.
5. Crear los 4 secretos restantes y asignar `secretAccessor`.
6. Completar `NEXT_PUBLIC_*`, `MCP_BASE_URL`, `LLM_GATEWAY_URL` y `MONITOR_TARGETS`.
7. Activar `ANLU_DEPLOY_ENABLED=true` y disparar el primer despliegue por el pipeline central.

Nada de lo anterior se ha sustituido por un despliegue manual; el pipeline central sigue siendo
el único camino de despliegue (D-03).
