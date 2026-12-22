import { currentMaintenanceSession } from "@/lib/mantenimiento/session";
import { MaintenanceRepository } from "@hotel/shared";
import { PreventiveBoard } from "@/components/maintenance/PreventiveBoard";
import type { PreventiveTaskDto } from "@/lib/mantenimiento/types";

export const dynamic = "force-dynamic";

/** Preventivo de la suite (F4 · T4.1): tareas pendientes y su exigencia de firma por criticidad. */
export default async function MaintenancePreventivePage() {
  // Defensa en profundidad (M7 · H1): el payload RSC de la página no debe generarse sin sesión.
  const session = await currentMaintenanceSession();
  if (!session.ok) return null;
  const repo = new MaintenanceRepository();
  const tasks = await repo.listTasks({ status: "PENDING" }).catch(() => []);

  const rows: PreventiveTaskDto[] = tasks.map((task) => ({
    id: task.id,
    planId: task.planId,
    dueDate: task.dueDate,
    status: task.status,
    completedBy: task.completedBy,
    completedAt: task.completedAt?.toISOString() ?? null,
    notes: task.notes,
    planCode: task.planCode,
    planName: task.planName,
    equipment: task.equipment,
    periodicity: task.periodicity,
    roomNumber: task.roomNumber,
    overdue: task.overdue,
    areaId: task.areaId,
    areaName: task.areaName,
    isCritical: task.isCritical,
    requiresSignature: task.requiresSignature,
    signatureId: task.signatureId,
    evidencePath: task.evidencePath,
  }));

  return (
    <>
      <PreventiveBoard tasks={rows} />
    </>
  );
}
