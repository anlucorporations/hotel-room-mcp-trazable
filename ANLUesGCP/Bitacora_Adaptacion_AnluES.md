# Bitácora de adaptación a la plataforma Anlu ES

**Proyecto:** `hotel-room-mcp-trazable` (Hotel Marina del Sol)
**Plan:** [`Plan_Adaptacion_Plataforma_AnluES_v1.0.md`](./Plan_Adaptacion_Plataforma_AnluES_v1.0.md)
**Commit base:** `01ff7b9` (`main`)
**Inicio de ejecución:** 2026-12-16
**Objetivo de la sesión:** comenzar la ejecución del plan y dejar constancia de cada cambio.

> Esta bitácora registra cambios reales en el repositorio. No incluye valores de credenciales ni
> secretos. Los estados `PENDIENTE` requieren decisiones o accesos externos (plataforma GitLab/GCP,
> rotación de credenciales, coordinación de remotos).

---

## 1. Estado de fases

| Fase | Estado | Nota |
|---|---|---|
| F0 · Preparación y acuerdos | PENDIENTE | Faltan aprobaciones D-01…D-14 (ver §3) |
| F1 · Saneamiento del repositorio y seguridad | EN CURSO | Iniciado: archivo de credenciales fuera del índice y `.env.example` saneado; faltan rotación, purga de historial, limpieza documental y eliminación del código de despliegue anterior |
| F2 · Plataforma base | NO INICIADA | Requiere F0 y aprobaciones de plataforma |
| F3 · Adaptación de la aplicación | EN CURSO | Iniciados `/health` web, `PORT` del MCP y cierre ordenado del MCP; faltan RPC proxy, medios GCS, logging, endurecimiento de imagen, etc. |
| F4 · Pipeline CI/CD | NO INICIADA | Requiere F2/F3 |
| F5 · Estado, contratos y staging | NO INICIADA | — |
| F6 · Verificación y certificación | NO INICIADA | — |
| F7 · Producción y hypercare | NO INICIADA | — |
| F8 · Desmantelamiento de la plataforma anterior | NO INICIADA | — |

---

## 2. Registro de cambios

| ID | Fecha | Fase / tarea | Cambio realizado | Archivos | Verificación |
|---|---|---|---|---|---|
| B-001 | 2026-12-16 | Onboarding | Copia literal del documento de requisitos y elaboración del paquete de cumplimiento (informe, propuesta y plan) | `ANLUesGCP/Requisitos_para_Desplegar_Proyectos_v1.0.md`, `ANLUesGCP/Informe_Cumplimiento_Requisitos_AnluES_v1.0.md`, `ANLUesGCP/Plan_Adaptacion_Plataforma_AnluES_v1.0.md`, `ANLUesGCP/README.md`, `RepoTecnico/Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md` | SHA-256 del requisito verificado (`2f7f7889…`); matriz 94/94 requisitos presente |
| B-002 | 2026-12-16 | Decisión D-04 | El plan, la propuesta y el informe se alinean con el **Anvil global de la plataforma** (`evm-anvil`, chainId 31337); se elimina la instancia/anvil dedicado y el `PlatformGrant` deja de incluir un nodo Anvil nuevo | Mismos documentos de B-001 | Búsqueda sin referencias a `hotel-anvil` en los documentos de entrega |
| B-003 | 2026-12-16 | F1-T1 (parcial) | Se retira del índice de Git `RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md`; el archivo local se conserva ignorado para la gestión de la rotación | `RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md` (índice) | `git rm --cached` ejecutado; archivo local presente e ignorado por `.gitignore` |
| B-004 | 2026-12-16 | F1-T4 (parcial) | `.env.example` sin claves privadas, sin contraseña de BD y sin la URL de la plataforma anterior; sustituidas por placeholders/vacías y comentarios de Anlu ES | `.env.example` | Búsqueda de claves privadas y de `vm-blockchain` en `.env.example` sin resultados |
| B-005 | 2026-12-16 | F3-T1 | Añadida ruta `GET /health` en la web (liveness 2xx sin autenticación) y su test | `apps/web/src/app/health/route.ts`, `apps/web/src/app/health/health.test.ts` | `vitest run src/app/health/health.test.ts`: 4/4 tests OK |
| B-006 | 2026-12-16 | F3-T2 | El MCP acepta `PORT` de la plataforma con prioridad sobre `MCP_PORT` (`resolveMcpPort`) y lo usa al arrancar; test de precedencia | `apps/mcp/src/config.ts`, `apps/mcp/src/main.ts`, `apps/mcp/src/config.test.ts` | `vitest run src/config.test.ts`: 4/4 tests OK |
| B-007 | 2026-12-16 | F3-T6 (parcial) | El MCP captura el servidor HTTP y atiende `SIGINT`/`SIGTERM` con cierre ordenado | `apps/mcp/src/main.ts` | Typecheck MCP OK |
| B-008 | 2026-12-16 | F3-T3 | Nuevo proxy JSON-RPC same-origin `/api/rpc`: lista blanca de métodos, límite de cuerpo y lote, rate limit por cliente, timeout y `X-API-Key` solo desde el servidor (`HOTEL_RPC_API_KEY`); test de ruta | `apps/web/src/lib/rpc-proxy.ts`, `apps/web/src/app/api/rpc/route.ts`, `apps/web/src/app/api/rpc/route.test.ts`, `.env.example` | `vitest run src/app/api/rpc/route.test.ts`: 11/11 OK; `typecheck` web OK |
| B-009 | 2026-12-16 | F1-T5 | Guardián para impedir que `.env.example` vuelva a contener claves privadas o URLs de BD con contraseña | `packages/shared/src/env-guardian.test.ts` | `vitest run src/env-guardian.test.ts`: 7/7 OK |
| B-010 | 2026-12-16 | F3-T7 (parcial) | Endurecida la imagen: base Node fijada por digest, `COREPACK_HOME=/opt/corepack` con pnpm preparado, `PORT=8080`, `USER node` y `EXPOSE 8080`; se añade `chown -R node:node /repo` | `Dockerfile` | `docker build` de `APP=web` OK; `docker inspect`/`id` → usuario `node`; contenedor escuchando en 8080 con `/health` → `{"status":"ALIVE"}` |
| B-011 | 2026-12-16 | F3-T7 | `metadataBase` tolera `NEXT_PUBLIC_SITE_URL=""` y cae a `http://localhost:3000`; antes un build de la web sin ese argumento fallaba al prerenderizar | `apps/web/src/app/layout.tsx` | Build de la imagen web completado tras el arreglo |
| B-012 | 2026-12-16 | F3-T7 | Optimización de imagen: `.dockerignore` excluye `RepoPrueba`, `RepoComplemento` y `ANLUesGCP`; `COPY --chown=node:node`; chown solo de `.next`; `pnpm prune --prod` + `pnpm install --offline --prod --frozen-lockfile` para restaurar binarios; limpieza de store/caché | `.dockerignore`, `Dockerfile` | Imagen web de **8,66 GB → 2,77 GB**; build ~224 s; usuario `node`; `/health` OK |
| B-013 | 2026-12-16 | F1-T2 | Eliminados los scripts de despliegue del proyecto anterior (`infra/gcp/**` completo y `infra/docker/anvil-node` + `infra/docker/anvil-proxy`); se conserva `infra/docker/cloudbuild.yaml` como base de build sin despliegue. Se eliminan los tests que dependían de esos scripts y se actualiza el comentario del script de conocimiento del MCP | `infra/gcp/**` (borrado), `infra/docker/anvil-node/**` (borrado), `infra/docker/anvil-proxy/**` (borrado), `packages/shared/src/env-guardian.test.ts`, `apps/web/src/components/ui/version-badge.test.ts`, `apps/mcp/scripts/build-knowledge-index.mjs` | `env-guardian.test.ts`: 5/5 OK; `version-badge.test.ts`: 14/14 OK |
| B-014 | 2026-12-16 | F1-T2/F1-T3 | Retirado el manual de entorno del proyecto anterior (literal y técnico), sus PDFs y las tres infografías `*-txblv.png`; actualizados READMEs de manuales y el test de sincronía; regenerada la ayuda de la web (42 manuales, sin referencias a la plataforma anterior) | `docs/Manuales/04-Despliegue/09-entorno-txbarlovento.md`, `RepoTecnico/Manuales/04-Despliegue/09-entorno-txbarlovento.md`, PDFs de entorno, `docs/imagenes/doc-*-txblv.png`, `apps/web/src/lib/help/manuals.generated.ts`, `docs/Manuales/README.md`, `RepoTecnico/Manuales/README.md`, `docs/imagenes/README.md`, `apps/web/src/lib/help/manuals-sync.test.ts` | `manuals-sync.test.ts`: 8/8 OK; `grep` sin referencias antiguas en la ayuda generada |
| B-015 | 2026-12-16 | F3-T4 | Almacén de medios con Cloud Storage: `saveMedia`/`readMedia`/`deleteMedia` usan GCS (`HOTEL_MEDIA_BUCKET`, prefijo `images/`, ADC) en la plataforma y disco local solo en desarrollo; rutas de subida, servicio y borrado de imágenes de habitación y contenido adaptadas; dependencia `@google-cloud/storage`; variable documentada en `.env.example` | `apps/web/src/lib/media-storage.ts`, `apps/web/src/lib/media-storage.test.ts`, rutas de imágenes y contenido, `apps/web/package.json`, `pnpm-lock.yaml`, `.env.example` | `media-storage.test.ts` 5/5; suite de rutas/imágenes 40/40; `typecheck` web OK |
| B-016 | 2026-12-16 | F3-T5 | Logger JSON de la web (`timestamp`, `level`, `service`, `message`, redacción básica de secretos) y migración de los 151 `console.*` de servidor en 103 archivos a `logError/logWarn/logInfo/logDebug`; guardián que prohíbe `console.*` fuera de `lib/logging.ts`; tests del logger. La correlación `requestId` queda pendiente | `apps/web/src/lib/logging.ts`, `apps/web/src/lib/logging.test.ts`, `apps/web/src/lib/logging-guardian.test.ts`, 103 archivos de `apps/web/src` | `logging` 3/3 y guardián 1/1; suite web: 1290 tests OK, solo los 2 fallos previos de `images-naming`; `typecheck` OK; lint de los nuevos archivos OK |

---

## 3. Decisiones pendientes (bloquean fases)

| Decisión | Estado |
|---|---|
| D-01 · `vm-stateful-es` 24×7 | PENDIENTE |
| D-02 · Región/datos personales (`us-central1`) | PENDIENTE |
| D-03 · Ruta híbrida Cloud Run + `PlatformGrant` | PENDIENTE |
| D-04 · Anvil global (`evm-anvil`) | **APROBADA** (indicada por el responsable) |
| D-05 · Redis en contenedor | PENDIENTE |
| D-06 · Bucket GCS de medios | PENDIENTE |
| D-07 · Exposición con LB + Cloud Armor | PENDIENTE |
| D-08 · Backups/RPO | PENDIENTE |
| D-09 · Vertex AI/ADC | PENDIENTE |
| D-10 · SMTP | PENDIENTE |
| D-11 · Dominio y staging | PENDIENTE |
| D-12 · Administración de contratos (multisig/EOA) | PENDIENTE |
| D-13 · Versionado semver | PENDIENTE |
| D-14 · Limpieza total y reescritura de historial | PENDIENTE |

---

## 4. Verificación ejecutada

```text
pnpm install --frozen-lockfile                    OK (39,1 s; dependencias instaladas)
pnpm --filter @hotel/shared build                 OK
pnpm --filter @hotel/web exec vitest run src/app/health/health.test.ts     4/4 OK
pnpm --filter @hotel/mcp exec vitest run src/config.test.ts               4/4 OK
pnpm --filter @hotel/mcp typecheck                OK
pnpm --filter @hotel/web typecheck                OK
pnpm --filter @hotel/mcp test                      87/87 OK (7 suites)
pnpm --filter @hotel/shared exec vitest run src/env-guardian.test.ts       6/6 OK
pnpm --filter @hotel/web exec vitest run src/app/api/rpc/route.test.ts     11/11 OK
pnpm --filter @hotel/shared exec vitest run src/env-guardian.test.ts       7/7 OK
docker build --build-arg APP=web ...                                   OK (usuario node, /health OK)
docker build ... -t hotel-web:anlu-test-3                              OK (2,77 GB)
docker run hotel-web:anlu-test-3 && curl /health                      {"status":"ALIVE"}
pnpm --filter @hotel/shared exec vitest run src/env-guardian.test.ts       5/5 OK (tras retirar los tests del script antiguo)
pnpm --filter @hotel/web exec vitest run src/components/ui/version-badge.test.ts  14/14 OK
pnpm --filter @hotel/web exec vitest run src/lib/help/manuals-sync.test.ts  8/8 OK
pnpm --filter @hotel/web exec vitest run src/lib/legacy-target-guardian.test.ts  9/9 OK
pnpm --filter @hotel/web exec vitest run src/lib/media-storage.test.ts + rutas de imágenes  40/40 OK
pnpm --filter @hotel/web build (con variables de build de la plataforma)        OK
pnpm --filter @hotel/web test (suite completa)                          1290 passed, 2 fallos previos de images-naming
pnpm --filter @hotel/web exec eslint src/lib/logging*.ts                OK
```

**Condición previa detectada en `images-naming.test.ts`:** 2 tests fallan por datos previos
ajenos a esta ronda (50 fotos de habitación sin documentar en `docs/imagenes/README.md` y una
foto `101-Simple-…` que la planta vigente espera como `Doble`). No bloquean la limpieza de
despliegue, pero deben resolverse en la revisión de contenidos.

**Condición previa de lint:** `pnpm --filter @hotel/web lint` falla por errores en scripts
antiguos de `e2e/pool/` (variables sin usar y símbolos no definidos), ajenos a esta ronda; los
archivos nuevos de logging pasan ESLint sin avisos.

**Observación de F3-T7:** la imagen web bajó de **8,66 GB a 2,77 GB** al excluir
pruebas/capturas del contexto, evitar el `chown` global y podar dependencias de
desarrollo. Aún incluye todo el monorepo y dependencias de producción de las cuatro
apps; se puede seguir reduciendo con un patrón *standalone* de Next y etapas finales
por componente (requisito 3.17, recomendado).

### Hallazgo de línea base resuelto

`apps/web/src/lib/legacy-target-guardian.test.ts` fallaba sobre este checkout porque la ayuda
generada citaba direcciones del entorno anterior no presentes en `packages/shared/deployments/`.
Tras retirar el manual antiguo y regenerar la ayuda, el guardián pasa **9/9**.

---

## 5. Pendiente inmediato

### F1 (continuar)

1. **P0 seguridad**: rotar las credenciales expuestas (BD, operadores, TOTP, códigos de rescate,
   claves de relayer/despliegue), purgar el archivo del historial de Git, verificar con
   `gitleaks` histórico y coordinar la reescritura de remotos (requiere decisión D-14 y ventana
   con la plataforma).
2. ~~Eliminar `infra/gcp/**` y Anvil node/proxy~~ (hecho en B-013). Queda eliminar/rehacer la
   documentación de despliegues anteriores y los manuales generados que aún citan los scripts
   retirados (p. ej. `manuals.generated.ts`, `docs/Manuales/**` y `RepoTecnico/Manuales/**`), y
   revisar workflows de GitHub.
3. Limpiar el resto de `.env.example` (variables Besu/red antigua) junto con el código que las
   usa en F3-T8.
4. Añadir guardianes de secretos/referencias antiguas y dejar el CI en verde.

### F3 (continuar)

1. Proxy RPC same-origin `/api/rpc`.
2. Medios en GCS y eliminación de escrituras locales.
3. Logs JSON + correlación en la web.
4. `Dockerfile` no root, base fijada por digest, `PORT=8080`, optimización de imagen.
5. Configuración fail-closed y eliminación de código Besu/Polygon/faucet de producción.

### F0/F2

- Obtener las decisiones D-01…D-14 restantes y tramitar catálogo, SAs, secretos, `PlatformGrant`,
  VPC egress, LB/Cloud Armor, bucket de medios y 24×7 con la plataforma.

---

**Última actualización:** 2026-12-16 (ronda 1 del objetivo).

---

## 6. Cierre de la sesión de arranque del plan

Durante esta sesión se ha **iniciado la ejecución del plan** y se ha mantenido esta bitácora con
cada cambio real y su verificación. Hitos alcanzados:

- seguridad inmediata: archivo de credenciales fuera del índice y `.env.example` saneado;
- aplicación: `/health`, `PORT`, proxy RPC same-origin, cierre ordenado del MCP, medios en GCS y
  logging JSON unificado;
- contenedor: base fijada por digest, usuario no root, `PORT=8080`, imagen reducida de 8,66 GB a
  2,77 GB y build de producción verificado;
- repositorio: eliminados los scripts `infra/gcp`, el Anvil de desarrollo, el manual de entorno
  anterior y sus PDFs/imágenes; ayuda de la web regenerada sin referencias antiguas.

**Trabajo restante** (pendiente de decisiones o de la plataforma, documentado en el plan):
F0 (decisiones D-01…D-14), resto de F1 (rotación/purga del historial de credenciales, limpieza
de la documentación interna restante), F2 (catálogo, SAs, secretos, `PlatformGrant`, red),
F4 (pipeline CI/CD y ledger), F5 (estado/contratos/staging), F6 (certificación), F7 (producción)
y F8 (desmantelamiento).

La ejecución continúa cuando el responsable confirme las decisiones pendientes y la plataforma
habilite catálogo, identidades y red.
