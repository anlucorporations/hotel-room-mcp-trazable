"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAdminSession } from "@/components/admin/useAdminSession";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { BTN_PRIMARY } from "@/components/ui/buttons";
import { MODAL_PRIMARY, MODAL_SECONDARY, ModalShell } from "@/components/ui/ModalShell";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";

interface SupplyItem {
  id: string;
  code: string;
  nameEs: string;
  nameEn: string | null;
  unit: string;
  stockQty: number;
  thresholdQty: number;
}

/**
 * Panel de **Lencería** (F3 · D-51, D-64): existencias, umbral crítico y reposición.
 *
 * Es donde el responsable ve la **alerta de stock bajo** y repone. Solo owner. La alerta también se
 * envía por correo desde la API cuando limpiar una habitación deja un artículo bajo umbral (D-64).
 * El título, el gating por rol y el bloque de sesión caducada los aporta `AdminPanel`.
 */
export function SuppliesAdmin() {
  const t = useTranslations("supplies");
  const session = useAdminSession();

  const [items, setItems] = useState<readonly SupplyItem[]>([]);
  const [lowStock, setLowStock] = useState<readonly SupplyItem[]>([]);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await session.apiFetch("/api/admin/housekeeping/supplies");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { message?: string }).message || t("loadError"));
      setItems(((data as { items?: SupplyItem[] }).items ?? []) as readonly SupplyItem[]);
      setLowStock(((data as { lowStock?: SupplyItem[] }).lowStock ?? []) as readonly SupplyItem[]);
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
  /** Ficha flotante de reposición del artículo elegido. */
  const [restockItem, setRestockItem] = useState<SupplyItem | null>(null);
  const tCommon = useTranslations("common");

  if (session.isLoading) {
    return (
      <p role="status" aria-live="polite" className="text-ink-soft">
        {t("loading")}
      </p>
    );
  }

  const restock = async (item: SupplyItem): Promise<void> => {
    const quantity = Number(quantities[item.id] ?? "");
    if (!Number.isFinite(quantity) || quantity <= 0) return;
    setNotice(null);
    setError(null);
    setSaving(true);
    try {
      const res = await session.apiFetch("/api/admin/housekeeping/supplies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ itemId: item.id, quantity }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { message?: string }).message || t("restockError"));
      setQuantities((current) => ({ ...current, [item.id]: "" }));
      setNotice(t("restockDone", { code: item.code }));
      setRestockItem(null);
      await load();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("restockError"));
    } finally {
      setSaving(false);
    }
  };

  const columns: ReadonlyArray<DataTableColumn<SupplyItem>> = [
    {
      key: "item",
      header: t("item"),
      cell: (item) => (
        <span className="inline-flex items-center gap-2">
          {item.nameEs}
          {item.thresholdQty > 0 && item.stockQty <= item.thresholdQty && (
            <StatusBadge tone="warning">{t("low")}</StatusBadge>
          )}
        </span>
      ),
    },
    { key: "stock", header: t("stock"), cell: (item) => `${item.stockQty} ${item.unit}` },
    { key: "threshold", header: t("threshold"), cell: (item) => item.thresholdQty },
    {
      key: "restock",
      header: t("restock"),
      cell: (item) => (
        <button
          type="button"
          data-testid={`supply-open-restock-${item.code}`}
          onClick={() => setRestockItem(item)}
          className={BTN_PRIMARY}
        >
          {t("restockAction")}
        </button>
      ),
    },
  ];

  return (
    <AdminPanel
      titleKey="suppliesAdminTitle"
      descriptionKey="suppliesAdminTagline"
      requiredRole="DEFAULT_ADMIN_ROLE"
    >
      <div className="flex flex-col gap-5">
        {lowStock.length > 0 && (
          <div role="alert" data-testid="supplies-low-stock" className="rounded-brand-lg border border-error/40 bg-error-bg px-4 py-3">
            <h2 className="text-small font-semibold text-ink">{t("lowStockTitle")}</h2>
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-micro text-ink-soft">
              {lowStock.map((item) => (
                <li key={item.id}>
                  {item.nameEs}: {item.stockQty} {item.unit} ({t("threshold")} {item.thresholdQty})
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

        {loading ? (
          <p role="status" className="text-ink-soft">
            {t("loading")}
          </p>
        ) : (
          <DataTable caption={t("tableCaption")} rows={items} rowKey={(item) => item.id} emptyLabel={t("noItems")} columns={columns} />
        )}

        {restockItem && (
          <ModalShell
            testId="supply-restock-dialog"
            title={t("restockAction")}
            subtitle={t("restockFor", { item: restockItem.nameEs })}
            closeLabel={tCommon("close")}
            onClose={() => setRestockItem(null)}
            panelClassName="max-w-md"
            footerTestId="supply-restock-footer"
            footer={
              <>
                <button type="button" onClick={() => setRestockItem(null)} disabled={saving} className={MODAL_SECONDARY}>
                  {tCommon("cancel")}
                </button>
                <button
                  type="button"
                  data-testid="supply-restock-confirm"
                  onClick={() => void restock(restockItem)}
                  disabled={saving}
                  className={MODAL_PRIMARY}
                >
                  {t("restockAction")}
                </button>
              </>
            }
          >
            <label className="flex flex-col gap-1 text-small text-ink">
              {t("restockFor", { item: restockItem.nameEs })}
              <input
                type="number"
                min={1}
                autoFocus
                disabled={saving}
                value={quantities[restockItem.id] ?? ""}
                onChange={(event) => setQuantities((current) => ({ ...current, [restockItem.id]: event.target.value }))}
                className="min-h-touch w-32 rounded-brand-sm border border-line-strong bg-mist px-3"
              />
            </label>
          </ModalShell>
        )}
      </div>
    </AdminPanel>
  );
}
