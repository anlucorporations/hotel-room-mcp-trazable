import { defaultBoardDate } from "@/lib/housekeeping-board";
import { currentHousekeepingSession, canReportIncidentsAs } from "@/lib/housekeeping-suite/session";
import { fetchRoomStateBoard } from "@/lib/housekeeping-state";
import { RoomStateBoard } from "@/components/housekeeping/RoomStateBoard";
import { ReportIncidentFromHousekeeping } from "@/components/housekeeping/ReportIncidentFromHousekeeping";

export const dynamic = "force-dynamic";

/** Dashboard de la **Suite Ama de llaves** (F6 · T6.1/T6.2): tablero operativo en vivo y reporte. */
export default async function AmaDeLlavesPage() {
  const session = await currentHousekeepingSession();
  if (!session.ok) return null;
  const date = defaultBoardDate();
  const [board] = await Promise.all([
    fetchRoomStateBoard(date),
  ]);
  return (
    <>
      <RoomStateBoard initial={board} />
      <ReportIncidentFromHousekeeping rooms={board.rooms} canReport={canReportIncidentsAs(session.session.role)} />
    </>
  );
}
