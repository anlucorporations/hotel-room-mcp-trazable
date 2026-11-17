import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { currentMaintenanceSession } from "@/lib/mantenimiento/session";
import { MaintenanceRepository, type MaintenanceStatus } from "@hotel/shared";
import { IncidentList } from "@/components/maintenance/IncidentList";
import type { IncidentDto } from "@/lib/mantenimiento/types";

export const dynamic = "force-dynamic";

const STATUSES: readonly MaintenanceStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED", "CANCELLED"];

/** Incidencias de la suite (F4 · T4.1), con filtro por estado en la URL. */
export default async function MaintenanceIncidentsPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string }>;
}) {
  // Defensa en profundidad (M7 · H1): el payload RSC de la página no debe generarse sin sesión.
  const session = await currentMaintenanceSession();
  if (!session.ok) return null;
  const t = await getTranslations("maintenance");
  const params = (await searchParams) ?? {};
  const status = STATUSES.includes(params.status as MaintenanceStatus)
    ? (params.status as MaintenanceStatus)
    : undefined;
  const repo = new MaintenanceRepository();
  const incidents = await repo.listIncidents(status ? { status } : {}).catch(() => []);

  const rows: IncidentDto[] = incidents.map((incident) => ({
    id: incident.id,
    roomId: incident.roomId,
    roomNumber: incident.roomNumber,
    kind: incident.kind,
    description: incident.description,
    priority: incident.priority,
    status: incident.status,
    blocksSale: incident.blocksSale,
    reportedBy: incident.reportedBy,
    assignedTo: incident.assignedTo,
    createdAt: incident.createdAt.toISOString(),
    resolvedAt: incident.resolvedAt?.toISOString() ?? null,
    resolvedBy: incident.resolvedBy,
  }));

  // Claves literales (no dinámicas): el guardián de i18n parsea la fuente y exige claves estáticas.
  const statusLabels: Record<MaintenanceStatus, string> = {
    OPEN: t("status.OPEN"),
    IN_PROGRESS: t("status.IN_PROGRESS"),
    RESOLVED: t("status.RESOLVED"),
    CANCELLED: t("status.CANCELLED"),
  };

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h2 font-semibold tracking-tight text-ink">{t("incidentsTitle")}</h1>
        <p className="text-body text-ink-soft">{t("incidentsTagline")}</p>
      </header>
      {/* Filtro por estado (hallazgo CRITICAL del informe auditoria_ui_suites_adminlte.md §3.2):
          la URL ya soportaba `?status=` pero no existía control de UI. Enlaces server-rendered:
          el activo se marca con `aria-current="page"` + resaltado, y «Todas» devuelve al listado
          completo. Los estados usan las claves `status.*` ya existentes. */}
      <nav aria-label={t("incidentsTitle")} data-testid="incident-status-filter" className="flex flex-wrap gap-2">
        {([undefined, ...STATUSES] as const).map((option) => {
          const active = option === status;
          const href = option ? `/mantenimiento/incidencias?status=${option}` : "/mantenimiento/incidencias";
          return (
            <Link
              key={option ?? "all"}
              href={href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "min-h-touch rounded-pill border border-transparent bg-navy px-4 text-small font-semibold text-shell transition-colors hover:bg-navy-soft"
                  : "min-h-touch rounded-pill border border-line px-4 text-small font-medium text-ink transition-colors hover:bg-mist-2 focus-visible:outline-2 focus-visible:outline-azure"
              }
            >
              {option ? statusLabels[option] : t("filterAll")}
            </Link>
          );
        })}
      </nav>
      <IncidentList incidents={rows} canManage />
    </>
  );
}
