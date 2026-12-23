"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { MAINTENANCE_KINDS, MAINTENANCE_PRIORITIES } from "@hotel/shared/domain";
import { fieldErrors as mapFieldErrors, incidentSchema, validateWith } from "@/lib/validation";
import { useNotifications } from "@/components/ui/Notification";

interface RoomOption {
  id: string;
  roomNumber: number;
  roomType: string;
}

/**
 * Formulario **no flotante** para reportar una avería (F4 · D-52; propuesta de layouts §3.3.4).
 *
 * Lo usan recepción y limpieza: eligen habitación, tipo y prioridad, y dejan una descripción. La
 * incidencia nace `OPEN` y, salvo que se desmarque, **retira la habitación de la venta** hasta que el
 * técnico la resuelva (D-53). El propio formulario carga las habitaciones reportables; es reutilizable
 * desde cualquier pantalla que reciba un `apiFetch` de sesión.
 *
 * La estructura sigue el contrato común Título / Cuerpo / Botones (Limpiar, Cancelar, Aceptar) y la
 * validación de cliente usa el esquema Zod isomorfo `incidentSchema` (reexpuesto por
 * `@/lib/validation`). El servidor sigue siendo la autoridad final.
 */
export function ReportIncidentPanel({
  apiFetch,
}: {
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}) {
  const t = useTranslations("maintenance");
  const tCommon = useTranslations("common");
  const { notify } = useNotifications();
  const [rooms, setRooms] = useState<readonly RoomOption[]>([]);
  const [roomId, setRoomId] = useState("");
  const [kind, setKind] = useState<string>(MAINTENANCE_KINDS[0]);
  const [priority, setPriority] = useState<string>("MEDIUM");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch("/api/mantenimiento/rooms")
      .then((res) => res.json().catch(() => ({})))
      .then((data: { rooms?: RoomOption[] }) => {
        if (!active) return;
        const list = data.rooms ?? [];
        setRooms(list);
        if (list.length > 0) setRoomId((current) => current || list[0]!.id);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const validationErrors = (): Record<string, string> => {
    const result = validateWith(incidentSchema, { roomId, kind, priority, description: description.trim() });
    return result.ok ? {} : mapFieldErrors(result.issues);
  };

  const reset = (): void => {
    setRoomId(rooms[0]?.id ?? "");
    setKind(MAINTENANCE_KINDS[0]);
    setPriority("MEDIUM");
    setDescription("");
    setError(null);
    setErrors({});
  };

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    const errors = validationErrors();
    setErrors(errors);
    if (Object.keys(errors).length > 0) {
      const first = Object.values(errors)[0] ?? t("reportError");
      setError(first);
      notify({ type: "error", title: t("reportError"), message: first });
      return;
    }
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const res = await apiFetch("/api/mantenimiento/incidents", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roomId, kind, priority, description: description.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { message?: string }).message || t("reportError"));
      setDescription("");
      const doneText = t("reportDone", { room: rooms.find((room) => room.id === roomId)?.roomNumber ?? "" });
      setDone(doneText);
      notify({ type: "success", title: t("reportTitle"), message: doneText });
      setOpen(false);
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : t("reportError");
      setError(message);
      notify({ type: "error", title: t("reportError"), message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="report-incident-title" className="rounded-brand-lg border border-line bg-shell p-4">
      <h2 id="report-incident-title" className="font-display text-h3 font-semibold text-ink">
        {t("reportTitle")}
      </h2>
      <p className="mt-1 text-small text-ink-soft">{t("reportHint")}</p>
      <div className="mt-3">
        <button
          type="button"
          data-testid="report-open"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="report-incident-form-card"
          className="btn btn-brand min-h-touch rounded-pill bg-azure px-4 text-small font-semibold text-shell"
        >
          {t("reportSubmit")}
        </button>
      </div>
      {done && (
        <p role="status" className="mt-2 text-small text-success">
          {done}
        </p>
      )}
      {error && (
        <p role="alert" data-testid="error-banner" className="rounded-brand border border-error/40 bg-error-bg px-3 py-2 text-small text-error">
          {error}
        </p>
      )}

      {open && (
        <div id="report-incident-form-card" className="ops-form-card mt-3" data-testid="report-incident-dialog">
          <header className="ops-form-header">
            <h2 className="font-display text-h3 font-semibold text-ink">{t("reportTitle")}</h2>
            <p className="mt-1 text-small text-ink-soft">{t("reportHint")}</p>
          </header>
          <div className="ops-form-body">
            <form id="report-incident-form" onSubmit={submit} className="row g-3">
              <div className="col-12 col-md-4">
                <label htmlFor="report-room" className="form-label">
                  {t("reportRoom")}
                </label>
                <select
                  id="report-room"
                  value={roomId}
                  onChange={(event) => setRoomId(event.target.value)}
                  onBlur={() => setErrors(validationErrors())}
                  data-testid="report-room"
                  aria-invalid={errors.roomId ? true : undefined}
                  className="form-select min-h-touch rounded-brand-sm border border-line-strong bg-mist px-3"
                >
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.roomNumber} · {room.roomType}
                    </option>
                  ))}
                </select>
                {errors.roomId ? <div className="invalid-feedback d-block">{errors.roomId}</div> : null}
              </div>
              <div className="col-12 col-md-4">
                <label htmlFor="report-kind" className="form-label">
                  {t("reportKind")}
                </label>
                <select
                  id="report-kind"
                  value={kind}
                  onChange={(event) => setKind(event.target.value)}
                  data-testid="report-kind"
                  className="form-select min-h-touch rounded-brand-sm border border-line-strong bg-mist px-3"
                >
                  {MAINTENANCE_KINDS.map((option) => (
                    <option key={option} value={option}>
                      {t(`kind.${option}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-4">
                <label htmlFor="report-priority" className="form-label">
                  {t("reportPriority")}
                </label>
                <select
                  id="report-priority"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                  className="form-select min-h-touch rounded-brand-sm border border-line-strong bg-mist px-3"
                >
                  {MAINTENANCE_PRIORITIES.map((option) => (
                    <option key={option} value={option}>
                      {t(`priority.${option}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12">
                <label htmlFor="report-description" className="form-label">
                  {t("reportDescription")}
                </label>
                <input
                  id="report-description"
                  type="text"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  onBlur={() => setErrors(validationErrors())}
                  data-testid="report-description"
                  aria-invalid={errors.description ? true : undefined}
                  className="form-control min-h-touch rounded-brand-sm border border-line-strong bg-mist px-3"
                />
                {errors.description ? (
                  <div className="invalid-feedback d-block">{errors.description}</div>
                ) : null}
              </div>
            </form>
          </div>
          <footer data-testid="report-incident-footer" className="ops-form-footer">
            <button type="button" onClick={reset} disabled={busy} className="btn btn-outline-secondary">
              {tCommon("clear")}
            </button>
            <button type="button" onClick={() => setOpen(false)} disabled={busy} className="btn btn-outline-secondary">
              {tCommon("cancel")}
            </button>
            <button
              type="submit"
              form="report-incident-form"
              disabled={busy || !roomId}
              className="btn btn-brand"
            >
              {busy ? tCommon("processing") : tCommon("confirm")}
            </button>
          </footer>
        </div>
      )}
    </section>
  );
}
