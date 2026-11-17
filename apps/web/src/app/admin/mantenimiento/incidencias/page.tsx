import { IncidentsAdmin } from "@/components/admin/maintenance/IncidentsAdmin";

export const dynamic = "force-dynamic";

/** Supervisión de incidencias (F4 · D-52/D-53) en Administración → Mantenimiento. Solo owner. */
export default function IncidenciasPage() {
  // El encabezado y el gating lo pinta `AdminPanel` dentro del componente (una sola fuente para las
  // suites de administración, auditoría UI §2).
  return <IncidentsAdmin />;
}
