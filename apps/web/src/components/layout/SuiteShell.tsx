"use client";

import type { ReactNode } from "react";
import { useCallback, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SkipLink } from "./SkipLink";
import { VersionBadge } from "@/components/ui/VersionBadge";

/**
 * SuiteShell — Plantilla de dashboard para las suites de personal
 * (Front Office staff, Housekeeping, Mantenimiento, Ama de llaves).
 *
 * Distribución optimizada para pantalla completa:
 *   · Cabecera fija superior (título de suite + versión)
 *   · Sidebar lateral izquierda colapsable (navegación principal)
 *   · Área de contenido principal que ocupa todo el ancho disponible
 *   · Pie fijo inferior con etiqueta de versión (versión + fecha)
 *
 * Estilo: Minimalism + Mediterranean «Cal & Sal» con acento aguamarina.
 * Todos los colores usan tokens semánticos del preset (sin hex crudos).
 */
export interface SuiteShellNavItem {
  readonly href: string;
  readonly label: string;
}

interface SuiteShellProps {
  /** Título de la suite (se muestra en la cabecera y como aria-label del sidebar). */
  readonly suiteTitle: string;
  /** Enlaces de navegación del sidebar. */
  readonly navItems: readonly SuiteShellNavItem[];
  /** Hijo: contenido de la página actual. */
  readonly children: ReactNode;
  /** Etiqueta accesible del sidebar. */
  readonly ariaLabel?: string;
}

export function SuiteShell({
  suiteTitle,
  navItems,
  children,
  ariaLabel = "Navegación de la suite",
}: SuiteShellProps) {
  const t = useTranslations("shell");
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navId = useId();

  const isActive = (href: string): boolean =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  // Cerrar cajón al cambiar de ruta.
  useCallback(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Cierre con Escape y foco al botón al cerrar el cajón.
  useCallback(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDrawer();
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, closeDrawer, toggleRef]);

  const headerClass =
    "fixed top-0 z-40 w-full border-b border-line bg-shell/90 backdrop-blur-xl shadow-card";
  const contentPadding = collapsed ? "pl-16" : "pl-[264px]";

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink target="#suite-contenido" label={t("skipToContent")} />

      {/* Cabecera fija superior: título de suite, versión y controles. */}
      <header className={headerClass}>
        <div className="flex h-[76px] w-full items-center justify-between gap-4 px-5 tablet:px-8">
          <div className="flex items-center gap-3">
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={!collapsed}
              aria-controls="suite-sidebar"
              aria-label={collapsed ? t("nav.expandSidebar") : t("nav.collapseSidebar")}
              className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-brand border border-line-strong text-ink transition-colors hover:bg-mist-2 tablet:hidden"
              onClick={() => setDrawerOpen((open) => !open)}
            >
              <span className="relative block h-4 w-5">
                <span
                  className={`absolute left-0 block h-0.5 w-5 rounded bg-current transition-transform ${
                    drawerOpen ? "top-1.5 rotate-45" : "top-0"
                  }`}
                />
                <span
                  className={`absolute left-0 top-1.5 block h-0.5 w-5 rounded bg-current transition-opacity ${
                    drawerOpen ? "opacity-0" : "opacity-100"
                  }`}
                />
                <span
                  className={`absolute left-0 block h-0.5 w-5 rounded bg-current transition-transform ${
                    drawerOpen ? "top-1.5 -rotate-45" : "top-3"
                  }`}
                />
              </span>
            </button>
            <div className="hidden tablet:flex items-center gap-2">
              <span className="font-display text-h3 font-semibold text-aguamarina-ink tracking-tight">
                {suiteTitle}
              </span>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2 tablet:gap-3">
            <VersionBadge tone="light" className="shrink-0" />
          </div>
        </div>
      </header>

      {/* Área principal: sidebar + contenido. */}
      <div className="flex flex-1 relative">
        {/* Sidebar (escritorio: fija; móvil: cajón). */}
        <aside
          id="suite-sidebar"
          ref={sidebarRef}
          tabIndex={-1}
          aria-label={ariaLabel}
          className={[
            // Móvil: cajón fuera de pantalla.
            drawerOpen ? "fixed inset-y-0 left-0 z-50 flex shadow-modal" : "hidden tablet:flex",
            "w-[264px] flex-col bg-shell border-r border-line outline-none",
            // Escritorio: vuelve al flujo, se pega arriba, colapsable.
            collapsed ? "tablet:w-16" : "tablet:w-[264px]",
            "tablet:sticky tablet:inset-y-auto tablet:top-0 tablet:z-30 tablet:h-screen tablet:overflow-y-auto tablet:shadow-none",
          ].join(" ")}
        >
          <div className="flex min-h-[64px] flex-none items-center gap-3 px-4 border-b border-line">
            {!collapsed && (
              <div className="flex min-w-0 flex-1 items-center gap-2 font-display text-h3 font-semibold text-aguamarina-ink tracking-tight truncate">
                {suiteTitle}
              </div>
            )}
            <button
              type="button"
              data-testid="suite-sidebar-collapse"
              aria-expanded={!collapsed}
              aria-controls="suite-sidebar"
              aria-label={collapsed ? t("nav.expandSidebar") : t("nav.collapseSidebar")}
              onClick={() => setCollapsed((c) => !c)}
              className="ml-auto min-h-touch min-w-touch flex-none items-center justify-center rounded-brand text-aguamarina-ink transition-colors hover:bg-aguamarina-pale"
            >
              <span className="h-4 w-4 flex-none">
                {collapsed ? (
                  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 12h14"
                    />
                  </svg>
                ) : (
                  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M20 12H4"
                    />
                  </svg>
                )}
              </span>
            </button>
          </div>

          <nav id={navId} aria-label={ariaLabel} className="flex flex-1 flex-col gap-1 px-3 pb-4">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  data-testid={`suite-nav-${item.href.split("/").filter(Boolean).join("-")}`}
                  className={`flex min-h-touch items-center gap-3 rounded-brand px-3 py-2 text-small font-medium transition-colors ${
                    active
                      ? "bg-aguamarina border border-aguamarina/30 text-aguamarina-ink font-semibold shadow-card"
                      : "text-aguamarina-ink-soft hover:bg-aguamarina-pale hover:text-aguamarina-ink border-transparent hover:border-aguamarina/30"
                  }`}
                >
                  {!collapsed && (
                    <span className="flex-none h-5 w-5 text-aguamarina-ink-soft">
                      <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                        />
                      </svg>
                    </span>
                  )}
                  <span className={collapsed ? "sr-only" : "font-medium"}>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Pie del sidebar: versión y fecha. */}
          <div className="flex-none border-t border-line/30 px-4 py-3">
            <VersionBadge tone="light" className="w-full justify-center" />
          </div>
        </aside>

        {/* Velero del cajón (móvil). */}
        {drawerOpen && (
          <button
            type="button"
            aria-label={t("nav.closeMenu")}
            onClick={closeDrawer}
            className="fixed inset-0 z-40 cursor-default bg-ink/60 tablet:hidden"
          />
        )}

        {/* Contenido principal a pantalla completa. */}
        <main
          id="suite-contenido"
          tabIndex={-1}
          className={`flex-1 outline-none overflow-y-auto bg-aguamarina-mist ${contentPadding} pt-[76px] pb-[240px]`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
