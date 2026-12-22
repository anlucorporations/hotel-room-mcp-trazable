import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminSignInScreen } from "@/components/admin/AdminSignInScreen";
import { currentAdminSession } from "@/lib/admin-session";
import { SuiteShell } from "@/components/layout/SuiteShell";

export const dynamic = "force-dynamic";

/**
 * Puerta y distribución de la **Suite del servicio de habitaciones** (Housekeeping).
 *
 * Usa `SuiteShell`: distribución de dashboard con sidebar lateral colapsable,
 * área de contenido a pantalla completa, cabecera y pie fijos. Estilo aguamarina
 * unificado con el resto de suites de personal.
 */
export default async function SuiteLayout({ children }: { children: ReactNode }) {
  const session = await currentAdminSession("HOUSEKEEPING");
  if (!session.ok) return <AdminSignInScreen />;
  const t = await getTranslations("housekeeping");
  const navItems = [
    { href: "/housekeeping", label: t("nav.dashboard") },
  ];
  return (
    <SuiteShell suiteTitle={t("suiteTitle")} navItems={navItems}>
      {children}
    </SuiteShell>
  );
}
