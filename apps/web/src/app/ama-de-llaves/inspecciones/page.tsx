import {
  HousekeepingRepository,
  INSPECTION_REQUIRES_SIGNATURE_KEY,
  SettingsRepository,
  requiresInspectionSignature,
} from "@hotel/shared";
import { defaultBoardDate } from "@/lib/housekeeping-board";
import { canInspectAs, currentHousekeepingSession } from "@/lib/housekeeping-suite/session";
import { fetchRoomStateBoard } from "@/lib/housekeeping-state";
import { InspectionPanel } from "@/components/housekeeping/InspectionPanel";
import type { InspectionDto } from "@/lib/housekeeping-suite/types";

export const dynamic = "force-dynamic";

/** Inspección y certificación (F6 · T6.1/T6.4/T6.6, CU-V-21/22). */
export default async function AmaDeLlavesInspectionsPage() {
  const session = await currentHousekeepingSession();
  if (!session.ok) return null;
  const repo = new HousekeepingRepository();
  const settings = new SettingsRepository();
  const date = defaultBoardDate();
  const [board] = await Promise.all([
    fetchRoomStateBoard(date),
  ]);
  const inspections = await repo.listInspections().catch(() => []);
  const flag = await settings.get(INSPECTION_REQUIRES_SIGNATURE_KEY).catch(() => null);
  const rows: InspectionDto[] = inspections.map((inspection) => ({
    id: inspection.id,
    roomId: inspection.roomId,
    assignmentId: inspection.assignmentId,
    inspectedBy: inspection.inspectedBy,
    inspectionType: inspection.inspectionType,
    result: inspection.result,
    observations: inspection.observations,
    signatureId: inspection.signatureId,
    createdAt: inspection.createdAt.toISOString(),
  }));

  return (
    <>
      <InspectionPanel
        rooms={board.rooms}
        inspections={rows}
        signatureRequired={requiresInspectionSignature(flag)}
        canInspect={canInspectAs(session.session.role)}
      />
    </>
  );
}
