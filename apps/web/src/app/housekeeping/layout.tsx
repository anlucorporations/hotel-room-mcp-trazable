import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminSignInScreen } from "@/components/admin/AdminSignInScreen";
import { currentAdminSession } from "@/lib/admin-session";
import { PublicShell } from "@/components/layout/PublicShell";
import { SuiteNav } from "@/components/ui/SuiteNav";

export const dynamic = "force-dynamic";

/**
 * Puerta y distribución de la **Suite del servicio de habitaciones** (Housekeeping).
 *
 * Aplica la misma distribución y estilo que el Front Office: cabecera fija superior,
 * pie fijo inferior con versión + fecha, y navegación de la suite como banda de píldoras
 * dentro del contenido principal. Sin sidebar izquierdo.
 */
export default async function SuiteLayout({ children }: { children: ReactNode }) {
  const session = await currentAdminSession("HOUSEKEEPING");
  if (!session.ok) return <AdminSignInScreen />;
  const t = await getTranslations("housekeeping");
  const navItems = [
    { href: "/housekeeping", label: t("nav.dashboard") },
  ];
  return (
    <PublicShell variant="operativo" nav={<SuiteNav label={t("nav.label")} links={navItems} />}>
      {children}
    </PublicShell>
  );
}
