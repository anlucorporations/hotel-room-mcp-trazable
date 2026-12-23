import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminSignInScreen } from "@/components/admin/AdminSignInScreen";
import { currentAdminSession } from "@/lib/admin-session";
import { HOUSEKEEPING_SUITE_ROLES } from "@/lib/housekeeping-suite/session";
import { PublicShell } from "@/components/layout/PublicShell";
import { SuiteNav } from "@/components/ui/SuiteNav";

export const dynamic = "force-dynamic";

/**
 * Puerta y distribución de la **Suite Ama de llaves**.
 *
 * Aplica la misma distribución y estilo que el Front Office: cabecera fija superior,
 * pie fijo inferior con versión + fecha, y navegación de la suite como banda de píldoras
 * dentro del contenido principal. Sin sidebar izquierdo. Roles admitidos de la suite:
 * `HEAD_KEEPER`, `HOUSEKEEPER` y los definidos en `HOUSEKEEPING_SUITE_ROLES`.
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
    <PublicShell variant="operativo" nav={<SuiteNav label={t("nav.label")} links={navItems} />}>
      {children}
    </PublicShell>
  );
}
