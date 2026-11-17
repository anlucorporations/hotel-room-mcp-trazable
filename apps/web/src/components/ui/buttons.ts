/**
 * **Fuente única de los botones** de las suites de personal (auditoría UI §2 · consolidación).
 *
 * Antes cada suite escribía sus primarios «a pelo» y `ModalShell` tenía los suyos, de modo que el
 * mismo papel (primario / secundario / destructivo) variaba de padding, tipografía y foco visible.
 * Aquí se fijan una sola vez:
 *
 *   · `BUTTON_BASE` — lo táctil (`min-h-touch`), la forma (`rounded-pill`), la transición, el foco
 *     de marca (`focus-visible:outline-2 focus-visible:outline-azure`) y el estado pendiente
 *     (`disabled:opacity-60`).
 *   · `BTN_PRIMARY` / `BTN_SECONDARY` / `BTN_DANGER` — papel completo con padding `px-4`, para botones
 *     en línea (cabeceras de sección, tarjetas, tablas).
 *   · `*_FOOTER` (los `MODAL_*` de `ModalShell`) — el mismo papel con `px-5`, el aire que llevan los
 *     pies de los diálogos desde siempre; así el pie no pierde su look y la fuente deja de ser
 *     duplicada.
 *
 * Sin hexes: solo clases utilitarias del preset (`packages/config/tailwind/preset.cjs`).
 */

const BUTTON_BASE =
  "min-h-touch rounded-pill transition-colors focus-visible:outline-2 focus-visible:outline-azure disabled:opacity-60";

/** Papel primario (acción que confirma) sin padding: base de `BTN_PRIMARY` y `MODAL_PRIMARY`. */
export const BTN_PRIMARY_BASE = `${BUTTON_BASE} bg-azure font-semibold text-shell hover:bg-azure-deep`;

/** Papel secundario (cancelar, cerrar, volver) sin padding: base de `BTN_SECONDARY`. */
export const BTN_SECONDARY_BASE = `${BUTTON_BASE} border border-line font-medium text-ink hover:bg-mist-2`;

/** Papel destructivo (quemar, revocar, archivar) sin padding: base de `BTN_DANGER`. */
export const BTN_DANGER_BASE = `${BUTTON_BASE} bg-coral-text font-semibold text-shell hover:opacity-90`;

/** Botón primario en línea (abrir modal, reponer, guardar…). */
export const BTN_PRIMARY = `${BTN_PRIMARY_BASE} px-4 text-small`;

/** Botón secundario en línea. */
export const BTN_SECONDARY = `${BTN_SECONDARY_BASE} px-4 text-small`;

/** Botón destructivo en línea. */
export const BTN_DANGER = `${BTN_DANGER_BASE} px-4 text-small`;
