"use client";

import { useTranslations } from "next-intl";
import { APP_VERSION, DEPLOY_NUMBER, RELEASE_LABEL, RELEASE_DATE, HAS_RELEASE_METADATA } from "@/config/version";

/**
 * Etiqueta de versión desplegada (petición del responsable, 2026-11-20).
 *
 * Se inserta en la **navbar de todas las suites** para que, al abrir cualquier pantalla, se lea qué
 * versión está en uso: `v4-txblv-12 · 20/11/2026`. Es un elemento informativo (no interactivo),
 * con `title` y `aria-label` traducidos para que un lector de pantalla no lea solo cifras.
 *
 * En desarrollo (build sin metadatos) **no se pinta nada**: una etiqueta `dev` en la interfaz
 * sería ruido, no información.
 */
export function VersionBadge({
  className = "",
  tone = "light",
}: {
  /** Clases extra para el contenedor (posición dentro de la barra). */
  readonly className?: string;
  /** `light` sobre fondo claro (suite pública) · `dark` sobre la barra del back-office. */
  readonly tone?: "light" | "dark";
}) {
  const t = useTranslations("common");
  if (!HAS_RELEASE_METADATA) return null;

  const toneClass =
    tone === "dark"
      ? "border-line-strong bg-mist-2 text-ink-soft"
      : "border-line bg-shell/70 text-ink-soft";

  return (
    <span
      data-testid="version-badge"
      title={`${t("versionLabel")}: ${RELEASE_LABEL}`}
      aria-label={`${t("versionLabel")}: ${RELEASE_LABEL}`}
      className={`inline-flex flex-none items-center gap-1 rounded-pill border px-2 py-1 text-micro font-medium tabular-nums tracking-wide tablet:px-2.5 ${toneClass} ${className}`}
    >
      <span aria-hidden="true" className="font-semibold">
        {APP_VERSION}{DEPLOY_NUMBER && DEPLOY_NUMBER !== "0" ? ` #${DEPLOY_NUMBER}` : ""}
        {/* La fecha se oculta por debajo de `tablet` para no desbordar la cabecera en 320–390 px;
            el `title`/`aria-label` siguen llevando la etiqueta completa. */}
        {RELEASE_DATE ? <span className="hidden tablet:inline"> · {RELEASE_DATE}</span> : null}
      </span>
    </span>
  );
}
