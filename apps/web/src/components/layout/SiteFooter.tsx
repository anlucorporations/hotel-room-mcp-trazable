import { useTranslations } from "next-intl";
import { VersionBadge } from "@/components/ui/VersionBadge";

/**
 * Pie público editorial (identidad «Atelier», 2026-11-12): wordmark grande, contacto y tres
 * columnas de enlaces sobre banda `mist-2`, con rótulos en overline dorado y barra inferior en
 * micro-mayúsculas, siguiendo la referencia «Hotel Chain». Conserva todos los destinos y el sello
 * de verificación on-chain; solo cambia la composición visual.
 *
 * Siempre fijo en la parte inferior de la pantalla (`fixed bottom-0`) y lleva la etiqueta de
 * versión desplegada (Versión + Fecha) en su extremo derecho.
 */
export function SiteFooter() {
  const t = useTranslations("shell");

  return (
    <footer className="public-footer footer fixed-bottom w-100 border-t border-line bg-shell/90 backdrop-blur-xl">
      <div className="container-fluid border-t border-line bg-shell/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-3 py-2 text-micro uppercase tracking-[0.14em] text-ink-soft tablet:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span>{t("footerCopyright")}</span>
            <span>ES · EN · RU</span>
            <span>{t("footerTagline")}</span>
          </div>
          <VersionBadge tone="light" className="shrink-0" />
        </div>
      </div>
    </footer>
  );
}
