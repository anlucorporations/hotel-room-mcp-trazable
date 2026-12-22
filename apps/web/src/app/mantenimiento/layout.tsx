import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminSignInScreen } from "@/components/admin/AdminSignInScreen";
import { currentAdminSession } from "@/lib/admin-session";
import { MAINTENANCE_SUITE_ROLES } from "@/lib/mantenimiento/roles";
import { SuiteShell } from "@/components/layout/SuiteShell";
export const dynamic = "force-dynamic";

/**
 * Puerta y distribución de la **Suite de Mantenimiento** (vNext).
 *
 * Usa `SuiteShell`: distribución de dashboard con sidebar lateral colapsable,
 * área de contenido a pantalla completa, cabecera y pie fijos. Estilo aguamarina
 * unificado con el resto de suites de personal.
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
    <SuiteShell suiteTitle={t("suiteTitle")} navItems={navItems}>
      {children}
    </SuiteShell>
  );
}
