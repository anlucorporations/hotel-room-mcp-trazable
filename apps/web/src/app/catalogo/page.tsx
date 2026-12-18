import { getTranslations } from "next-intl/server";
import { BookingBar } from "@/components/booking/BookingBar";
import { CatalogClient } from "@/components/CatalogClient";
import { DegradedState } from "@/components/DegradedState";
import { PublicShell } from "@/components/layout/PublicShell";
import {
  buildCatalogHref,
  describeCatalogSearch,
  isEmptyCatalogSearch,
  parseCatalogSearch,
  type RawSearchParams,
} from "@/lib/catalog-search";
import { fetchCatalog, fetchContractPaused } from "@/lib/nights";

// Lectura por RPC en cada request (la caché vive en TanStack en cliente, ADR-09).
export const dynamic = "force-dynamic";

/**
 * Catálogo de noches de la suite pública (F6 · D-31).
 *
 * Hasta F6 el catálogo vivía en `/`; la suite pública pasa a tener su **home one-page** en `/` y el
 * catálogo se sirve aquí, en `/catalogo`, con la misma parrilla, filtros y compra de siempre.
 *
 * **Incremento v4**: la página acepta el filtro en la URL (`?tipo=&desde=&hasta=&buscar=`). Es el
 * destino que usa el asistente para *mostrar en la página* el resultado de una consulta como «todas
 * las habitaciones sencillas»: la parrilla aparece ya filtrada y con un aviso que explica de dónde
 * viene el filtro y cómo quitarlo.
 */
export default async function CatalogPage({
  searchParams,
}: {
  searchParams?: RawSearchParams;
}) {
  const t = await getTranslations("catalog");
  const tRoom = await getTranslations("roomType");
  const search = parseCatalogSearch(searchParams);
  const filtered = !isEmptyCatalogSearch(search);
  // Clave de remontaje de la parrilla: al cambiar la búsqueda, el estado local nace del filtro nuevo.
  const searchKey = buildCatalogHref(search);
  // Texto legible del filtro («Simple · del 2026-06-01 al 2026-06-30 · habitación 12»), compuesto
  // con las traducciones del catálogo y de los tipos de habitación (nada hardcodeado).
  const filtersSummary = describeCatalogSearch(search)
    .map((part) => {
      if (part.kind === "type") return tRoom(part.value);
      if (part.kind === "room") return t("room", { room: part.value });
      const [from, to] = part.value.split("|");
      return t("assistantNoticeDates", { from: from || "…", to: to || "…" });
    })
    .join(" · ");

  // Las dos lecturas van en paralelo pero se resuelven por separado (M7 · H9): si fallara la pausa
  // dentro del mismo `Promise.all`, el catálogo entero caería a estado degradado y el tercer estado
  // del aviso («no se pudo comprobar») sería inalcanzable.
  const [catalogResult, pausedResult] = await Promise.allSettled([
    fetchCatalog(),
    fetchContractPaused(),
  ]);
  const catalog = catalogResult.status === "fulfilled" ? catalogResult.value : null;
  const nights = catalog?.nights ?? null;
  // F9: cuántas noches se retiraron por estar ya vendidas. Sirve para decirlo con honestidad en
  // lugar de dejar que un índice desfasado se parezca a un hotel lleno.
  const hiddenSoldCount = catalog?.hiddenSoldCount ?? 0;
  const paused: boolean | null = pausedResult.status === "fulfilled" ? pausedResult.value : null;

  return (
    <PublicShell>
      <header className="mx-auto w-full max-w-7xl px-5 pt-16 tablet:px-8 tablet:pt-24">
        <h1 className="max-w-[20ch] text-balance font-display text-h1 font-semibold tracking-tight">{t("pageTitle")}</h1>
        <p className="mt-4 max-w-prose text-body-lg text-ink-soft">{t("pageTagline")}</p>
      </header>
      {/* Barra de reserva (Fase C.2): el catálogo es la pantalla de decisión, así que la
          disponibilidad se consulta sin volver a la home. */}
      <div className="mx-auto w-full max-w-7xl px-5 pt-8 tablet:px-8">
        <BookingBar variant="inline" />
      </div>
      {filtered && (
        // Trazabilidad de la consulta del asistente: qué filtro se está aplicando y cómo ver todo.
        // Se muestra también si el catálogo no pudo leerse: el filtro pedido sigue siendo cierto.
        <p
          data-testid="catalog-assistant-notice"
          role="status"
          className="mx-auto mt-6 flex w-full max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 rounded-brand-lg border border-azure/40 bg-info-bg px-5 py-3 text-small text-ink"
        >
          <span>{t("assistantNotice", { filters: filtersSummary })}</span>
          {/* Enlace nativo (no `next/link`): el catálogo es force-dynamic y, al pulsar «quitar
              filtros», una transición de cliente sobre la misma ruta podía perderse y dejar los
              filtros en la URL. La navegación completa garantiza el estado limpio. */}
          <a href="/catalogo" className="font-semibold text-azure underline">
            {t("clearFilters")}
          </a>
        </p>
      )}
      {nights === null ? (
        <div className="mx-auto w-full max-w-7xl px-5 py-12 tablet:px-8">
          <DegradedState />
        </div>
      ) : (
        <>
          {hiddenSoldCount > 0 && (
            // Aviso de sincronización, no de error: lo que se oculta es lo que la cadena ya vendió.
            <p
              data-testid="catalog-sync-notice"
              role="status"
              className="mx-auto mt-6 w-full max-w-7xl rounded-brand-lg border border-info/40 bg-info-bg px-5 py-3 text-small text-info"
            >
              {t("syncingNotice", { count: hiddenSoldCount })}
            </p>
          )}
          {/* `key`: al cambiar el filtro de la URL (misma ruta), la parrilla se remonta con el nuevo
              estado inicial en lugar de conservar el anterior. */}
          <CatalogClient key={searchKey} nights={nights} paused={paused} initialSearch={search} />
        </>
      )}
    </PublicShell>
  );
}
