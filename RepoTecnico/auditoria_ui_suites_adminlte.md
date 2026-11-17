# Auditoría UI/UX — Integridad de las suites (distribución AdminLTE)

> **Fecha**: 2026-11-17 · **Alcance**: back-office admin + suites de mantenimiento,
> ama de llaves/housekeeping y terminal con PIN · **Veredicto**: shell AdminLTE del
> back-office **sólido** (77 tests de regresión en verde, piel CSS sin deriva,
> contraste AA aprobado); la brecha está en las **suites de personal**: tablas fuera
> del patrón, gating de rol triplicado, páginas huérfanas y shell ausente tras login.
> Fuente: dos auditorías paralelas sobre el código real; **no se editó nada**.

## 1. Verificaciones transversales (todas ✅)

| Verificación | Resultado |
|---|---|
| Batería de regresión `src/components/admin` | **77 tests passed** (acordeón, migas, cajón móvil, iconos, D-80/D-81/D-82) |
| Piel `admin-surface.css` vs script `build-admin-surface.mjs` | **Sin deriva** (regenera byte a byte: 109 clases, 107 reglas) |
| Auditoría de contraste `contrast-audit.mjs` | **0 pares aprobados por debajo del mínimo** (51 medidos) |
| Render en vivo (producción) | `/mantenimiento`, `/ama-de-llaves`, `/admin/mantenimiento/incidencias` → 200 con gate PIN/acceso y `admin-surface`; `/housekeeping` → 308 canoniza a `/ama-de-llaves` |
| Iconografía (`adminIcons.tsx`) | `aria-hidden`, `currentColor`, sin HEX, tipado con guarda |
| Hex/estilos fuera de tokens | grep limpio en los tres módulos |

## 2. Back-office (patrón A: sesión admin)

**Shell (AdminLayout.tsx)**: wrapper + skip-link, sidebar acordeón con resincronización por ruta, plegado mini (solo iconos + `sr-only`), cajón móvil (foco, Escape, velo, lock de scroll), navbar sticky, content-header con migas (`aria-current`), main y pie — **todo conforme**.

| Componente | DataTable | AdminPanel (gating) | Empty state | Badges |
|---|---|---|---|---|
| `maintenance/IncidentsAdmin.tsx` | ✅ | ❌ inline :64-70 | ⚠️ doble | ❌ texto plano |
| `maintenance/PreventiveAdmin.tsx` | ❌ `<table>` a mano :168 | ❌ inline :86-92 | ⚠️ solo texto | ❌ toggle sin badge |
| `housekeeping/SuppliesAdmin.tsx` | ❌ `<table>` a mano :132 | ❌ inline :71-77 | ❌ sin vacío | ⚠️ solo «bajo» |

### Hallazgos back-office
1. **CRITICAL — Tablas a mano fuera de `DataTable`** (PreventiveAdmin:168, SuppliesAdmin:132): pierden la región desplazable accesible (`role="region"`) y `hideOnMobile` ⇒ desborde en móvil (WCAG 1.4.10/2.1.1). El guardián `table-semantics.test.ts:90-98` solo lista `IncidentsAdmin`, justo la única ya migrada.
2. **MAJOR — Gating por rol triplicado**: el bloque `role-denied` está re-implementado en las 3 suites con claves i18n divergentes; `AdminPanel.tsx` existe y además cubre sesión caducada. Envolver con `AdminPanel` y borrar los gates inline.
3. **MAJOR — Sin estado pending en escrituras** ⇒ doble envío posible (PreventiveAdmin :94-113/:229, SuppliesAdmin :79-99).
4. **MAJOR — Toggle activo/pausado sin `aria-pressed` ni pending** (PreventiveAdmin :187-193).
5. **MAJOR — Jerarquía de botones sin consolidar**: primario inline duplicado ≠ `MODAL_PRIMARY`; sin `hover:bg-azure-deep`. Unificar constante (`BTN_PRIMARY`).
6. **MAJOR — Badges de estado sin componente compartido**: crear `StatusBadge` con los pares token (`--success/-bg`, `--warning/-bg`, `--error/-bg`, `--info/-bg`) y aplicar en las 3 suites.
7. **MAJOR — `focus-visible` no reforzado** en botones/constantes de ModalShell.
8. **MINOR**: notice de éxito sin caja (asimetría con error), `<form>` wrapper duplicado (PreventiveAdmin :235/:289), `aria-label` redundante que sobreescribe el label visible (SuppliesAdmin :195-206), items deshabilitados del sidebar no focusables, `todayIso()` con zona local del cliente, sin ordenación/paginación (backlog).

## 3. Suites de personal (patrón A, terminales de módulo)

### Hallazgos suites
1. **CRITICAL — Páginas huérfanas**: `/mantenimiento/validaciones` no está en el nav de su layout (`app/mantenimiento/layout.tsx:26-33`) y `/ama-de-llaves/informes` tampoco (`app/ama-de-llaves/layout.tsx:21-28`). Solo accesibles tecleando la URL.
2. **CRITICAL — Filtro de incidencias muerto**: la página lee `?status=` y define STATUSES (`app/mantenimiento/incidencias/page.tsx:9-26`) pero **no existe control de UI** para cambiarlo.
3. **MAJOR — Shell AdminLTE ausente tras iniciar sesión**: los tres layouts devuelven el árbol sin `AdminLayout`/`admin-surface` (`mantenimiento/layout.tsx:34-48`, `ama-de-llaves/layout.tsx:29-43`, `housekeeping/layout.tsx:17-20`); la pantalla de login tiene más shell que la app real. `recepcion` sí envuelve con su shell (referencia del patrón).
4. **MAJOR — Doble patrón legacy vs vNext**: `/housekeeping` y `/mantenimiento/tablero` usan `rounded-brand-lg`+`shadow-card`+`sm:/lg:`; el vNext usa `rounded-brand`+`tablet:`. Unificar o retirar legacy (D-77).
5. **MAJOR — Incidencias sin badges** de estado/prioridad (texto corrido en `IncidentList.tsx:79-83`); el resto de la app usa píldoras semánticas. Mapa: OPEN=warning, IN_PROGRESS=info, RESOLVED=success, HIGH=error.
6. **MAJOR — Banners de error heterogéneos** (3 variantes; la legacy pierde el color de error). Patrón único: `role="alert"` + `border-error/40` + `bg-error-bg` + `text-error`.
7. **MAJOR — Checkbox nativo sin área táctil** (`ReportIncidentFromHousekeeping.tsx:476`, <44px).
8. **MAJOR — FIELD sin focus-visible** en `CommonAreasBoard.tsx:272` y `TerminalBoard.tsx:10`; extraer FIELD/BUTTON a módulo compartido.
9. **MINOR**: nav sin `aria-current`/resaltado, 2 tablas sin `overflow-x-auto` (`suministros`, `informes` de ama-de-llaves), badge de daños neutral sin semántica, error sin `role="alert"` (MaintenanceReports :66), `AssignmentBoard` sin `busy`/try-catch en POST (doble envío), defaults mágicos "Marta, Lucía" (`HousekeepingBoard.tsx:70`), selects sin opción vacía, `PinPad` sin `inputMode="numeric"`.

### Terminal con PIN (patrón B, `/terminal`)
Gate PIN coherente, vacíos y FIELD ✅; solo el FIELD sin `focus-visible` (hallazgo 8) y `inputMode` sugerido.

## 4. Cobertura de tests (huecos)

- **Estructurales hoy** (existencia de ficheros, greps de testid, claves i18n); **0 pruebas de render/interacción** en las suites.
- El guardián de tablas a mano protege solo a la suite ya migrada — añadir `SuppliesAdmin`/`PreventiveAdmin`.
- Faltan: tests de fuente para primarios de suites (`btn` única constante), para `AdminPanel` obligatorio, estados pending/focus-visible, axe-core por página, contraste de badges como test de tokens, Playwright en 768px/móvil (área táctil, scroll de tablas) y E2E de alcanzabilidad del nav (`/validaciones`, `/informes`) y del filtro `?status=`.

## 5. Plan de corrección recomendado (orden)

1. Migrar las 2 tablas a `DataTable` + ampliar el guardián (back-office #1).
2. Añadir las 2 páginas huérfanas a sus navs + control de filtro de incidencias (suites #1/#2).
3. Envolver los 3 layouts de suites con el shell (suites #3) y las 3 suites admin con `AdminPanel` (#2).
4. Consolidar `BTN_PRIMARY`/`StatusBadge`/patrón de error y estados pending (#3-#6, #8 suites).
5. Backlog de tests: render/interacción + a11y + responsive.

---
*Auditoría generada por @visualUiUx (2 agentes en paralelo) · sin cambios de código · Manual de identidad: `RepoTecnico/Manual_Identidad_Visual.md` (pendiente de regenerar si se aplican correcciones).*
