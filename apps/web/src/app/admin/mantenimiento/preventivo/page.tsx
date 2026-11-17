import { PreventiveAdmin } from "@/components/admin/maintenance/PreventiveAdmin";

export const dynamic = "force-dynamic";

/** Mantenimiento preventivo (F4 · D-54) en Administración → Mantenimiento. Solo owner. */
export default function PreventivoPage() {
  // El encabezado y el gating lo pinta `AdminPanel` dentro del componente (una sola fuente para las
  // suites de administración, auditoría UI §2).
  return <PreventiveAdmin />;
}
