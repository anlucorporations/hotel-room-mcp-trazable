import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { AdminSignInScreen } from "@/components/admin/AdminSignInScreen";
import { PublicShell } from "@/components/layout/PublicShell";
import { SuiteNav } from "@/components/ui/SuiteNav";
import { currentAdminSession } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

/**
 * Puerta y distribución de la **Suite Front Office** (F2 · D-32).
 *
 * Aplica la misma distribución y estilo que el resto de suites de personal: cabecera fija
 * superior con marca, navegación de la suite en píldoras (`SuiteNav`) y menú de wallet, cuerpo
 * adaptable a todo el ancho y pie fijo con versión + fecha. `/recepcion` es la raíz de la suite
 * y las funciones cuelgan de ella (`/recepcion/reservas`, `/recepcion/incidencias`…).
 *
 * **Acceso**: sesión validada en servidor con rol `RECEPTION_ROLE` (el owner entra). Sin ella se
 * sirve la pantalla de acceso canónica en lugar del panel, para que ninguna lectura se renderice.
 */
export default async function ReceptionLayout({ children }: { children: ReactNode }) {
  // Puerta **en servidor** (2026-09-28): la suite pública es la única que se abre sin sesión. El
  // owner entra a todas; el rol de recepción, solo a la suya.
  const session = await currentAdminSession("RECEPTION_ROLE");
  if (!session.ok) return <AdminSignInScreen />;
  const t = await getTranslations("reception");
  const navItems = [
    { href: "/recepcion", label: t("navOperations") },
    { href: "/recepcion/reservas", label: t("navReservations") },
    { href: "/recepcion/incidencias", label: t("navIncidents") },
    { href: "/recepcion/habitaciones", label: t("navRooms") },
    { href: "/recepcion/danos", label: t("navDamages") },
  ];
  return (
    <PublicShell variant="operativo" nav={<SuiteNav label={t("navLabel")} links={navItems} />}>
      {children}
    </PublicShell>
  );
}
