# Fase vertical — V0 · Fundación desplegable

| | |
|---|---|
| **ID** | V0 |
| **Nombre** | Fundación desplegable |
| **Estado** | **BORRADOR** — C0 no superada |
| **Responsable de fase** | Responsable del proyecto (P-02) |
| **Integrador técnico** | Plataforma / SRE (co-custodio del proceso, P-02) |
| **QA / Verificación** | Por designar antes de C0 |
| **Plataforma / SRE** | Plataforma / SRE |
| **Seguridad** | Por designar antes de C0 |
| **Producto / negocio** | Por designar antes de C0 |
| **DPO / Legal** | No aplica en V0 (staging con datos sintéticos) |
| **Release Manager** | Responsable del proyecto, provisional hasta designación |
| **Commit candidato** | Por definir después de la purga D-14 |
| **Rama / MR** | Por abrir |
| **Tag de release** | `v0.1.0` (candidato, semver D-13) |
| **Fecha de apertura** | 2026-12-17 |
| **Fecha de cierre** | Pendiente |

---

## 1. Brief de la fase

### 1.1 Objetivo y alcance

**Dentro:** demostrar la cadena completa de despliegue de la plataforma Anlu ES para los cuatro
servicios del hotel: catálogo, identidades, secretos, pipeline central, imágenes inmutables,
despliegue en staging, healthchecks, Deployment Ledger y rollback. Además, por P-10, incluye el
despliegue de los contratos de staging y su registro para que worker y mcp arranquen con
`CONTRACT_ADDRESS` válido. Es la única fase sin capacidad funcional de producto: su incremento
vertical es el propio mecanismo de despliegue y la base de contratos.

**Fuera:** catálogo público y lectura (V1), compra, reventa, subastas, recepción,
back-office, sustitución del correo o del dominio, producción y desmantelamiento del legado.

### 1.2 Servicios y activos afectados

| Servicio / activo | Cambio | Catálogo / SA / secretos afectados |
|---|---|---|
| `hotel-web` | Primera imagen y despliegue en staging; `/health`, puerto 8080, usuario no root | Entrada `hotel-web`; `sa-hotel-web`; secretos propios |
| `hotel-worker` | Primera imagen y despliegue en staging; `/health` | Entrada `hotel-worker`; `sa-hotel-worker` |
| `hotel-mcp` | Primera imagen y despliegue en staging; `/health` | Entrada `hotel-mcp`; `sa-hotel-mcp` |
| `hotel-monitor` | Primera imagen y despliegue en staging; `/health` | Entrada `hotel-monitor`; `sa-hotel-monitor` |
| Contratos / registro | Despliegue en Anvil global de staging de `HotelNights`, `HotelOperations` y `NightAuction`; registro de direcciones y bloques | `packages/contracts/deployments`, `packages/shared/deployments`; secretos de despliegue |
| Pipeline / registro | Build por digest, trigger central, ledger y evidencia | `sa-hotel-build`; `plataforma-cicd`; Deployment Ledger |

### 1.3 Dependencias y decisiones

| Dependencia / decisión | Estado | Evidencia o responsable |
|---|---|---|
| D-14 / P-06 · Purga del historial y rotación de credenciales | **Fijada para 2026-12-18** | `Decisiones_Plataforma_AnluES.md`; bloquea el arranque |
| Catálogo central, 4 SA de runtime, SA de build y WIF | Borradores en revisión; pendiente de aprobación y provisión | MR !1 de `plataforma-cicd`: https://gitlab.com/anlucorporations/plataforma-cicd/-/merge_requests/1 (rama `feat/hotel-onboarding-v0`, commit `dce0889`, pipeline `3215092772` en verde; validado con el commit de app `21db67c`) |
| Secretos `hotel-*` en Secret Manager | Pendiente de plataforma | Nombres y versiones en el plan §8 |
| `PlatformGrant` para PostgreSQL/Redis y acceso al Anvil global | Pendiente de plataforma | Plan F2-T4 |
| Direct VPC Egress, firewall/UFW y bucket `hotel-media` | Pendiente de plataforma | Plan F2-T5 |
| Pipeline central y Deployment Ledger operativos | Repositorio localizado; **pendiente confirmar bootstrap y ledger** | `plataforma-cicd` en workspace; confirmación solicitada en `docs/SOLICITUD_ONBOARDING_HOTEL_V0.md` |
| Pipeline de aplicación (build 4 imágenes + trigger central) | **Preparado y desactivado por defecto** | Jobs build/trigger en `.gitlab-ci.yml` (MR de app !1: https://gitlab.com/anlucorporations/hotel-room-mcp-trazable/-/merge_requests/1); requiere `ANLU_DEPLOY_ENABLED=true`, `CENTRAL_TRIGGER_TOKEN` y variables `NEXT_PUBLIC_*`; pendiente de P-08 y del token de Plataforma |
| D-02 · Excepción de región UE | Solicitada | P-03 autoriza staging en `us-central1` solo con datos sintéticos |
| D-01 · `vm-stateful-es` 24×7 | No autorizada | Staging solo en horario de la VM; producción bloqueada |
| D-07/D-11 · Exposición y dominio | No autorizados | Sin LB, Cloud Armor, certificado ni dominio |
| D-09/P-04 · Asistente | Gateway OpenCode, 5 USD/mes, modo `hard` | No bloquea V0 |
| D-10/P-05/P-09 · Correo | Deshabilitado | **Resuelto**: `EMAIL_ENABLED=false` permite arrancar worker/monitor sin SMTP (tests 211/211 y 45/45). El catálogo central fija `EMAIL_ENABLED=false` |
| Contratos de staging para `CONTRACT_ADDRESS` | **P-10: se amplía V0 para desplegarlos** | Anvil global de staging + registro; procedimiento en `ANLUesGCP/Procedimiento_Despliegue_Contratos_V0.md`; direcciones y bloques se fijan en el catálogo antes de C2 |

### 1.4 Riesgos y rollback

| Riesgo | Impacto | Mitigación | Responsable |
|---|---|---|---|
| La plataforma no tiene pipeline central/ledger operativos | Bloquea C2/C7 | Escalar a Plataforma; no sustituir por deploy manual | Plataforma / responsable del proyecto |
| Credenciales del historial sin rotar/purgar | Bloquea seguridad y onboarding | Ejecutar D-14 en la ventana del 2026-12-18 y verificar con `gitleaks` | Responsable del proyecto |
| Permisos insuficientes del entorno de trabajo | No se puede verificar en vivo | Usar evidencia de la plataforma; no asumir estado | Plataforma |
| VM de estado apagada fuera de horario | Staging intermitente | Ejecutar ventanas de prueba dentro del horario; no usar producción | Plataforma |
| Primera versión sin revisión anterior | Rollback limitado | Verificar redespliegue y rollback a la revisión anterior en cuanto existan dos revisiones | QA / Plataforma |

**Estrategia de rollback:** para la primera revisión no hay revisión anterior; se documenta el
procedimiento y se verifica en cuanto exista una segunda revisión. Rollback target: revisión
anterior de staging o retirada controlada del servicio. Nunca se corrige con cambios manuales
fuera del pipeline.

---

## 2. Criterios de aceptación

| ID | Criterio de aceptación | Requisito(s) | Prueba(s) | Resultado | Evidencia |
|---|---|---|---|---|---|
| `AC-V0-01` | Los 4 servicios se despliegan en staging desde el mismo commit candidato mediante el pipeline central, con imágenes `linux/amd64` identificadas por digest | 3.12, 3.13, 4.4, 4.5 | `T-V0-001` | Pendiente | — |
| `AC-V0-02` | `GET /health` de los 4 servicios responde 2xx sin autenticación ni secretos | 3.5, 6.3 | `T-V0-002` | Pendiente | — |
| `AC-V0-03` | Existe una fila del Deployment Ledger por servicio con commit, digest, revisión, health y estado | 4.9, 8.2–8.9 | `T-V0-003` | Pendiente | — |
| `AC-V0-04` | SA de runtime, versiones de secretos, labels e ingress son los del catálogo; los servicios internos no admiten anónimos | 5.1–5.13, 6.1, 6.2, 6.5 | `T-V0-004` | Pendiente | — |
| `AC-V0-05` | No hay exposición pública, LB, Cloud Armor ni dominio en V0; no hay `allow_unauthenticated` en servicios internos | 6.1, 6.2, 6.6, D-07/D-11 | `T-V0-005` | Pendiente | — |
| `AC-V0-06` | El pipeline de aplicación solo construye, publica y dispara; no tiene permisos de despliegue ni usa claves JSON | 4.6, 4.12, 5.4, 5.5, 5.6 | `T-V0-006` | Pendiente | — |
| `AC-V0-07` | No hay secretos en repositorio, CI, imagen ni logs; arrastre tras la purga D-14 | 3.8, 5.8, 5.9, 5.12 | `T-V0-007` | Pendiente | — |
| `AC-V0-08` | Redespliegue y rollback verificados en staging y registrados; el registro de servicios activos queda actualizado | 7.7, 8.7 | `T-V0-008` | Pendiente | — |
| `AC-V0-09` | `HotelNights`, `HotelOperations` y `NightAuction` desplegados en el Anvil global de staging; direcciones y bloques registrados y usados por worker/mcp | 2.11, 6.7, 7.10 | `T-V0-009` | Pendiente | — |

---

## 3. Matriz de pruebas

| Tipo | ID / comando | Descripción breve | Entorno | Resultado | Evidencia | Observaciones |
|---|---|---|---|---|---|---|
| Unitaria / componente | `pnpm test` / `vitest` | Suite base de los 4 servicios | C1 / CI | Pendiente | — | Resolver los fallos previos conocidos antes de C1 |
| Contratos / ABI | `pnpm --filter @hotel/contracts test` | `forge test` + verificación de despliegue/ABI | C1 / CI y staging | Pendiente | — | Contratos se despliegan en V0 (P-10) |
| Integración | Health de los servicios contra UI/API | Dependencias mínimas de staging | C2 | Pendiente | — | — |
| E2E funcional | No aplica en V0 | — | N/A | N/A | — | V0 no tiene capacidad de producto |
| Regresión | Smoke de `/health` y revisión | Staging | C3 | Pendiente | — | — |
| Wallet / cadena | Verificación de direcciones/bloques y despliegue de contratos en staging | Staging | C4 | Pendiente | — | Sin compras en V0 |
| Datos / migración | Migraciones al arranque si el servicio las ejecuta | Staging | C4 | Pendiente | — | — |
| Seguridad | Escaneo de secretos, imagen y permisos | C1/C5 | Pendiente | — | — | — |
| Resiliencia | Reinicio y arranque dentro del timeout | C5 | Pendiente | — | — | — |
| Observabilidad | `/health`, logs JSON y fila del ledger | C2/C5 | Pendiente | — | — | — |
| Accesibilidad | No aplica en V0 | — | N/A | N/A | — | — |
| Rendimiento / carga | No aplica en V0 | — | N/A | N/A | — | — |
| Backup / restore | No aplica en V0 | — | N/A | N/A | — | — |
| Documentación / runbook | Registro de servicios y runbook de staging | C7 | Pendiente | — | — | — |

---

## 4. Checklist de compuertas

### C0 · Preparación

- [ ] Brief con alcance dentro/fuera y objetivo claro.
- [x] Criterios de aceptación con ID y requisitos enlazados.
- [x] Matriz de pruebas completa, con `N/A` justificados.
- [ ] Servicios, migraciones, secretos, catálogo, SA e ingress identificados y solicitados.
- [ ] Rollback y rollback target definidos y aceptados.
- [x] Riesgos registrados.
- [ ] Sin decisiones bloqueantes pendientes.
- [ ] Revisión y aprobación de C0 registradas en el MR.

**Bloqueos actuales de C0:** D-14 pendiente (ventana 2026-12-18); catálogo, SA, secretos,
`PlatformGrant`, pipeline central y ledger pendientes de plataforma; modelo de staging
(P-08) pendiente de Plataforma; pipeline de aplicación pendiente de token; QA, Seguridad y
Producto por designar; MR de fase por abrir.

**Evidencia C0:** este documento · **Aprobado por:** pendiente

### C1 · Construcción y artefacto

- [ ] Pipeline completo en verde sobre el commit candidato.
- [ ] Dependencias fijadas; sin secretos en código, CI, build args ni imagen.
- [ ] 4 imágenes `linux/amd64` publicadas por digest en `microservices-repo` (sin `latest`).
- [ ] Escaneo de imagen/dependencias sin críticos; SBOM.
- [ ] Guardianes documentales y preflight de catálogo en verde.
- [ ] Artefactos de test/cobertura publicados.

**Digests:** pendientes · **Pipelines:** pendientes · **Aprobado por:** pendiente

### C2 · Despliegue en staging

- [ ] Desplegado por el pipeline central (no manual).
- [ ] 4 servicios con `/health` 2xx.
- [ ] Filas del Deployment Ledger con digest, commit y revisión.
- [ ] Labels, SA, secretos e ingress conformes.
- [ ] Revisión anterior y rollback target registrados.
- [ ] URL de staging interna/IAP documentada.

**URL de staging:** pendiente · **Ledger:** pendiente · **Aprobado por:** pendiente

### C3 · Verificación funcional

- [ ] Smoke de `/health` de los 4 servicios.
- [ ] Regresión de servicios desplegados en verde.
- [ ] Sin S1/S2 abiertos.

**Informe:** pendiente · **Aprobado por:** pendiente

### C4 · Verificación de integración

- [ ] Interfaces mínimas y arranque con dependencias verificadas.
- [ ] Migraciones de arranque idempotentes.
- [ ] Sin errores de conexión a PostgreSQL/Redis/Anvil que impidan el arranque.
- [ ] ABI/contratos sin cambios en V0.

**Informe:** pendiente · **Aprobado por:** pendiente

### C5 · Seguridad y no funcionales

- [ ] Escaneos y permisos sin hallazgos bloqueantes.
- [ ] Secretos fuera de bundle, imagen y logs.
- [ ] Ingress interno; sin anónimos en servicios internos.
- [ ] Resiliencia y observabilidad aplicables en verde.
- [ ] `N/A` justificados.

**Informe:** pendiente · **Aprobado por:** pendiente

### C6 · Aprobación de integración

- [ ] Paquete de evidencia completo y sin secretos.
- [ ] C0–C5 en verde o con `N/A` aprobado.
- [ ] Defectos residuales y condiciones con responsable y fecha.
- [ ] Al menos dos aprobaciones independientes registradas en GitLab.
- [ ] Decisión registrada en el acta.

**Solicitud:** pendiente · **Decisión:** pendiente

### C7 · Producción y cierre

- [ ] No aplica promoción a producción en V0 (excepción expresa de C7: fase habilitadora).
- [ ] Servicios de staging sanos y registrados en `ANLUesGCP/Registro_Servicios_Activos.md`.
- [ ] Rollback verificado.
- [ ] Documentación, matriz y registro actualizados.
- [ ] Paquete archivado.

**Excepción de C7:** V0 es fase habilitadora sin capacidad de producto; cierre en staging.
**Aprobado por:** pendiente

---

## 5. Defectos y condiciones

| ID | Severidad | Descripción | Estado | Plan | Responsable | Fecha |
|---|---|---|---|---|---|---|
| `DEF-V0-01` | — | 2 tests previos de `images-naming.test.ts` fallaban por desfase entre el maestro de 50 habitaciones y el guardián/README de 40 | **Resuelto** | Guardián alineado con el maestro de 50; README y catálogo documentan las 50 portadas y conservan las antiguas como históricas | Responsable del proyecto | 2026-12-17 |
| `DEF-V0-02` | — | Lint previo fallaba en scripts antiguos de `apps/web/e2e/pool/` | **Resuelto** | corregidos 4 errores en `debug-ticket.mjs` y `run-checkin.mjs`; lint web 0 errores (26 warnings) | Responsable del proyecto | 2026-12-17 |
| `DEF-V0-03` | — | `scripts/planta.ts` describía la planta anterior de 40 habitaciones y usaba la URL del entorno anterior por defecto | **Resuelto** | Plan generado desde el maestro de 50 (101–115 Simple, 116–130 Doble, 201–220 Suite); URL por defecto local y `PLANTA_BASE_URL` obligatoria para ejecutar; modo seco verificado con 50 habitaciones | Responsable del proyecto | 2026-12-17 |

---

## 6. Registro de aprobación de integración

Pendiente. C6 no se ha solicitado.

---

## 7. Cierre

Pendiente. V0 no ha comenzado su construcción.

---

**Fin del documento.**
