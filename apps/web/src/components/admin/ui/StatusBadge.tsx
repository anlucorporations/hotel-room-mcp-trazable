/**
 * **Etiqueta de estado** de las suites admin (auditoría UI §2 · hallazgo de estados sueltos).
 *
 * Antes cada suite pintaba su píldora de estado con su propia combinación de colores; aquí se fijan
 * los pares de token medidos en `app/admin-surface.css` (— estados semánticos, pares ≥ 4,5:1):
 * fondo `*-bg` + texto `*`. Sin hexes y sin variantes ad-hoc: el tono se elige entre los cinco
 * papeles y las clases salen del preset compartido.
 */
import type { ReactNode } from "react";

export type StatusTone = "success" | "warning" | "error" | "info" | "neutral";

const TONES: Record<StatusTone, string> = {
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  error: "bg-error-bg text-error",
  info: "bg-info-bg text-info",
  neutral: "bg-mist-2 text-ink-soft",
};

export function StatusBadge({
  tone,
  children,
}: {
  readonly tone: StatusTone;
  readonly children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-pill px-2 py-0.5 text-micro font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
