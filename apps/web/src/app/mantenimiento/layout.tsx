import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminSignInScreen } from "@/components/admin/AdminSignInScreen";
import { currentAdminSession } from "@/lib/admin-session";
import { MAINTENANCE_SUITE_ROLES } from "@/lib/mantenimiento/roles";
import { SuiteNav } from "@/components/ui/SuiteNav";
import { PublicShell } from "@/components/layout/PublicShell";
export const dynamic = "force-dynamic";

/**
 * Puerta y navegación de la **Suite de Mantenimiento vNext** (F4 · CU-V-01/D-C1).
 *
 * La suite pública es la única que se abre **sin** sesión; a partir de aquí todo exige una sesión
 * verificada en servidor con rol de mantenimiento (el owner entra a todas).
 *
 * Roles: `HEAD_MAINTENANCE` (jefe, con wallet para firmar) y `MAINTENANCE_TECH` (técnico, sin
 * wallet) son los vNext; `MAINTENANCE` se conserva para la suite heredada del técnico (D-77).
 *
 * La comprobación vive en el layout **y** en cada ruta de API (defensa en profundidad): un layout
 * puede ocultar el árbol, no impedir que se renderice (lección de M7 · H1).
 *
 * Usa la plantilla pública unificada (PublicShell): cabecera fija arriba y pie fijo abajo con la
 * etiqueta de versión (versión + fecha), idéntico al Front Office.
 */
export default async function SuiteLayout({ children }: { children: ReactNode }) {
  const session = await currentAdminSession([...MAINTENANCE_SUITE_ROLES]);
  if (!session.ok) return <AdminSignInScreen />;
  const t = await getTranslations("maintenance");
  // `/validaciones` y su entrada eran huérfanas (informe auditoria_ui_suites_adminlte.md §3.1):
  // la página existía pero no estaba en el nav.
  const links = [
    { href: "/mantenimiento", label: t("nav.dashboard") },
    { href: "/mantenimiento/incidencias", label: t("nav.incidents") },
    { href: "/mantenimiento/preventivo", label: t("nav.preventive") },
    { href: "/mantenimiento/validaciones", label: t("nav.validations") },
    { href: "/mantenimiento/areas-comunes", label: t("nav.areas") },
    { href: "/mantenimiento/informes", label: t("nav.reports") },
    { href: "/mantenimiento/tablero", label: t("nav.board") },
  ];
  return (
    <PublicShell>
      <div className="flex flex-col gap-4">
        <SuiteNav label={t("nav.label")} links={links} />
        {children}
      </div>
    </PublicShell>
  );
}
