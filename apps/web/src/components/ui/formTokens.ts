/**
 * Tokens de formulario compartidos por las suites de personal (F4/F5/F6).
 *
 * Origen del patrón: `PreventiveBoard.tsx` / `InspectionPanel.tsx`. Todo FIELD incluye
 * `focus-visible:outline-2 focus-visible:outline-azure` y `text-ink` (auditoría UI, hallazgo 8).
 */
export const FIELD =
  "min-h-touch w-full rounded-brand-sm border border-line-strong bg-shell px-3 text-small text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-azure";

/** Botón secundario tipo píldora (borde fino, fondo transparente). */
export const BTN_SECONDARY_PILL =
  "min-h-touch rounded-pill border border-line px-3 text-micro font-semibold text-ink transition-colors hover:bg-mist-2 disabled:opacity-60";

/** Banner de error canónico (auditoría UI, hallazgo 6). */
export const ERROR_BANNER =
  "rounded-brand border border-error/40 bg-error-bg px-3 py-2 text-small text-error";
