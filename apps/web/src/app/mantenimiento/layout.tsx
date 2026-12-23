import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminSignInScreen } from "@/components/admin/AdminSignInScreen";
import { currentAdminSession } from "@/lib/admin-session";
import { MAINTENANCE_SUITE_ROLES } from "@/lib/mantenimiento/roles";
import { PublicShell } from "@/components/layout/PublicShell";
import { SuiteNav } from "@/components/ui/SuiteNav";
export const dynamic = "force-dynamic";

/**
 * Puerta y distribución de la **Suite de Mantenimiento** (vNext).
 *
 * Aplica la misma distribución y estilo que el Front Office: cabecera fija superior,
 * pie fijo inferior con versión + fecha, y navegación de la suite como banda de píldoras
 * dentro del contenido principal. Sin sidebar izquierdo. Roles admitidos de la suite:
 * `HEAD_MAINTENANCE`, `MAINTENANCE_TECH`, `MAINTENANCE` y los de `MAINTENANCE_SUITE_ROLES`.
 */
export default async function SuiteLayout({ children }: { children: ReactNode }) {
  const session = await currentAdminSession([...MAINTENANCE_SUITE_ROLES]);
  if (!session.ok) return <AdminSignInScreen />;
  const t = await getTranslations("maintenance");
  const navItems = [
    { href: "/mantenimiento", label: t("nav.dashboard") },
    { href: "/mantenimiento/incidencias", label: t("nav.incidents") },
    { href: "/mantenimiento/preventivo", label: t("nav.preventive") },
    { href: "/mantenimiento/validaciones", label: t("nav.validations") },
    { href: "/mantenimiento/areas-comunes", label: t("nav.areas") },
    { href: "/mantenimiento/informes", label: t("nav.reports") },
    { href: "/mantenimiento/tablero", label: t("nav.board") },
  ];
  return (
    <PublicShell variant="operativo" nav={<SuiteNav label={t("nav.label")} links={navItems} />}>
      {children}
    </PublicShell>
  );
}
