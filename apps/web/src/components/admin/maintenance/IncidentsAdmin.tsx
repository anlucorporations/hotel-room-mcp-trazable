"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAdminSession } from "@/components/admin/useAdminSession";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { DataTable } from "@/components/ui/DataTable";
import { MAINTENANCE_STATUSES } from "@hotel/shared/domain";

interface Incident {
  id: string;
  roomNumber: number | null;
  kind: string;
  description: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH";
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CANCELLED";
  blocksSale: boolean;
  reportedBy: string;
  assignedTo: string | null;
  resolvedBy: string | null;
}

/**
 * Supervisión de incidencias (F4 · D-52/D-53) en Administración → Mantenimiento. Solo owner.
 *
 * Es la vista de lectura para el responsable: qué está abierto, qué bloquea venta y qué se resolvió.
 * El técnico trabaja en `/mantenimiento`.
 */
export function IncidentsAdmin() {
  const t = useTranslations("maintenance");
  const session = useAdminSession();
  const [incidents, setIncidents] = useState<readonly Incident[]>([]);
  const [status, setStatus] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const query = status ? `?status=${encodeURIComponent(status)}` : "";
      const res = await session.apiFetch(`/api/admin/mantenimiento/incidents${query}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { message?: string }).message || t("loadError"));
      setIncidents((data as { incidents?: Incident[] }).incidents ?? []);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("loadError"));
    } finally {
      setLoading(false);
    }
  }, [session, t, status]);

  useEffect(() => {
    if (session.sessionUsername) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.sessionUsername, status]);

  if (session.isLoading) {
    return (
      <p role="status" aria-live="polite" className="text-ink-soft">
        {t("loading")}
      </p>
    );
  }

  const PRIORITY_TONE = { LOW: "neutral", MEDIUM: "warning", HIGH: "error" } as const;
  const STATUS_TONE = { OPEN: "warning", IN_PROGRESS: "info", RESOLVED: "success", CANCELLED: "neutral" } as const;

  return (
    <AdminPanel
      titleKey="incidentsAdminTitle"
      descriptionKey="incidentsAdminTagline"
      requiredRole="DEFAULT_ADMIN_ROLE"
    >
      <div className="flex flex-col gap-4">
      <label className="flex items-center gap-2 text-small">
        <span className="font-medium text-ink">{t("filterStatus")}</span>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          data-testid="incidents-status"
          className="min-h-touch rounded-brand-sm border border-line-strong bg-mist px-3"
        >
          <option value="">{t("filterAll")}</option>
          {MAINTENANCE_STATUSES.map((option) => (
            <option key={option} value={option}>
              {t(`status.${option}`)}
            </option>
          ))}
        </select>
      </label>

      {error && (
        <p role="alert" className="rounded-brand-lg border border-error/40 bg-error-bg px-4 py-3 text-small text-ink">
          {error}
        </p>
      )}

      {loading ? (
        <p role="status" className="text-ink-soft">
          {t("loading")}
        </p>
      ) : incidents.length === 0 ? (
        <p className="text-small text-ink-soft">{t("noIncidents")}</p>
      ) : (
        <DataTable
          caption={t("incidentsCaption")}
          density="compact"
          stickyHeader
          rows={incidents}
          rowKey={(incident) => incident.id}
          emptyLabel={t("noIncidents")}
          columns={[
            { key: "room", header: t("room"), cell: (incident) => incident.roomNumber ?? "—" },
            { key: "kind", header: t("reportKind"), cell: (incident) => t(`kind.${incident.kind}` as "kind.OTROS") },
            {
              key: "priority",
              header: t("reportPriority"),
              cell: (incident) => (
                <StatusBadge tone={PRIORITY_TONE[incident.priority]}>{t(`priority.${incident.priority}`)}</StatusBadge>
              ),
            },
            {
              key: "status",
              header: t("reportStatus"),
              cell: (incident) => <StatusBadge tone={STATUS_TONE[incident.status]}>{t(`status.${incident.status}`)}</StatusBadge>,
            },
            { key: "blocks", header: t("blocksSale"), cell: (incident) => (incident.blocksSale ? t("yes") : t("no")) },
            {
              key: "assigned",
              header: t("assignedColumn"),
              cell: (incident) => incident.assignedTo ?? incident.resolvedBy ?? "—",
            },
          ]}
        />
      )}
      </div>
    </AdminPanel>
  );
}
