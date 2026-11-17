import { SuppliesAdmin } from "@/components/admin/housekeeping/SuppliesAdmin";

export const dynamic = "force-dynamic";

/**
 * Panel de Lencería (F3 · D-51, D-64) dentro de Administración → Housekeeping.
 *
 * Muestra existencias y umbral crítico, resalta lo que está bajo umbral y permite reponer. Solo owner.
 * El encabezado y el gating lo pinta `AdminPanel` dentro del componente.
 */
export default function LenceriaPage() {
  return <SuppliesAdmin />;
}
