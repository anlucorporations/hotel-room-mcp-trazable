# Plan de adaptación a la plataforma Anlu ES

## Hotel Marina del Sol (`hotel-room-mcp-trazable`) — despliegue "como primer despliegue"

| | |
|---|---|
| **Documento** | Plan de adaptación v1.0 |
| **Fecha** | 2026-12-16 |
| **Proyecto** | `hotel-room-mcp-trazable` · commit base `01ff7b9` |
| **Destino** | GCP `plataforma-anlu-es` · `us-central1` · catálogo `plataforma-cicd` |
| **Referencias** | `Requisitos_para_Desplegar_Proyectos_v1.0.md`, `Informe_Cumplimiento_Requisitos_AnluES_v1.0.md`, `Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md` |
| **Objetivo** | Dejar el repositorio, la aplicación, el pipeline y la operación **100 % alineados** con el mecanismo global, eliminando todo rastro de despliegues anteriores |
| **Estado** | Plan propuesto — pendiente de aprobación y ejecución |
| **Clasificación** | Interna. No contiene secretos. |

---

## 1. Objetivo y criterio de éxito

Al terminar este plan:

1. El proyecto es **indistinguible de un proyecto nuevo** en la plataforma Anlu ES: no queda código,
   script, documento, URL, credencial, imagen, evidencia ni referencia operativa de la
   infraestructura anterior (`plataforma-txbarlovento`, Besu `81234`, Polygon, Anvil global
   `vm-blockchain`, tags `v4-txblv`/`v4-global`, `infra/gcp`, etc.).
2. Los **94 requisitos** de `Requisitos_para_Desplegar_Proyectos_v1.0.md` se cierran con evidencia:
   los 78 bloqueantes en estado CUMPLE y los 16 recomendados cumplidos o con justificación
   aprobada. No debe quedar ningún `NO CUMPLE` ni `PENDIENTE / NO VERIFICABLE`.
3. **Ninguna prohibición (§9)** se incumple.
4. El **primer despliegue** se ejecuta por el pipeline central de `plataforma-cicd`, desde
   `main`/tag protegido, con imagen inmutable por digest, SA propia, secretos versionados,
   healthcheck verificado y fila en el Deployment Ledger.
5. Toda la documentación activa describe **solo** la plataforma Anlu ES y está libre de secretos.

**Definición operativa de "documento limpio":** no contiene credenciales ni valores sensibles;
no menciona endpoints, proyectos, cuentas, servicios, tags o procedimientos de la plataforma
anterior; no contiene instrucciones de despliegue manual; describe el estado y la operación
vigentes en Anlu ES (o está marcado inequívocamente como histórico y fuera de la documentación
activa).

---

## 2. Alcance

**Incluido**

- Repositorio GitLab: código, configuración, scripts, CI, tests, documentación, manuales,
  evidencias y referencias generadas.
- Aplicación: `apps/web`, `apps/worker`, `apps/mcp`, `apps/monitor` y `packages/shared`.
- Contratos y su proceso de despliegue/registro en la cadena de estado.
- Identidad/IAM, secretos, catálogo, `PlatformGrant`, pipeline central y Ledger.
- Entorno de staging y producción, y desmantelamiento de la infraestructura anterior.

**Excluido (fuera de este plan)**

- Evolución funcional del producto (nuevas features).
- Sustitución de Anvil por una red blockchain de producción (Polygon/Besu u otra): se registra
  como limitación/deuda y no forma parte del onboarding.
- Cambios en el código de `plataforma-cicd` o de la infraestructura gestionada por la
  plataforma, más allá de las solicitudes/aprobaciones y del adaptador acordado.

---

## 3. Decisiones previas (bloqueantes de arranque)

Antes de tocar código o infraestructura, el responsable y la plataforma deben aprobar estas
decisiones (se documentan en `ANLUesGCP/Decisiones_Plataforma_AnluES.md`):

| ID | Decisión | Recomendación | Impacto si no se decide |
|---|---|---|---|
| D-01 | Disponibilidad del nodo de estado | `vm-stateful-es` 24×7 (sin nodo adicional) | El hotel no opera de noche/fines de semana |
| D-02 | Región y datos personales | Aceptar `us-central1` con base legal/DPIA, o pedir excepción UE para datos | Bloqueo legal |
| D-03 | Ruta de despliegue | Híbrida: Cloud Run + `PlatformGrant` vm-compose | Sin ruta definida no hay catálogo |
| D-04 | Anvil a usar | **Anvil global de la plataforma** (`evm-anvil`, chainId 31337, en `vm-stateful-es`, acceso por `rpc-gateway`/VPC); no se crea instancia nueva | Sin acceso a la cadena no hay contratos ni eventos |
| D-05 | Redis | Contenedor `hotel-redis` en la VM de estado | El worker no puede encolar |
| D-06 | Medios subidos por admin | Bucket GCS `hotel-media` (o servicio aprobado) + IAM | Escritura local prohibida |
| D-07 | Exposición pública | HTTPS LB + Cloud Armor + certificado gestionado; ingress `internal-and-cloud-load-balancing` | La tienda no puede ser pública |
| D-08 | Backups/RPO | WAL-G/pgBackRest si se aprueba; mínimo dumps + snapshots verificados | Pérdida de reservas/check-ins |
| D-09 | LLM del asistente | Vertex AI con ADC y `sa-hotel-web` | Asistente no funcional o con clave expuesta |
| D-10 | SMTP | Proveedor aprobado con credenciales en Secret Manager | Emails no salen |
| D-11 | Dominio y staging | Dominio definitivo + subdominio de staging con IAP | Sin URLs estables para build/validación |
| D-12 | Administración de contratos | Multisig (Safe) o, justificado, EOA en Secret Manager | Riesgo de rol único |
| D-13 | Versionado | Semver + tags `vX.Y.Z`; `version_source: git_tag` | Sin versión trazable en ledger |
| D-14 | Limpieza total | Eliminar del árbol activo toda la documentación/código de despliegues anteriores y purgar el archivo sensible del historial | Incumplimiento 5.8/9.3 y auditoría fallida |

---

## 4. Inventario de saneamiento (qué se elimina, reescribe o conserva)

La limpieza se ejecuta en la fase F1. El criterio de aceptación es un `git grep` sobre el árbol
versionado que no devuelva referencias operativas a la plataforma anterior ni secretos.

### 4.1 Credenciales y secretos

| Elemento | Acción |
|---|---|
| `Viejo/RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md` (trackeado y en `origin/main`) | **P0**: retirar del índice, purgar de todo el historial (incluidas ramas y tags), rotar todas las credenciales, verificar con `gitleaks` histórico |
| `.env.example` con claves privadas de cuentas de desarrollo | Reescribir: solo nombres y placeholders; ninguna clave con formato de clave privada |
| `.gitlab-ci.yml` con claves privadas de Anvil en comentarios/variables | Reescribir: cuentas efímeras de test o fixtures generados en el job |
| Documentos con credenciales/URLs de acceso antiguas | Buscar y sanear/eliminar; la copia de Google Drive y cualquier respaldo externo también se revoca |
| `RepoTecnico/BaseOperaciones/cuentas-anvil*`, `cuentas-y-credenciales.md` | Eliminar los registros operativos del entorno anterior; las cuentas nuevas se documentan solo por dirección y rol (nunca clave) |
| Tokens/secretos de la plataforma antigua | Revocar en GCP/GitLab; no reutilizar ninguno en Anlu ES |

### 4.2 Código y scripts de despliegue anteriores

| Elemento | Acción |
|---|---|
| `infra/gcp/*` (16 scripts de bootstrap, IAM, Cloud SQL, secretos, Cloud Run, builds, cortes F8, monitor, preflight) | **Eliminar**. Sustituir por `infra/anlu/` con manifiestos de catálogo/PlatformGrant y documentación de preflight; **ningún script que despliegue recursos** |
| `infra/docker/anvil-node/`, `infra/docker/anvil-proxy/` | **Eliminar** (la cadena pasa a ser gestionada en `vm-stateful-es` por la plataforma) |
| `infra/docker/cloudbuild.yaml` | Reescribir como build de imágenes **sin despliegue**, asociado a CI y al registry destino; o mover a `ci/cloudbuild.yaml` |
| `scripts/dev/deploy-local.ps1`, `scripts/dev/f8-*` | Eliminar las partes del corte F8 y el despliegue manual; conservar solo utilidades locales necesarias y sanitizarlas |
| `scripts/e2e/amoy-lifecycle.ts` | Eliminar (Polygon Amoy) |
| `scripts/planta.ts`, `scripts/backup/*`, `scripts/dev/*` | Revisar y adaptar a la plataforma Anlu ES; quitar referencias a proyecto/BD/red antigua |
| `.github/workflows/ci.yml` | **Eliminar** el workflow de despliegue/CI paralelo para que GitLab sea fuente única (si se conserva GitHub como espejo, que sea solo de lectura y sin despliegue) |
| `.gitlab-ci.yml` | Reescribir por completo (fase F4): sin `gcloud run deploy`/`docker push` manuales, sin claves literales, chainId 31337, build/push con WIF, trigger del pipeline central |
| `infra/gcp/deploy-monitor.sh`, `infra/gcp/f8-cut.sh` | Eliminar |
| `packages/contracts/scripts` y `scripts` con direcciones/red antigua | Revisar; conservar los que sigan siendo tools locales y actualizar parámetros a 31337 |

### 4.3 Documentación y evidencias

| Elemento | Acción |
|---|---|
| `README.md` | Reescribir: arquitectura, requisitos, puesta en marcha local, despliegue **por la plataforma**, documentación y enlaces |
| `Viejo/RepoTecnico/DESPLIEGUE_INICIAL.md`, `despliegue_gcp.md`, `infraestructura_gcp.md`, `entornos_globales.md` | **Reemplazar** por documentación canónica de Anlu ES (`docs/ENTORNOS-ANLUES.md`, `docs/DESPLIEGUE-ANLUES.md`, `docs/INFRAESTRUCTURA-ANLUES.md`) o eliminar |
| `Viejo/RepoTecnico/F8-preflight.md`, `F8-runbook.md`, `F8-ventana-acunado.md`, `F9-*`, `ci-post-entrega-*` | Eliminar (procedimientos de la plataforma anterior) |
| `Viejo/RepoTecnico/estado_proyecto.md` | Retirar del árbol activo; sustituir por un estado limpio del proyecto en Anlu ES (el histórico queda en Git si se decide no purgarlo) |
| `Viejo/RepoTecnico/ENTREGA.md` | Eliminar/rehacer tras el primer despliegue con URLs, revisiones y ledger reales |
| `RepoTecnico/BaseOperaciones/*` (estado de inyección, redeploy/reset, cuentas, verificaciones) | Eliminar los registros del entorno anterior; mantener solo `estructura_datos*.md` y regenerar lo aplicable |
| `RepoTecnico/evidencias/**` y capturas/resultados de pruebas antiguos | **Eliminar** del árbol activo; la evidencia nueva se guarda en `ANLUesGCP/evidencias/` |
| `docs/RUNBOOK.md` | Reescribir para Anlu ES (arranque, despliegue, rollback, restauración, incidentes, rotación, contactos) |
| `docs/Manuales/**` y `docs/Manuales` generados | Regenerar desde las fuentes corregidas; sin direcciones/red antigua |
| `apps/web/src/lib/help/manuals.generated.ts`, `apps/web/src/app/ayuda/**` | Regenerar y verificar que no citen contratos/red anteriores |
| `RepoTecnico/Manuales/**` | Revisar y regenerar los manuales técnicos; retirar los de la infraestructura anterior |
| ADRs con red/despliegue antiguo (p. ej. ADR de red, espejo Besu, faucet, despliegue) | Actualizar a Anlu ES o marcarlos como sustituidos; no dejar instrucciones aplicables de la red anterior |
| `RepoPrueba/**` (resultados/capturas/runner) | Eliminar resultados y capturas del entorno anterior; adaptar features/runner a 31337 y a la nueva infraestructura |
| `Viejo/RepoComplemento/**` | Sanear o regenerar las presentaciones/informes que citen la infraestructura anterior; no mezclar con documentación activa |
| Informes históricos de auditoría/optimización | Decidir: sanear referencias operativas y mover a `docs/historial/` con la marca **NO OPERATIVO**, o eliminar si la decisión D-14 es limpieza total |
| `ANLUesGCP/**` | Se conserva como **paquete de cumplimiento de onboarding** (requisitos, informe, plan, evidencias); queda excluido del grep de referencias históricas y no se publica en la app |

### 4.4 Infraestructura GCP anterior (fuera del repositorio)

Se desmantela en F8, después del hypercare de producción:

- Cloud Run `hotel-mcp-web`, `hotel-mcp-worker`, `hotel-mcp-mcp`, `hotel-mcp-monitor` y
  `hotel-mcp-health`;
- Cloud SQL `hotel-mcp-pg`; VM `hotel-mcp-redis`; Artifact Registry `hotel-mcp`;
- secretos `hotel-*` del proyecto antiguo y SAs `hotel-mcp-run`/`ci-deployer`;
- buckets/backups cuando la retención acordada lo permita;
- servicios de red y WIF del proyecto antiguo;
- el nodo Anvil antiguo (`vm-blockchain`), si pertenece al proyecto `txbarlovento`; coordinar
  con la plataforma si es compartido y no confundirlo con el **Anvil global de Anlu ES**
  (`evm-anvil`), que no se elimina.

Antes de borrar: exportar la evidencia mínima exigida, verificar que no hay tráfico ni DNS, y
revocar credenciales. El proyecto GCP antiguo no se elimina hasta completar la retención
acordada.

---

## 5. Plan por fases

Cada fase se entrega en un MR independiente (o varios con un MR de fase) sobre rama protegida,
con su checklist de requisitos y su evidencia. La matriz completa requisito → fase está en el
**Anexo A**.

### F0 · Preparación, acuerdos y línea base

**Objetivo:** eliminar bloqueos de decisión y tener trazabilidad de partida.

| Tarea | Descripción | Entregable |
|---|---|---|
| F0-T1 | Aprobar D-01 a D-14 y el alcance; nombrar responsables RACI | `Decisiones_Plataforma_AnluES.md` aprobado |
| F0-T2 | Abrir ticket/MR con la plataforma para catálogo, `PlatformGrant`, excepciones de exposición, VPC egress, 24×7, bucket de medios y escaneo | Ticket + enlaces a MR |
| F0-T3 | Revisión legal/DPIA de la región `us-central1` y de los datos de huéspedes | Visto bueno legal o excepción UE |
| F0-T4 | Congelar features; etiquetar el estado actual (verificación) y crear rama de trabajo/plan de commits | Plan de ramas y respaldo |
| F0-T5 | Cargar los 94 requisitos en el tablero de trabajo con fase y responsable | Tablero de seguimiento |

**Salida (G0):** decisiones firmadas, responsables asignados y autorización para iniciar F1.

**Requisitos que apoya:** 2.2, 2.5, 2.10, 2.12, 6.7, 7.10.

### F1 · Saneamiento del repositorio y seguridad

**Objetivo:** dejar el repositorio y el historial libres de secretos, código de despliegue
anterior y documentación obsoleta.

| Tarea | Descripción | Entregable |
|---|---|---|
| F1-T1 | **Incidente de credenciales (P0)**: rotar todas las credenciales expuestas; revocar tokens/claves; retirar el archivo del índice; purgar el historial en todos los remotos; forzar actualización coordinada; verificar con escáner histórico | Informe de incidente, `gitleaks` sin hallazgos, remotos reescritos |
| F1-T2 | Aplicar el inventario de §4.2: borrar `infra/gcp`, scripts/CI de despliegue anterior, Anvil node/proxy, workflows GitHub, scripts obsoletos; crear `infra/anlu/` solo con manifiestos/preflight | MR de limpieza |
| F1-T3 | Aplicar el inventario de §4.3: reescribir README/RUNBOOK/entornos; eliminar/reescribir docs de despliegue, estado y evidencias antiguas; regenerar manuales y ayuda; sanear ADRs, `RepoPrueba` y `Viejo/RepoComplemento` | Documentación limpia + guardianes en verde |
| F1-T4 | Limpiar `.env.example`, claves literales de CI y fixtures; sustituir por placeholders o generación efímera; actualizar a chainId 31337 y Anlu ES | `.env.example` limpio + CI sin claves |
| F1-T5 | Añadir guardianes automatizados: escáner de secretos (histórico y working tree), test que falle ante identificadores/URLs antiguas, test que prohíba `gcloud run deploy`/`docker push` en el árbol, test de documentación sincronizada | Jobs/tests nuevos en verde |
| F1-T6 | Revisar `git grep` de cierre: sin `txbarlovento`, `tailb951ba`, `vm-blockchain`, `hotel-mcp-pg`, `hotel-mcp-run`, `PlataformaGlobal`, `v4-txblv`, `v4-global`, `f8-build-images`, `70-deploy-apps`, `81234`, `besu`, `polygon`, `europe-west1` fuera de `ANLUesGCP/` y de la zona histórica aprobada | Evidencia del grep |

**Salida (G1):** repositorio limpio y seguro; CI de guards en verde; rama base para las
adaptaciones.

**Requisitos que cierra/apoya:** 2.11, 3.8, 4.13, 5.8, 5.11, 5.12, 7.2, 7.5, 8.11, 9.3, 9.6, 9.14.

### F2 · Plataforma base: identidades, catálogo, secretos y concesiones

**Objetivo:** provisionar en `plataforma-anlu-es` todo lo que el proyecto necesita para
desplegarse por la vía oficial.

| Tarea | Descripción | Entregable |
|---|---|---|
| F2-T1 | Catálogo central: entradas de `hotel-web`, `hotel-worker`, `hotel-mcp`, `hotel-monitor` para staging y producción (SA, ingress, allow_unauth, puerto 8080, límites, health, secretos versionados, labels, `version_source: git_tag`) | MR aprobado al catálogo |
| F2-T2 | SAs de runtime por servicio (`sa-hotel-web`, `sa-hotel-worker`, `sa-hotel-mcp`, `sa-hotel-monitor`), SA de build (`sa-hotel-build` solo `artifactregistry.writer` en `microservices-repo`), SA opcional `sa-hotel-stateful-deploy`; WIF restringido al repo y refs protegidas. Retirar/eliminar la SA de CI con permisos de despliegue | IAM aplicado y auditado |
| F2-T3 | Secretos nuevos en Secret Manager (`hotel-*`, versión 1) con `secretAccessor` por secreto y SA; sin reutilizar valores del proyecto antiguo; política de rotación y custodio | Secretos creados + catálogo con versiones fijadas |
| F2-T4 | `PlatformGrant` `hotel-stateful-vm-compose`: DB/rol `hotel_nft`/`hotel_app`, `hotel-redis`, firewall/UFW desde `10.20.0.0/24`, backups/snapshots; acceso al **Anvil global existente** (`evm-anvil` 10.20.0.11:8545 / `rpc-gateway` 10.20.0.5:8443) sin provisionar ningún nodo nuevo | Grant aprobado + recursos provisionados |
| F2-T5 | 24×7 de `vm-stateful-es`, Direct VPC Egress en el catálogo, excepción de exposición pública de `hotel-web` con LB+Cloud Armor+cert, DNS staging/producción, bucket de medios con IAM, APIs (Vertex AI, escaneo de imágenes) | Recursos y aprobaciones existentes |
| F2-T6 | Pipeline central listo para recibir los 4 servicios, validar catálogo y escribir el Deployment Ledger (incluido el adaptador stateful) | Prueba de despliegue de humo en staging + filas del ledger |

**Salida (G2):** catálogo/IAM/secretos/red listos y pipeline central probado.

**Requisitos que cierra/apoya:** 2.3–2.8, 2.10, 3.12, 4.1, 4.4–4.12, 5.1–5.7, 5.10, 5.13,
6.1, 6.2, 6.4, 6.6, 6.7, 6.12, 6.13, 7.6, 7.9–7.11, 8.1–8.10, 9.4, 9.11–9.13.

### F3 · Adaptación de la aplicación

**Objetivo:** que el código cumpla los requisitos de runtime del destino sin romper la
funcionalidad.

| Tarea | Descripción | Entregable |
|---|---|---|
| F3-T1 | Añadir `GET /health` en la web (reutilizar `checkLiveness`); verificar los `/health` de worker/mcp/monitor; todas las respuestas 2xx sin auth y sin datos sensibles | Rutas + tests |
| F3-T2 | Puerto: leer `PORT` en los cuatro procesos, con default coherente; fijar 8080 en Dockerfile/Cloud Run; actualizar tests de arranque | Config + prueba de arranque en 8080 |
| F3-T3 | Proxy RPC same-origin `/api/rpc` en la web: lista blanca de métodos, límite de cuerpo/lote, rate limit, timeout, `X-API-Key` desde secreto, sin filtrar internals; `NEXT_PUBLIC_RPC_URL` apunta al proxy | Ruta + tests + E2E de wallet |
| F3-T4 | Medios: mover la subida de `docs/imagenes` a GCS (`hotel-media`) con nombres canónicos, IAM mínimo y servicio por URL/route; eliminar `writeFile` local; adaptar visor y seeds | Código + bucket + tests de integración |
| F3-T5 | Logs JSON en la web usando el logger compartido; propagar `requestId`/correlación desde middleware; revisar redacción de secretos y PII | Código + muestra de logs |
| F3-T6 | Cierre ordenado: manejar `SIGTERM`/`SIGINT` en MCP y web (además de worker/monitor); cerrar servidor/cola; prueba de terminación | Código + test |
| F3-T7 | Endurecer imagen: usuario no root, base fijada por digest (previa aprobación), build multietapa si aplica, tamaño razonable, sin secretos en capas/ARG/ENV; healthcheck local | `Dockerfile` + medición |
| F3-T8 | Configuración fail-closed: eliminar defaults inseguros de secretos (p. ej. JWT/session por defecto), validar variables obligatorias al arranque; eliminar código/dead branches de Besu/Polygon/faucet de producción y fijar chainId 31337 | Cambios + tests |
| F3-T9 | Versionado: declarar `version_source`; preparar `CHANGELOG.md`/notas de release; versionar `package.json` o derivar de tag semver | `CHANGELOG` + tag inicial `v1.0.0` |
| F3-T10 | Tests: actualizar unitarios/E2E/contracts a la nueva red y configuración; añadir tests de `/health`, proxy RPC, GCS, logging y señales; verificar todos los guardianes | Suite verde |

**Salida (G3):** builds locales reproducibles, contenedor no root escuchando en 8080,
`/health` OK, tests verdes y sin escrituras locales de estado.

**Requisitos que cierra/apoya:** 3.1–3.6, 3.8–3.11, 3.15–3.17, 6.3, 6.8–6.11, 7.2–7.4, 7.8,
7.12, 8.11, 9.8, 9.9.

### F4 · Pipeline CI/CD y artefactos

**Objetivo:** sustituir el despliegue manual por el flujo oficial build → registry → pipeline
central → ledger.

| Tarea | Descripción | Entregable |
|---|---|---|
| F4-T1 | Reescribir `.gitlab-ci.yml`: etapas de validación (lint/typecheck/tests/coverage/forja/E2E/Slither), seguridad (secretos, dependencias, imagen), build y trigger. Eliminar cualquier `gcloud run deploy`/cambio directo | Pipeline nuevo en verde |
| F4-T2 | Build de las 4 imágenes `linux/amd64` en Cloud Build con `sa-hotel-build` vía WIF, `--build-arg APP=...`; push a `us-central1-docker.pkg.dev/plataforma-anlu-es/microservices-repo` con `git-<sha>` y digest; prohibido `latest` | 4 imágenes publicadas + digests |
| F4-T3 | Trigger del pipeline central con servicio, imagen/digest, commit, rama y variables; entornos staging/producción protegidos con aprobación humana; ramas/tags protegidos | Jobs de trigger + protección GitLab |
| F4-T4 | Evidencia y ledger: publicar artefactos con URL, digest, revisión, `health_result`, `previous_revision`; verificar filas en el Deployment Ledger (incluidos fallos) | Artefactos + consulta al ledger |
| F4-T5 | Contratos/registro: flujo de despliegue de contratos fuera del pipeline de aplicación (PlatformGrant/break-glass), publicación de direcciones/bloques como artefacto de release o secreto de configuración, sin commitear direcciones de la cadena; build args de la web desde ese artefacto | Registro de release + variables en catálogo |
| F4-T6 | Retirar scripts/docs de despliegue manual; actualizar RUNBOOK con el procedimiento oficial y el rollback por revisión | MR + runbook |

**Salida (G4):** un push a `main` en staging despliega los 4 servicios por el pipeline central,
con imagen por digest, healthcheck y ledger; producción queda a la espera de aprobación.

**Requisitos que cierra/apoya:** 3.7, 3.12–3.14, 4.1–4.15, 5.14, 6.5, 7.1, 7.7, 8.1–8.10,
9.1, 9.2, 9.5, 9.6, 9.10, 9.14.

### F5 · Estado, contratos y entorno de staging

**Objetivo:** tener datos, cadena y configuración reales en staging.

| Tarea | Descripción | Entregable |
|---|---|---|
| F5-T1 | Base `hotel_nft` + rol `hotel_app`; migraciones automáticas verificadas; Redis con contraseña/AOF; conexión verificada al **Anvil global** (`evm-anvil`, chainId 31337), sin contenedor propio | Servicios operativos |
| F5-T2 | Desplegar `HotelNights`, `HotelOperations`, `NightAuction` en la **cadena global** (Anvil de la plataforma, chainId 31337); bootstrap de roles (ADR-06) y administración (multisig si se aprueba); publicar direcciones/bloques al registro de release | Contratos + registro |
| F5-T3 | Cuentas de back-office nuevas (contraseñas, TOTP, códigos de rescate), sin reutilizar nada del entorno anterior; siembra solo en staging | Operadores creados |
| F5-T4 | Configurar SMTP, Vertex AI (ADC/SA), VAPID, relayers; faucet deshabilitado en producción y, si se usa, solo `faucet-mvp` en staging | Secretos/roles configurados |
| F5-T5 | Backups y DR: incluir `hotel_nft` y Redis; confirmar con la plataforma que el estado del **Anvil global** está cubierto por sus backups/snapshots; ejecutar un simulacro de restauración en entorno aislado; documentar RPO/RTO y el procedimiento de re-despliegue de contratos si la cadena se restaurara | Evidencia de backup/restore |
| F5-T6 | Smoke funcional en staging: catálogo, compra, reventa, subasta, check-in/QR, Mis noches, back-office, worker (eventos/email/anclaje), asistente/MCP, monitor | Informe de staging |

**Salida (G5):** staging funcional extremo a extremo con contratos y datos; restauración
probada.

**Requisitos que cierra/apoya:** 2.12, 3.6, 6.7, 6.9–6.11, 7.1, 7.7–7.11, 9.10, 9.12, 9.13.

### F6 · Verificación y certificación

**Objetivo:** demostrar el cumplimiento de los 94 requisitos con evidencia antes de producción.

| Tarea | Descripción | Entregable |
|---|---|---|
| F6-T1 | Ejecutar toda la suite (unit/integración/contracts), E2E escritorio/móvil, accesibilidad, carga, wallet, MCP/asistente | Informes |
| F6-T2 | Seguridad: gitleaks histórico, análisis de dependencias, Slither, escaneo de imagen (sin críticos), revisión de IAM/secretos, prueba de que la API key no está en el bundle | Informe de seguridad |
| F6-T3 | Pruebas de resiliencia: reinicio/scale, caída de dependencias, rollback de revisión, restauración de BD/cadena, verificación de healthchecks y timeouts de arranque | Evidencias |
| F6-T4 | Auditoría final requisito por requisito contra el documento normativo; actualizar el informe de cumplimiento a verde; cerrar P0/P1 | `ANLUesGCP/evidencias/` + matriz firmada |
| F6-T5 | Ensayo de producción: pipeline con aprobación, verificación de ledger/evidencia y rollback | Runbook firmado |

**Salida (G6):** 94/94 requisitos con evidencia; prohibiciones sin incumplimientos; aprobación de
plataforma y seguridad.

**Requisitos que cierra/apoya:** todos (validación final); en especial 3.14, 6.11, 7.1, 7.9,
7.10, 7.11, 8.9, 8.10, 9.3, 9.7.

### F7 · Producción y hypercare

**Objetivo:** primer despliegue productivo oficial y estabilidad inicial.

| Tarea | Descripción | Entregable |
|---|---|---|
| F7-T1 | Desplegar en producción por el pipeline central con aprobación; verificar 4 servicios, health, ledger, labels y digest | Fila del ledger + URL |
| F7-T2 | DNS/dominio, TLS, Cloud Armor, alertas y paneles; verificar entrega de alertas | Configuración + prueba de alerta |
| F7-T3 | Verificar backups automáticos y retención; rotación de secretos probada; runbook de guardia | Evidencia |
| F7-T4 | Etiqueta de release `v1.0.0`, changelog y `Despliegue_Inicial_AnluES.md` limpio (sin credenciales) | Release + doc |
| F7-T5 | Hypercare 2 semanas: incidencias, métricas, ajuste de escalado/costes; sin cambios fuera del pipeline | Informe de hypercare |

**Salida (G7):** producción estable, observable y documentada.

**Requisitos que cierra/apoya:** 2.9, 4.7, 5.9, 6.12, 7.1, 7.6, 7.9, 8.1, 8.11, 9.7.

### F8 · Desmantelamiento de la plataforma anterior y cierre

**Objetivo:** eliminar el legado operativo y cerrar la adaptación.

| Tarea | Descripción | Entregable |
|---|---|---|
| F8-T1 | Exportar evidencia mínima y verificar ausencia de tráfico/DNS en el proyecto antiguo | Checklist de desmantelamiento |
| F8-T2 | Eliminar recursos del proyecto `plataforma-txbarlovento` según §4.4 (Cloud Run, Cloud SQL, VM Redis, registry, secretos, SAs, WIF, buckets tras retención) | Recursos eliminados |
| F8-T3 | Revocar credenciales antiguas y confirmar que no quedan referencias en CI, Drive ni estaciones | Confirmación |
| F8-T4 | Última pasada de limpieza del repositorio (grep, escáner, docs, evidencias); retirar `docs/historial` si D-14 lo exige | Auditoría final |
| F8-T5 | Cerrar el paquete de onboarding con la matriz 94/94 y archivar el informe final | `ANLUesGCP/` completo |

**Salida (G8):** proyecto desplegado exclusivamente en Anlu ES, legado eliminado y cumplimiento
demostrado.

**Requisitos que cierra/apoya:** 5.8, 5.11, 7.5, 9.3, 9.14 y limpieza final.

---

## 6. Cambios concretos por componente

| Componente | Cambio | Fase |
|---|---|---|
| `Dockerfile` | Multi-stage, `USER` no root, `PORT=8080`, base por digest aprobada, sin secretos, tamaño optimizado | F3 |
| `apps/web/src/app/health/route.ts` | Nuevo `/health` (y conservar `/health/live`, `/health/ready`, `/api/health`) | F3 |
| `apps/web/src/app/api/rpc/route.ts` | Proxy JSON-RPC same-origin con allowlist/rate limit; `X-API-Key` solo en servidor | F3 |
| `apps/web/src/app/api/admin/**/images/route.ts` | Subida a GCS (`hotel-media`), no a disco; metadatos en BD | F3 |
| `apps/web/src/lib/room-images.ts` | Resolución desde GCS/URL en lugar de `docs/imagenes` local | F3 |
| `apps/web/src/lib/logger.ts` (o equivalente) | Logger JSON compartido + `requestId` en middleware | F3 |
| `apps/web/src/app/api/health/route.ts` | Mantener liveness sin datos sensibles; no exponer entorno | F3 |
| `apps/mcp/src/config.ts` | Leer `PORT` (fallback `MCP_PORT`) | F3 |
| `apps/mcp/src/main.ts` | Cierre ordenado en `SIGTERM`/`SIGINT` | F3 |
| `apps/worker/src/config.ts` | Confirmar `PORT`; SMTP/Vertex/relayers desde secretos | F3 |
| `apps/monitor/src/main.ts` | Confirmar `/health`, `PORT` y cierre ordenado | F3 |
| `packages/shared/src/constants.ts` / config de red | Chain ID 31337, sin Polygon/Besu/Amoy; config por entorno | F3 |
| `packages/shared/src/env*` / auth | Eliminar defaults inseguros; validación fail-closed de secretos | F3 |
| `package.json`/`CHANGELOG.md` | Versionado semver + notas; `version_source: git_tag` | F3/F4 |
| `.gitlab-ci.yml` | Pipeline nuevo con build/push/trigger/evidencias; sin claves ni deploy directo | F4 |
| `.env.example` | Solo placeholders; variables de Anlu ES; sin claves dev | F1 |
| `infra/anlu/**` | Manifiestos de preflight/catálogo, `PlatformGrant`, procedimientos; sin scripts de despliegue | F1/F2 |
| `docs/anluES/**` (nueva) | Documentación canónica: entornos, despliegue, operación, DR, seguridad, ledger | F1–F5 |
| Pruebas y guardianes | Nuevos tests de `/health`, PORT, GCS, logs, señales, config, ausencia de secretos y referencias antiguas | F3/F4 |

---

## 7. Flujo CI/CD objetivo

```text
MR a main (rama protegida)
  ├─ test / lint / typecheck / forge test / e2e / slither
  ├─ secret scan + dependency audit + documentación/guardianes
  └─ validación de manifiesto/preflight contra catálogo
        │
main / tag vX.Y.Z (protegido)
  ├─ Cloud Build (sa-hotel-build vía WIF) → 4 imágenes linux/amd64
  ├─ push a microservices-repo con tag git-<sha> + digest (sin latest)
  ├─ escaneo de imagen/SBOM (sin críticos)
  └─ trigger del pipeline central de plataforma-cicd
        ├─ valida catálogo, política, imagen/digest, commit, SA y secretos
        ├─ asume sa-gitlab-deployer (WIF)
        ├─ despliega worker/mcp/monitor → web en staging
        ├─ healthcheck + evidencia + fila en Deployment Ledger
        └─ producción: entorno protegido + aprobación humana
```

- El pipeline de la aplicación **no** tiene permisos de despliegue sobre Cloud Run ni sobre la
  VM de estado; solo construye, publica y dispara.
- El estado (PostgreSQL, Redis) y los contratos se despliegan por el adaptador/break-glass
  autorizado con `PlatformGrant`; nunca desde el pipeline de aplicación. La cadena es el **Anvil
  global de la plataforma** ya operativo: no se provisiona ni se reinicia desde el proyecto.
- Evidencia guardada como artefactos de CI y en `ANLUesGCP/evidencias/` (URL, digest, revisión,
  health, commit, pipeline/job, rollback target).

---

## 8. IAM y secretos objetivo (resumen operativo)

| Identidad | Permisos |
|---|---|
| `sa-hotel-web` | Secretos propios; `roles/aiplatform.user` si aplica; lectura/escritura del bucket de medios; sin permisos de despliegue |
| `sa-hotel-worker` | Secretos propios; sin permisos de despliegue |
| `sa-hotel-mcp` | Secretos propios; sin permisos de despliegue |
| `sa-hotel-monitor` | Secretos propios; sin permisos de despliegue |
| `sa-hotel-build` | `roles/artifactregistry.writer` limitado a `microservices-repo`; sin `run.*` ni `iam.serviceAccountUser` |
| `sa-gitlab-deployer` | Exclusivo del pipeline central; WIF restringido a proyecto GitLab y refs protegidas |
| `sa-hotel-stateful-deploy` | Solo si la plataforma lo exige para el adaptador stateful; permisos mínimos y sin claves JSON |

Secretos: `hotel-database-url`, `hotel-redis-url`, `hotel-session-secret`, `hotel-jwt-secret`,
`hotel-ticket-signing-secret`, `hotel-checkin-secret-key`, `hotel-aes-secret-key`,
`hotel-mcp-shared-secret`, `hotel-rpc-api-key`, SMTP, claves de relayer/despliegue, VAPID y
Vertex si aplica. **Ninguna versión `latest` en producción**; el catálogo fija la versión y cada
rotación es un MR.

---

## 9. Gates automatizados y evidencias

Antes de cada gate se ejecutan como mínimo:

```bash
# Secretos
gitleaks detect --source . --log-opts="--all" -v
git grep -nE 'BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|glpat-|ghp_|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}'

# Referencias a la plataforma anterior (fuera del paquete de onboarding y de la zona histórica aprobada)
git grep -niE 'txbarlovento|tailb951ba|vm-blockchain|hotel-mcp-pg|hotel-mcp-run|PlataformaGlobal|v4-txblv|v4-global|f8-build-images|70-deploy-apps|81234|besu|polygon|europe-west1' \
  -- . ':!ANLUesGCP' ':!docs/historial'

# Prohibiciones de despliegue manual
git grep -nE 'gcloud run deploy|gcloud builds submit|docker push' -- . ':!ANLUesGCP'

# Pipeline y pruebas
pnpm install --frozen-lockfile
pnpm typecheck && pnpm lint && pnpm test
pnpm --filter @hotel/contracts test

# Imagen y runtime (por cada APP)
docker build --build-arg APP=<app> -t test-<app> .
docker run --rm -p 8080:8080 test-<app> &  # y curl -fsS localhost:8080/health
docker inspect --format '{{.Config.User}}' test-<app>
```

**Evidencias obligatorias por release:** jobs verdes; 4 digests en el registry; filas del
Deployment Ledger; salida de `/health`; revisión de Cloud Run y `previous_revision`; escaneo de
imagen sin críticos; resultado de los guardianes; aprobación humana de producción.

---

## Anexo A · Matriz requisito → fase (94 requisitos)

> Abreviaturas de fase: F0…F8 según §5. La columna «Evidencia» indica qué debe existir al
> cerrar el requisito. Esta matriz se mantendrá actualizada en el tablero hasta 94/94.

| Req. | Requisito (resumen) | Fase | Evidencia de cierre |
|---|---|---|---|
| 2.1 | Repo GitLab `anlucorporations/<proyecto>` | F0 | URL del repo en el catálogo |
| 2.2 | Owner/contacto y `CODEOWNERS` | F2 | Campo `owner` + `CODEOWNERS` |
| 2.3 | Nombre de servicio válido | F2 | Entradas de catálogo `hotel-*` |
| 2.4 | Registro en catálogo central | F2 | MR aprobado |
| 2.5 | Tipo de carga declarado | F2 | `workload_type` en catálogo |
| 2.6 | Proyecto/región/registry declarados | F2 | Catálogo |
| 2.7 | Runtime SA definida y autorizada | F2 | SAs + catálogo |
| 2.8 | Secretos por nombre y versión | F2 | Sección `secrets` del catálogo |
| 2.9 | Fuente de versión declarada | F2/F7 | `version_source` + tag semver |
| 2.10 | Entorno y aprobadores | F2/F4 | Entorno protegido + MR |
| 2.11 | Dependencias externas documentadas | F1 | README/RUNBOOK Anlu ES |
| 2.12 | Datos personales identificados | F0/F1 | DPIA/legal actualizado |
| 3.1 | `Dockerfile` versionado | F3 | Archivo en repo |
| 3.2 | Build reproducible | F3/F4 | Lockfile + base por digest |
| 3.3 | Imagen `linux/amd64` | F4 | Log de build/inspección |
| 3.4 | Puerto por `PORT`, default 8080 | F3 | Código + arranque |
| 3.5 | `/health` o `/healthz` 2xx sin auth | F3 | `curl` y test |
| 3.6 | Sin estado local | F3 | Código GCS + test |
| 3.7 | Tests/lint/build en CI | F4 | Jobs verdes |
| 3.8 | Imagen sin secretos | F1/F4 | Escaneo de secreto/imagen |
| 3.9 | `SIGTERM` y cierre ordenado | F3 | Implementación + prueba |
| 3.10 | Contenedor no root | F3 | `USER` + `docker inspect` |
| 3.11 | Logs estructurados sin secretos | F3 | Muestra de logs JSON |
| 3.12 | Imagen en `microservices-repo` | F4 | Push + digest |
| 3.13 | Tag inmutable `git-<sha>`/digest | F4 | Tags/digests en registry |
| 3.14 | Escaneo de vulnerabilidades sin críticos | F4/F6 | Informe de escaneo |
| 3.15 | Sin privilegios ni Docker socket | F3 | Revisión Dockerfile |
| 3.16 | Imágenes base aprobadas | F3/F4 | Aprobación + digest |
| 3.17 | Tamaño/capas razonables | F3 | Medición de imagen |
| 4.1 | `.gitlab-ci.yml` integrado con plantilla | F4 | Pipeline |
| 4.2 | Tests/lint/build/validación de catálogo | F4 | Jobs verdes |
| 4.3 | `main` y tags protegidos | F4 | Configuración GitLab |
| 4.4 | App construye/publica sin desplegar compartidos | F4 | CI + IAM |
| 4.5 | Trigger del pipeline central | F4 | Job de trigger |
| 4.6 | WIF sin claves JSON | F2/F4 | Config WIF/CI |
| 4.7 | Aprobación humana/producción protegida | F4 | Entorno protegido |
| 4.8 | Pipeline central valida y despliega | F4 | Log del pipeline central |
| 4.9 | Registro en Deployment Ledger | F4 | Fila del ledger |
| 4.10 | Evidencia URL/imagen/revisión/health | F4 | Artefactos de CI |
| 4.11 | `PlatformGrant` + registro | F2 | Grant aprobado |
| 4.12 | App sin `run.admin`/`serviceAccountUser` | F2/F4 | IAM auditado |
| 4.13 | Sin deploys manuales en producción | F1/F4 | Scripts eliminados + CI |
| 4.14 | Artefactos de test/cobertura | F4 | Artifacts |
| 4.15 | Changelog/release notes | F3/F7 | `CHANGELOG.md` + release |
| 5.1 | SA de runtime por servicio | F2 | 4 SAs + catálogo |
| 5.2 | SA no default/platgcp/dsh/owner | F2 | IAM |
| 5.3 | Permisos mínimos de runtime | F2 | IAM por secreto |
| 5.4 | SA de build solo al registry | F2 | IAM `sa-hotel-build` |
| 5.5 | Identidad de despliegue solo central | F2/F4 | WIF + pipeline central |
| 5.6 | Sin claves JSON en CI | F2/F4 | Config CI/WIF |
| 5.7 | Secretos desde Secret Manager | F2 | Catálogo + SM |
| 5.8 | Cero secretos en repo/CI/imagen | F1 | `gitleaks` + rotación |
| 5.9 | Secretos no impresos en logs | F3/F6 | Revisión de logs |
| 5.10 | Nombres/versiones de secretos en catálogo | F2 | Catálogo con versiones |
| 5.11 | Rotación y custodio definidos | F1/F2 | Runbook + prueba |
| 5.12 | Sin secretos en disco/API | F3/F6 | Revisión estática |
| 5.13 | Permisos de SA acotados | F2 | IAM |
| 5.14 | Variables CI protegidas/masked | F4 | Config GitLab |
| 6.1 | Ingress internal/internal-LB | F2 | Config Cloud Run |
| 6.2 | `allow_unauthenticated: false` | F2 | Config Cloud Run (web con excepción aprobada) |
| 6.3 | Escucha en puerto declarado | F3 | Prueba de arranque |
| 6.4 | Límites de CPU/mem/mín/máx/timeout | F2 | Catálogo |
| 6.5 | Labels obligatorias | F4 | Cloud Run/catálogo |
| 6.6 | Sin IP pública/exposición directa | F2 | Ingress + LB |
| 6.7 | VPC justificada y aprobada | F2 | Direct VPC Egress + firewall |
| 6.8 | Sin privilegios/host/socket | F3 | Dockerfile |
| 6.9 | Tolera reinicios y escalado | F3/F6 | Prueba de reinicio/escala |
| 6.10 | Sin estado local/in-memory | F3 | GCS + revisión |
| 6.11 | Arranque dentro del timeout | F6 | Medición |
| 6.12 | Concurrencia/escalado justificados | F2 | Ficha de servicio/catálogo |
| 6.13 | Worker con health y `min=1` justificado | F2/F3 | Catálogo + health |
| 7.1 | Healthcheck verificado post-despliegue | F4/F6 | Evidencia del pipeline |
| 7.2 | Logs estructurados (nivel/timestamp/servicio) | F3 | Muestras |
| 7.3 | Correlación/request ID | F3 | Código + muestra |
| 7.4 | Métricas de tráfico/errores/latencia | F3 | Instrumentación/monitorización |
| 7.5 | Runbook de operación | F1/F7 | `docs/RUNBOOK.md` |
| 7.6 | Responsable/canal de incidentes | F2 | `CODEOWNERS`/catálogo |
| 7.7 | Rollback documentado y probado | F4/F6 | Runbook + prueba |
| 7.8 | Procedimiento ante caída de dependencias | F1 | Runbook |
| 7.9 | Alertas específicas | F3/F6 | Alertas configuradas y probadas |
| 7.10 | Sin SPOF no respaldado | F2/F6 | Backups/snapshots + restore |
| 7.11 | Backups/restauración acordados | F5/F6 | Plan + simulacro |
| 7.12 | Apagado ordenado sin pérdida | F3 | Prueba de `SIGTERM` |
| 8.1 | Versión identificable por despliegue | F2/F7 | Tag semver + ledger |
| 8.2 | SHA completo/corto en ledger | F4 | Fila del ledger |
| 8.3 | `commit_count` | F4 | Fila del ledger |
| 8.4 | Imagen/digest | F4 | Fila del ledger |
| 8.5 | Pipeline/job/rama/plataforma/fecha/estado | F4 | Fila del ledger |
| 8.6 | Health y revisión | F4 | Fila del ledger |
| 8.7 | Revisión anterior/rollback | F4 | Fila del ledger |
| 8.8 | `PlatformGrant` registrado | F2/F4 | Fila del ledger |
| 8.9 | Registro único por intento (incl. fallos) | F4 | Consulta al ledger |
| 8.10 | Registro sin secretos | F4 | Revisión de filas |
| 8.11 | Release notes/changelog | F3/F7 | `CHANGELOG.md` + tag |

---

## Anexo B · Cronograma, responsables y riesgos

### B.1 Cronograma orientativo

| Fase | Duración | Depende de | Responsable principal |
|---|---|---|---|
| F0 | 1–2 días | — | Proyecto + plataforma |
| F1 | 3–5 días | F0 | Proyecto + seguridad |
| F2 | 3–5 días | F0 (puede solaparse con F1) | Plataforma |
| F3 | 5–8 días | F1, F2 (secretos/catálogo parcial) | Proyecto |
| F4 | 3–4 días | F2, F3 | Proyecto + plataforma |
| F5 | 3–5 días | F2, F4 | Proyecto + plataforma |
| F6 | 5–7 días | F5 | Proyecto + seguridad |
| F7 | 2–3 días + hypercare | F6 | Proyecto + plataforma |
| F8 | 2–3 días | F7 + hypercare | Plataforma |

**Total estimado:** 4–6 semanas de calendario, con F2/F3/F4 parcialmente solapadas y sujeto a
las aprobaciones de la plataforma.

### B.2 Riesgos principales

| Riesgo | Mitigación |
|---|---|
| Reescritura del historial de Git y coordinación con remotos/ramas | Ejecutar en ventana coordinada, respaldar, avisar a colaboradores, verificar tags y CI; rotar credenciales antes |
| La plataforma no aprueba 24×7 o la región UE | Escalar decisión D-01/D-02 en F0; sin ellas no iniciar F3/F4 de producción |
| El pipeline central no soporta 4 servicios desde un monorepo | Prueba de humo en F2 y adaptador acordado; considerar nombres/entradas por imagen |
| GCS de medios no aprobado o IAM tardío | Alternativa aprobada de almacenamiento; bloquear 3.6 hasta resolución |
| Permisos o APIs de Vertex AI/escaneo no habilitados | Gestionar en F2; alternativa de proveedor con secreto si D-09 lo permite |
| Reinicio/reset del Anvil global por otro proyecto o mantenimiento | Coordinar con la plataforma la persistencia/backups del nodo; verificar el código de los contratos y mantener el registro de direcciones por release para poder re-desplegar; filtrar eventos por dirección de contrato |
| Pérdida de datos/configuración del entorno anterior | No borrar nada hasta G7 y exportar evidencia; backups retenidos |
| Deriva documental | Guardianes de documentación en CI y matriz 94/94 revisada en cada MR de fase |

---

## 10. Definición de terminado

1. `gitleaks` histórico y actual sin hallazgos; ninguna credencial del entorno antiguo activa.
2. El árbol activo no contiene referencias a la plataforma anterior ni instrucciones de
   despliegue manual; los manuales generados están regenerados y sincronizados.
3. Las 4 imágenes se construyen por CI, se publican por digest en `microservices-repo` y se
   despliegan por el pipeline central con ledger y evidencia.
4. Los 94 requisitos están en CUMPLE con evidencia enlazada; las 14 prohibiciones no se
   incumplen.
5. Staging y producción pasan healthchecks, E2E, seguridad, backup/restore y pruebas de
   reinicio; las alertas y el runbook están operativos.
6. La infraestructura anterior está desmantelada y el repositorio queda en estado "primer
   despliegue" con tag `v1.0.0`.

---

**Fin del plan.**
