import { currentMaintenanceSession } from "@/lib/mantenimiento/session";
import { ValidationBoard } from "@/components/maintenance/ValidationBoard";

export const dynamic = "force-dynamic";

/** Cola de validación del jefe (F8 · T8.5): tareas cerradas por el terminal, SLA 24 h. */
export default async function MaintenanceValidationPage() {
  const session = await currentMaintenanceSession();
  if (!session.ok) return null;
  return (
    <>
      <section className="rounded-brand border border-line px-4 py-3">
        <ValidationBoard />
      </section>
    </>
  );
}
