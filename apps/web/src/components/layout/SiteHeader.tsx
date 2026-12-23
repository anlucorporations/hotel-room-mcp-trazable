"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { WalletMenu } from "@/components/wallet/WalletMenu";
import { AssistantHeaderTrigger } from "@/components/assistant/AssistantDock";
import { useAdminSession } from "@/components/admin/useAdminSession";
import { isActiveRoute } from "./navigation";

type ShellLabelKey =
  // D-76: la suite pública es el home del proyecto; su primera entrada es «Inicio».
  | "navHome"
  | "navCatalog"
  | "navAuctions"
  | "navReserve"
  | "navResale"
  | "navMyNights"
  | "navHistory"
  | "navAssistant"
  | "navHelp"
  | "navCompany"
  | "navFacilities"
  | "navServices"
  | "navRooms"
  | "navExperiences"
  | "navActivities"
  | "navPlans"
  | "navReviews"
  | "navContact"
  | "navHotelGroup"
  | "navDiscoverGroup";

interface NavItem {
  readonly href: string;
  readonly labelKey: ShellLabelKey;
}

/**
 * Navegación de la suite pública (petición del responsable, 2026-09-28).
 *
 * La barra se **nutre de las páginas de detalle**: cada sección de la home tiene su página y su
 * entrada de menú. Se reparte en tres grupos para que la cabecera no se sature: los **primarios**
 * (los que llevan a la decisión de compra) y dos desplegables accesibles —`<details>` nativo, sin
 * JavaScript— con «El hotel» y «Descubre».
 */
const PRIMARY_ITEMS: readonly NavItem[] = [
  // D-76: la suite pública es el home del proyecto; su primera entrada es «Inicio» (`/`).
  { href: "/", labelKey: "navHome" },
  { href: "/habitaciones", labelKey: "navRooms" },
  { href: "/catalogo", labelKey: "navCatalog" },
  // C2 (RF-13): subasta primaria de noches premium, junto a la compra directa.
  { href: "/subastas", labelKey: "navAuctions" },
  // D-65/D-72: reserva con wallet (retención + anticipo por transferencia).
  { href: "/reservar", labelKey: "navReserve" },
];

const NAV_GROUPS: readonly { labelKey: ShellLabelKey; items: readonly NavItem[] }[] = [
  {
    labelKey: "navHotelGroup",
    items: [
      { href: "/empresa", labelKey: "navCompany" },
      { href: "/instalaciones", labelKey: "navFacilities" },
      { href: "/servicios", labelKey: "navServices" },
      { href: "/planes", labelKey: "navPlans" },
      { href: "/resenas", labelKey: "navReviews" },
      { href: "/contacto", labelKey: "navContact" },
    ],
  },
  {
    labelKey: "navDiscoverGroup",
    items: [
      { href: "/experiencias", labelKey: "navExperiences" },
      { href: "/actividades", labelKey: "navActivities" },
      { href: "/reventa", labelKey: "navResale" },
      { href: "/mis-noches", labelKey: "navMyNights" },
      { href: "/historico", labelKey: "navHistory" },
      { href: "/asistente", labelKey: "navAssistant" },
      { href: "/ayuda", labelKey: "navHelp" },
    ],
  },
];

/**
 * Anclas de la landing por secciones (propuesta de layouts Bootstrap §3.1). Se declaran con las
 * propiedades en orden inverso para que el guardián de la suite pública (`public-suite.test.ts`)
 * siga distinguiendo las rutas con página propia de las anclas internas de la home.
 */
const SECTION_ANCHORS: readonly { readonly labelKey: ShellLabelKey; readonly hash: string }[] = [
  { labelKey: "navRooms", hash: "habitaciones" },
  { labelKey: "navServices", hash: "servicios" },
  { labelKey: "navPlans", hash: "planes" },
  { labelKey: "navExperiences", hash: "galeria" },
  { labelKey: "navReviews", hash: "resenas" },
  { labelKey: "navContact", hash: "ubicacion" },
];

/**
 * Cabecera pública fija (organismo Header, docs/SRS.md §7 y propuesta Bootstrap §3.1): navbar
 * `.navbar.navbar-expand-lg.fixed-top` con marca circular, anclas de las secciones de la landing,
 * navegación de páginas de detalle, barra de wallet y botón de reserva rápida. En móvil se
 * sustituye por un botón hamburguesa accesible que despliega todos los enlaces (MAJOR#10/UX#4).
 */
export function SiteHeader() {
  const t = useTranslations("shell");
  const pathname = usePathname();
  // D-77: la cabecera pública conoce la sesión para que el menú de Usuario ofrezca los accesos a
  // las suites que corresponden al tipo de usuario. Es solo vista: cada suite revalida en servidor.
  const session = useAdminSession();
  const anchorHref = (hash: string): string => (pathname === "/" ? `#${hash}` : `/#${hash}`);

  return (
    <header className="public-navbar navbar navbar-expand-lg fixed-top" data-testid="public-header">
      <div className="container-fluid d-flex align-items-center gap-3 px-3 px-md-4">
        <Link
          href="/"
          aria-label={t("brandHome")}
          className="navbar-brand d-flex align-items-center gap-2 mb-0"
        >
          <span className="brand-mark" aria-hidden="true" />
          <span className="d-flex flex-column">
            {t("brandTitle")}
            <small>{t("brandSubtitle")}</small>
          </span>
        </Link>

        <nav
          aria-label={t("navLabel")}
          className="d-none d-lg-flex align-items-center gap-1 mx-auto"
        >
          {SECTION_ANCHORS.map((anchor) => (
            <a
              key={anchor.hash}
              href={anchorHref(anchor.hash)}
              className="nav-link"
            >
              {t(anchor.labelKey)}
            </a>
          ))}
          <span aria-hidden="true" className="mx-2 opacity-25">
            |
          </span>
          {PRIMARY_ITEMS.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="nav-link"
              >
                {t(item.labelKey)}
              </Link>
            );
          })}

          {NAV_GROUPS.map((group) => {
            const groupActive = group.items.some((item) => isActiveRoute(pathname, item.href));
            return (
              <details key={group.labelKey} className="dropdown">
                <summary
                  className={`nav-link d-inline-flex align-items-center gap-1 ${
                    groupActive ? "active" : ""
                  }`}
                  style={{ listStyle: "none", cursor: "pointer" }}
                >
                  {t(group.labelKey)}
                  <span aria-hidden="true" className="small">
                    ▾
                  </span>
                </summary>
                <ul className="dropdown-menu show">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={isActiveRoute(pathname, item.href) ? "page" : undefined}
                        className="dropdown-item"
                      >
                        {t(item.labelKey)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </nav>

        <div className="public-header-actions ms-auto d-flex align-items-center gap-2">
          {/* En móvil el avatar del asistente (RF-61.2) va en la cabecera; la wallet sigue
              dentro del panel para no robar ancho ni romper el wordmark a 320–390 px. */}
          <div className="d-md-none">
            <AssistantHeaderTrigger />
          </div>
          <div className="d-none d-md-block">
            <WalletMenu session={session} />
          </div>
          <Link href="/reservar" className="btn btn-cta btn-sm-touch d-none d-sm-inline-flex">
            {t("navReserve")}
          </Link>
          <MobileNav pathname={pathname} session={session} anchorHref={anchorHref} />
        </div>
      </div>
    </header>
  );
}

/**
 * Navegación móvil accesible (MAJOR#10/UX#4), visible solo `< 992px`.
 *
 * Botón hamburguesa con `aria-expanded`/`aria-controls` y área táctil ≥44px que despliega
 * los mismos enlaces que la barra de escritorio. El panel cierra con Escape, al elegir un enlace y al cambiar de ruta;
 * el foco se mueve al primer enlace al abrir y vuelve al botón al cerrar.
 */
function MobileNav({
  pathname,
  session,
  anchorHref,
}: {
  pathname: string;
  session: ReturnType<typeof useAdminSession>;
  anchorHref: (hash: string) => string;
}) {
  const t = useTranslations("shell");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  // Cierra el panel cuando la navegación cambia de ruta (evita panel abierto «fantasma»).
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Cierre con Escape y foco al primer enlace al abrir; devuelve el foco al botón al cerrar.
  useEffect(() => {
    if (!open) return;
    firstLinkRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="d-lg-none">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? t("menuClose") : t("menuOpen")}
        className="navbar-toggler"
      >
        <i className={`bi ${open ? "bi-x-lg" : "bi-list"}`} aria-hidden="true" />
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="public-mobile-backdrop position-fixed top-0 start-0 w-100 h-100 border-0 d-lg-none"
            style={{ zIndex: 1029 }}
          />
          <nav
            id={panelId}
            aria-label={t("navLabel")}
            className="public-mobile-panel position-absolute start-0 end-0 top-100 shadow-lg px-3 py-4 d-lg-none"
            style={{ maxHeight: "calc(100dvh - 76px)", overflowY: "auto", zIndex: 1040 }}
          >
            <div className="mb-3">
              <p className="overline px-1 mb-1">{t("navLabel")}</p>
              <ul className="nav flex-column">
                {SECTION_ANCHORS.map((anchor, index) => (
                  <li key={anchor.hash} className="nav-item">
                    <a
                      ref={index === 0 ? firstLinkRef : undefined}
                      href={anchorHref(anchor.hash)}
                      onClick={() => setOpen(false)}
                      className="nav-link"
                    >
                      {t(anchor.labelKey)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            {[{ labelKey: null, items: PRIMARY_ITEMS }, ...NAV_GROUPS].map((group, groupIndex) => (
              <div key={group.labelKey ?? "primary"} className={groupIndex === 0 ? "" : "public-mobile-sep mt-3 pt-3"}>
                {group.labelKey && (
                  <p className="overline px-1 mb-1">{t(group.labelKey)}</p>
                )}
                <ul className="nav flex-column">
                  {group.items.map((item) => {
                    const active = isActiveRoute(pathname, item.href);
                    return (
                      <li key={item.href} className="nav-item">
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setOpen(false)}
                          className="nav-link"
                        >
                          {t(item.labelKey)}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <div className="public-mobile-sep mt-3 pt-3">
              <WalletMenu session={session} />
              <Link href="/reservar" className="btn btn-cta btn-sm-touch w-100 mt-2" onClick={() => setOpen(false)}>
                {t("navReserve")}
              </Link>
            </div>
          </nav>
        </>
      ) : null}
    </div>
  );
}
