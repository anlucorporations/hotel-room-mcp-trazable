import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminSignInScreen } from "@/components/admin/AdminSignInScreen";
import { currentAdminSession } from "@/lib/admin-session";
import { HOUSEKEEPING_SUITE_ROLES } from "@/lib/housekeeping-suite/session";
import { SuiteNav } from "@/components/ui/SuiteNav";
import { PublicShell } from "@/components/layout/PublicShell";

export const dynamic = "force-dynamic";

/**
 * Puerta y navegación de la **Suite Ama de llaves** (F6 · CU-V-16).
 *
 * Roles: `HEAD_KEEPER` (ama, con wallet para la inspección opcional), `HOUSEKEEPER` (camarera, sin
 * wallet) y `HOUSEKEEPING` (suite heredada, D-77); el owner entra a todas. La comprobación se repite
 * en cada página RSC (M7 · H1).
 *
 * Usa la plantilla pública unificada (PublicShell): cabecera fija arriba y pie fijo abajo con la
 * etiqueta de versión (versión + fecha), idéntico al Front Office.
 */
export default async function AmaDeLlavesLayout({ children }: { children: ReactNode }) {
  const session = await currentAdminSession([...HOUSEKEEPING_SUITE_ROLES]);
  if (!session.ok) return <AdminSignInScreen />;
  const t = await getTranslations("amaDeLlaves");
  // `/informes` y su entrada eran huérfanas (informe auditoria_ui_suites_adminlte.md §3.1).
  const links = [
    { href: "/ama-de-llaves", label: t("nav.dashboard") },
    { href: "/ama-de-llaves/turnos", label: t("nav.shifts") },
    { href: "/ama-de-llaves/asignaciones", label: t("nav.assignments") },
    { href: "/ama-de-llaves/inspecciones", label: t("nav.inspections") },
    { href: "/ama-de-llaves/danos", label: t("nav.damages") },
    { href: "/ama-de-llaves/suministros", label: t("nav.supplies") },
    { href: "/ama-de-llaves/informes", label: t("nav.reports") },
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
