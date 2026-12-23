"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { WalletMenu } from "@/components/wallet/WalletMenu";
import { useAdminSession } from "@/components/admin/useAdminSession";
import { VersionBadge } from "@/components/ui/VersionBadge";
import { SkipLink } from "./SkipLink";

/**
 * Layout **Operativo** (propuesta de layouts Bootstrap §3.3): distribución simple en tres
 * secciones sobre Bootstrap 5.3.
 *
 *   · Cabecera fija superior (`.ops-header.fixed-top`): marca del hotel, barra de actividades
 *     opcional (las pestañas de la suite, con `aria-current="page"`) y menú de usuario (wallet,
 *     sesión y roles).
 *   · Cuerpo adaptable (`<main id="contenido">`): recibe el contenido de la suite; las suites con
 *     muchas secciones pueden incorporar su propia barra lateral o píldoras.
 *   · Pie fijo inferior (`.ops-footer.fixed-bottom`): mismo contenido y estilo que el pie del
 *     panel administrativo (hotel, versión desplegada, idiomas y enlaces de ayuda).
 *
 * Se sirve a través de `PublicShell variant="operativo"` para que los guardianes de las suites
 * sigan encontrando `PublicShell` en sus `layout.tsx`.
 */
export function OperativoLayout({
  children,
  nav,
}: {
  children: ReactNode;
  nav?: ReactNode;
}) {
  const t = useTranslations("shell");
  const session = useAdminSession();

  return (
    <div className="ops-shell d-flex flex-column min-vh-100">
      <SkipLink target="#contenido" label={t("skipToContent")} />

      <header className="ops-header navbar fixed-top" data-testid="operativo-header">
        <div className="container-fluid d-flex flex-wrap align-items-center gap-2 gap-lg-3 px-3 py-2">
          <Link href="/" aria-label={t("brandHome")} className="ops-brand">
            <span className="brand-mark" aria-hidden="true" />
            <span>
              <strong>{t("brandTitle")}</strong>
              <small>{t("brandSubtitle")}</small>
            </span>
          </Link>

          {nav !== undefined ? <div className="ops-nav-slot flex-grow-1 min-w-0">{nav}</div> : null}

          <div className="ops-user-slot ms-auto d-flex align-items-center gap-2">
            <WalletMenu session={session} />
          </div>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className="ops-body flex-grow-1 outline-none">
        {children}
      </main>

      <footer className="ops-footer fixed-bottom" data-testid="operativo-footer">
        <div className="container-fluid d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-1">
          <div className="ops-footer-meta d-flex flex-wrap align-items-center gap-2">
            <span>{t("footerCopyright")}</span>
            <span>ES · EN · RU</span>
            <span className="d-none d-md-inline">{t("footerTagline")}</span>
          </div>
          <VersionBadge tone="light" className="shrink-0" />
        </div>
      </footer>
    </div>
  );
}
