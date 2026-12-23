# Bitácora de despliegue / redespliegue — hotel-room-mcp-trazable

> Registro de cada `anlu-deploy up` del proyecto. Cada fila incluye la
> **versión del proyecto**. Referencias: [`estado_inyeccion.md`](estado_inyeccion.md),
> [`verificacion_datos.md`](verificacion_datos.md).

## Formato de la bitácora

| # | Fecha (UTC) | Operación | Versión del proyecto | Commit / Tag | Resumen del cambio | Resultado / health | Evidencia |
|---|---|---|---|---|---|---|---|
| 1 | 2026-12-18 | Despliegue inicial | `v0.1.3` | `939a380` / tag `v0.1.3` | Migración a Anlu ES staging: `anlu-deploy up`, servicios web/worker/mcp/monitor/api sobre `vm-stateful-es` | ok; 5/5 health; estado `2026-12-18T23:49:44Z` | [`verificacion_datos.md`](verificacion_datos.md) |
| 2 | 2026-12-20 | Redespliegue | `v0.1.3` | `939a380` / tag `v0.1.3` | Ajuste de `anlu.yaml`: integración del asistente con LLM Gateway FreeLLMAPI (`FREELM_API_URL`) | ok; estado `2026-12-20T17:17:49Z` | `/srv/dev/anlu/state/hotel.json` |
| 3 | 2026-12-20 | Redespliegue | `v0.1.3` | `939a380` / tag `v0.1.3` | Redespliegue completo: contratos redeployados en Anvil (`HotelNights` `0x12F4…`, `HotelOperations` `0x8631…`, `NightAuction` `0x5bA8…`), `anlu.yaml` y `packages/shared/deployments/31337.json` sincronizados, 5/5 health `ok` | ok; 5/5 health; estado `2026-12-20T19:26:56Z` | [`verificacion_datos.md`](verificacion_datos.md), [`cuentas_anvil.md`](cuentas_anvil.md) |
| 4 | 2026-12-22 | Redespliegue | `v0.1.3-2-g7f05289-dirty` | `7f05289` | Cambio de UI del back-office (AdminLTE): menú de usuario (`data-testid="admin-session-block"`: sesión, WalletMenu y chips de rol) reubicado del sidebar al navbar superior; árbol de secciones documentado en `docs/ARBOL-SECCIONES.md`. Servicios web/worker/mcp/monitor/api sobre `vm-stateful-es` | ok; 5/5 health; estado `2026-12-22T01:10:46Z` | `/srv/dev/anlu/state/hotel.json` |
| 5 | 2026-12-23 | Redespliegue | `v0.1.3-17-gf97e486` | `f97e486` | Layouts Bootstrap 5.3 (Público landing con anclas, Administrativo AdminLTE y Operativo con cabecera/pie fijos), validación Zod compartida en `@hotel/shared/validation`, notificaciones flotantes, widgets de fecha/hora/ubicación/archivos/email y formularios no flotantes (RoomFormDialog, ReportIncidentPanel, CredentialForm). Servicios web/worker/mcp/monitor/api sobre `vm-stateful-es` | ok; 5/5 health; estado `2026-12-23T00:51:30Z`; `web` y `/hotel/api/health` responden 200 | `/srv/dev/anlu/state/hotel.json` |
| 6 | 2026-12-23 | Redespliegue | `v0.1.3-19-g3a1f20c` | `3a1f20c` | Suite de Recepción alineada con el resto de suites de personal: `PublicShell` operativo con `SuiteNav` aguamarina en la cabecera fija, eliminación del contenedor aislado `max-w-6xl` y de `FrontOfficeShell`, ritmo vertical propio en las páginas de recepción y guardián de versión trasladado al pie operativo compartido. Servicios web/worker/mcp/monitor/api sobre `vm-stateful-es` | ok; 5/5 health; estado `2026-12-23T01:11:58Z`; `web`, `/hotel/api/health` y `/hotel/recepcion` responden 200 | `/srv/dev/anlu/state/hotel.json` |
| 7 | 2026-12-23 | Redespliegue | `v0.1.3-21-g6db9026` | `6db9026` | Fix de publicación: `POST /api/admin/rooms/bulk/publish` acepta las firmas de wallet por habitación (`signatures`) que envía el panel, sin exigir firma global; añadidas pruebas del payload real. Servicios web/worker/mcp/monitor/api sobre `vm-stateful-es` | ok; 5/5 health; estado `2026-12-23T01:24:43Z`; `web` y `/hotel/api/health` responden 200 | `/srv/dev/anlu/state/hotel.json` |

## Cómo registrar la versión del proyecto

Por orden:

1. `metadata.version` del `anlu.yaml`;
2. `git describe --tags --always --dirty` (o `git rev-parse --short HEAD`) del
   commit desplegado;
3. la versión de la aplicación (`package.json` / `pyproject.toml`) si es la
   referencia del proyecto.

No se borran filas anteriores.
