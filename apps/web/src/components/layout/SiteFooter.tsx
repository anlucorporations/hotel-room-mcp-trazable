import Link from "next/link";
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
  const column = "flex flex-col gap-3";
  const heading = "text-overline font-bold uppercase tracking-[0.22em] text-coral-text";
  const link = "text-small text-ink-soft transition-colors hover:text-ink";

  return (
    <footer className="fixed bottom-0 z-40 w-full border-t border-line bg-shell/90 backdrop-blur-xl">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-16 tablet:px-8 tablet:py-20 desktop:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <p className="font-display text-[44px] font-extrabold leading-none tracking-tighter text-ink">
            {t("brandTitle")}
          </p>
          <p className="mt-5 max-w-[30ch] text-small leading-relaxed text-ink-soft">
            {t("footerAddress")}
          </p>
          <Link
            href="/historico"
            aria-label={t("footerSealAria")}
            className="mt-5 inline-flex items-center gap-2 rounded-pill border border-fern/30 bg-fern/10 px-3 py-1 text-micro font-semibold text-ink-soft transition-colors hover:border-fern/60 hover:text-ink"
          >
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-fern" />
            {t("footerTagline")}
          </Link>
        </div>

        <nav aria-label={t("footerExplore")} className={column}>
          <p className={heading}>{t("footerExplore")}</p>
          <Link href="/habitaciones" className={link}>{t("navRooms")}</Link>
          <Link href="/experiencias" className={link}>{t("navExperiences")}</Link>
          <Link href="/empresa" className={link}>{t("navCompany")}</Link>
          <Link href="/instalaciones" className={link}>{t("navFacilities")}</Link>
          <Link href="/reventa" className={link}>{t("navResale")}</Link>
        </nav>

        <nav aria-label={t("footerStay")} className={column}>
          <p className={heading}>{t("footerStay")}</p>
          <Link href="/mis-noches" className={link}>{t("navMyNights")}</Link>
          <Link href="/historico" className={link}>{t("footerHistory")}</Link>
          <Link href="/asistente" className={link}>{t("navAssistant")}</Link>
          <Link href="/contacto" className={link}>{t("navContact")}</Link>
          <Link href="/ayuda" className={link}>{t("footerHelp")}</Link>
        </nav>

        <nav aria-label={t("footerLegal")} className={column}>
          <p className={heading}>{t("footerLegal")}</p>
          <Link href="/terminos" className={link}>{t("footerTerms")}</Link>
          <Link href="/privacidad" className={link}>{t("footerPrivacy")}</Link>
          <Link href="/historico" className={link}>{t("footerHistory")}</Link>
        </nav>
      </div>

      <div className="border-t border-line bg-shell/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-micro uppercase tracking-[0.14em] text-ink-soft tablet:px-8">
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
