"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAdminSession } from "@/components/admin/useAdminSession";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { PREVENTIVE_PERIODICITIES } from "@hotel/shared/domain";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttons";
import { MODAL_PRIMARY, MODAL_SECONDARY, ModalShell } from "@/components/ui/ModalShell";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";

interface Plan {
  id: string;
  code: string;
  name: string;
  equipment: string;
  roomNumber: number | null;
  periodicity: "WEEKLY" | "MONTHLY" | "QUARTERLY";
  active: boolean;
}
interface Task {
  id: string;
  planCode: string | null;
  planName: string | null;
  equipment: string | null;
  dueDate: string;
  overdue: boolean;
}

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/**
 * Mantenimiento preventivo (F4 · D-54) en Administración → Mantenimiento. Solo owner.
 *
 * Da de alta planes con su periodicidad y muestra las tareas **vencidas o de hoy** (el aviso que el
 * técnico ve en `/mantenimiento` y que el worker envía por correo). La ejecución y el cierre de las
 * tareas es del técnico; aquí se programa. El título, el gating por rol y el bloque de sesión
 * caducada los aporta `AdminPanel` (una sola fuente para las tres suites de administración).
 */
export function PreventiveAdmin() {
  const t = useTranslations("maintenance");
  const session = useAdminSession();
  const [plans, setPlans] = useState<readonly Plan[]>([]);
  const [dueTasks, setDueTasks] = useState<readonly Task[]>([]);
  const [form, setForm] = useState({ code: "", name: "", equipment: "", periodicity: "MONTHLY", firstDueDate: todayIso() });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const [plansRes, tasksRes] = await Promise.all([
        session.apiFetch("/api/admin/mantenimiento/plans").then((res) => res.json().catch(() => ({}))),
        session.apiFetch(`/api/mantenimiento/tasks?due=${todayIso()}`).then((res) => res.json().catch(() => ({}))),
      ]);
      setPlans((plansRes as { plans?: Plan[] }).plans ?? []);
      setDueTasks((tasksRes as { tasks?: Task[] }).tasks ?? []);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("loadError"));
    } finally {
      setLoading(false);
    }
  }, [session, t]);

  useEffect(() => {
    if (session.sessionUsername) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.sessionUsername]);

  // Los hooks van SIEMPRE antes del primer `return` (regla de React): si se llaman después del gate
  // de sesión, el render de «cargando» o «sin rol» no los ejecuta y el siguiente sí, y React aborta
  // con «Rendered more hooks than during the previous render». Movidos aquí al corregir el lint.
  /** Ficha flotante del alta de plan preventivo. */
  const [planOpen, setPlanOpen] = useState(false);
  const tCommon = useTranslations("common");

  if (session.isLoading) {
    return (
      <p role="status" aria-live="polite" className="text-ink-soft">
        {t("loading")}
      </p>
    );
  }

  const createPlan = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await session.apiFetch("/api/admin/mantenimiento/plans", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { message?: string }).message || t("planError"));
      setNotice(t("planCreated", { code: form.code.toUpperCase() }));
      setPlanOpen(false);
      setForm({ code: "", name: "", equipment: "", periodicity: "MONTHLY", firstDueDate: todayIso() });
      await load();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("planError"));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (plan: Plan): Promise<void> => {
    setError(null);
    setBusyPlanId(plan.id);
    try {
      const res = await session.apiFetch(`/api/admin/mantenimiento/plans/${plan.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ active: !plan.active }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { message?: string }).message || t("planError"));
      }
      await load();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("planError"));
    } finally {
      setBusyPlanId(null);
    }
  };

  const planColumns: ReadonlyArray<DataTableColumn<Plan>> = [
    { key: "code", header: t("planCode"), cell: (plan) => plan.code },
    { key: "name", header: t("planName"), cell: (plan) => plan.name },
    {
      key: "equipment",
      header: t("planEquipment"),
      cell: (plan) => `${plan.equipment}${plan.roomNumber ? ` · ${plan.roomNumber}` : ""}`,
    },
    { key: "periodicity", header: t("planPeriodicity"), cell: (plan) => t(`periodicity.${plan.periodicity}`) },
    {
      key: "active",
      header: t("planActive"),
      // El estado es lectura (badge informativo); la pausa/activación es una acción separada con
      // `aria-pressed`, para que quien usa lector de pantalla distinga qué es qué.
      cell: (plan) => (
        <span className="inline-flex items-center gap-2">
          <StatusBadge tone={plan.active ? "success" : "neutral"}>{plan.active ? t("active") : t("paused")}</StatusBadge>
          <button
            type="button"
            onClick={() => void toggle(plan)}
            aria-pressed={plan.active}
            disabled={busyPlanId === plan.id}
            data-testid={`plan-toggle-${plan.code}`}
            className={BTN_SECONDARY}
          >
            {plan.active ? t("pauseAction") : t("activateAction")}
          </button>
        </span>
      ),
    },
  ];

  return (
    <AdminPanel
      titleKey="preventiveAdminTitle"
      descriptionKey="preventiveAdminTagline"
      requiredRole="DEFAULT_ADMIN_ROLE"
    >
      <div className="flex flex-col gap-5">
        {dueTasks.length > 0 && (
          <div role="alert" data-testid="preventive-due" className="rounded-brand-lg border border-error/40 bg-error-bg px-4 py-3">
            <h2 className="text-small font-semibold text-ink">{t("dueWarning", { count: dueTasks.length })}</h2>
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-micro text-ink-soft">
              {dueTasks.map((task) => (
                <li key={task.id}>
                  {task.planName ?? task.planCode}: {task.dueDate}
                </li>
              ))}
            </ul>
          </div>
        )}

        {notice && (
          <p role="status" className="rounded-brand border border-success/40 bg-success-bg px-4 py-3 text-small text-success">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-brand-lg border border-error/40 bg-error-bg px-4 py-3 text-small text-ink">
            {error}
          </p>
        )}

        <section aria-labelledby="plans-title" className="flex flex-col gap-3">
          <h2 id="plans-title" className="font-display text-h3 font-semibold text-ink">
            {t("plansTitle")}
          </h2>
          {loading ? (
            <p role="status" className="text-ink-soft">{t("loading")}</p>
          ) : (
            <DataTable
              caption={t("plansCaption")}
              rows={plans}
              rowKey={(plan) => plan.id}
              emptyLabel={t("noPlans")}
              columns={planColumns}
            />
          )}
        </section>

        <section className="rounded-brand-lg border border-line bg-shell p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-h3 font-semibold text-ink">{t("newPlanTitle")}</h2>
            <button
              type="button"
              data-testid="preventive-open-plan"
              onClick={() => setPlanOpen(true)}
              className={BTN_PRIMARY}
            >
              {t("createPlan")}
            </button>
          </div>
        </section>

        {planOpen && (
          <ModalShell
            testId="preventive-plan-dialog"
            title={t("newPlanTitle")}
            subtitle={t("preventiveTagline")}
            closeLabel={tCommon("close")}
            onClose={() => setPlanOpen(false)}
            footerTestId="preventive-plan-footer"
            footer={
              <>
                <button type="button" onClick={() => setPlanOpen(false)} disabled={saving} className={MODAL_SECONDARY}>
                  {tCommon("cancel")}
                </button>
                <button type="submit" form="preventive-plan-form" disabled={saving} className={MODAL_PRIMARY}>
                  {t("createPlan")}
                </button>
              </>
            }
          >
            <form id="preventive-plan-form" onSubmit={createPlan} className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-small">
                <span className="font-medium text-ink">{t("planCode")}</span>
                <input
                  type="text"
                  required
                  disabled={saving}
                  value={form.code}
                  onChange={(event) => setForm({ ...form, code: event.target.value })}
                  className="min-h-touch w-32 rounded-brand-sm border border-line-strong bg-mist px-3"
                />
              </label>
              <label className="flex flex-col gap-1 text-small">
                <span className="font-medium text-ink">{t("planName")}</span>
                <input
                  type="text"
                  required
                  disabled={saving}
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  className="min-h-touch w-48 rounded-brand-sm border border-line-strong bg-mist px-3"
                />
              </label>
              <label className="flex flex-col gap-1 text-small">
                <span className="font-medium text-ink">{t("planEquipment")}</span>
                <input
                  type="text"
                  required
                  disabled={saving}
                  value={form.equipment}
                  onChange={(event) => setForm({ ...form, equipment: event.target.value })}
                  className="min-h-touch w-48 rounded-brand-sm border border-line-strong bg-mist px-3"
                />
              </label>
              <label className="flex flex-col gap-1 text-small">
                <span className="font-medium text-ink">{t("planPeriodicity")}</span>
                <select
                  value={form.periodicity}
                  disabled={saving}
                  onChange={(event) => setForm({ ...form, periodicity: event.target.value })}
                  className="min-h-touch rounded-brand-sm border border-line-strong bg-mist px-3"
                >
                  {PREVENTIVE_PERIODICITIES.map((option) => (
                    <option key={option} value={option}>{t(`periodicity.${option}`)}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-small">
                <span className="font-medium text-ink">{t("firstDueDate")}</span>
                <input
                  type="date"
                  required
                  disabled={saving}
                  value={form.firstDueDate}
                  onChange={(event) => setForm({ ...form, firstDueDate: event.target.value })}
                  className="min-h-touch rounded-brand-sm border border-line-strong bg-mist px-3"
                />
              </label>
            </form>
          </ModalShell>
        )}
      </div>
    </AdminPanel>
  );
}

