"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import { VersionBadge } from "./VersionBadge";

/**
 * Navegación de píldoras de las **suites de personal** (F4/F6). Cliente por `usePathname`: marca la
 * entrada activa con `aria-current="page"` + resaltado (hallazgo CRITICAL del informe
 * `RepoTecnico/auditoria_ui_suites_adminlte.md` — antes ninguna entrada reflejaba la página actual
 * y dos rutas quedaban huérfanas fuera del nav).
 *
 * Activo por prefijo de segmento (la raíz `/mantenimiento` solo coincide exacta, para no marcar
 * activo el resumen cuando se navega una subsección).
 */
export interface SuiteNavItem {
  readonly href: string;
  readonly label: string;
}

export function SuiteNav({
  label,
  links,
}: {
  /** Nombre accesible del nav (`aria-label`), ya traducido por el layout servidor. */
  readonly label: string;
  readonly links: readonly SuiteNavItem[];
}) {
  const pathname = usePathname();
  const navId = useId();

  const isActive = (href: string): boolean =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <nav id={navId} aria-label={label} className="flex flex-wrap gap-2 border-b border-line pb-3">
      {links.map((link) => {
        const active = isActive(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            data-testid={`suite-nav-${link.href.split("/").filter(Boolean).join("-")}`}
            className={
              active
                ? "min-h-touch rounded-pill border border-transparent bg-navy px-4 text-small font-semibold text-shell transition-colors hover:bg-navy-soft"
                : "min-h-touch rounded-pill border border-line px-4 text-small font-medium text-ink transition-colors hover:bg-mist-2 focus-visible:outline-2 focus-visible:outline-azure"
            }
          >
            {link.label}
          </Link>
        );
      })}
      {/* Versión desplegada (2026-11-20): cierra la barra de las suites de personal
          (Mantenimiento y Ama de llaves comparten este componente). */}
      <VersionBadge className="ml-auto" />
    </nav>
  );
}
