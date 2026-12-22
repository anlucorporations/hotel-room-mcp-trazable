import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminSignInScreen } from "@/components/admin/AdminSignInScreen";
import { currentAdminSession } from "@/lib/admin-session";
import { HOUSEKEEPING_SUITE_ROLES } from "@/lib/housekeeping-suite/session";
import { SuiteShell } from "@/components/layout/SuiteShell";

export const dynamic = "force-dynamic";

/**
 * Puerta y distribución de la **Suite Ama de llaves**.
 *
 * Usa `SuiteShell`: distribución de dashboard con sidebar lateral colapsable,
 * área de contenido a pantalla completa, cabecera y pie fijos. Estilo aguamarina
 * unificado con el resto de suites de personal.
 */
export default async function AmaDeLlavesLayout({ children }: { children: ReactNode }) {
  const session = await currentAdminSession([...HOUSEKEEPING_SUITE_ROLES]);
  if (!session.ok) return <AdminSignInScreen />;
  const t = await getTranslations("amaDeLlaves");
  const navItems = [
    { href: "/ama-de-llaves", label: t("nav.dashboard") },
    { href: "/ama-de-llaves/turnos", label: t("nav.shifts") },
    { href: "/ama-de-llaves/asignaciones", label: t("nav.assignments") },
    { href: "/ama-de-llaves/inspecciones", label: t("nav.inspections") },
    { href: "/ama-de-llaves/danos", label: t("nav.damages") },
    { href: "/ama-de-llaves/suministros", label: t("nav.supplies") },
    { href: "/ama-de-llaves/informes", label: t("nav.reports") },
  ];
  return (
    <SuiteShell suiteTitle={t("suiteTitle")} navItems={navItems}>
      {children}
    </SuiteShell>
  );
}
