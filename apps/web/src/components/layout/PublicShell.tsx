import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AssistantDock, AssistantUiProvider } from "@/components/assistant/AssistantDock";
import { OperativoLayout } from "./OperativoLayout";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { SkipLink } from "./SkipLink";

/**
 * Plantilla pública (PublicLayout, docs/SRS.md §7): skip-link de accesibilidad +
 * cabecera fija + `<main id="contenido">` + pie fijo, reconstruida sobre Bootstrap 5.3
 * (propuesta de layouts §3.1). Envuelve todas las vistas públicas.
 *
 * `variant="operativo"` delega en `OperativoLayout` (cabecera fija con marca, barra de
 * actividades opcional y menú de usuario; pie fijo común), conservando el nombre `PublicShell`
 * que exigen los guardianes de las suites de personal.
 */
export function PublicShell({
  children,
  variant = "public",
  nav,
}: {
  children: ReactNode;
  variant?: "public" | "operativo";
  nav?: ReactNode;
}) {
  const t = useTranslations("shell");

  return (
    <AssistantUiProvider>
      {variant === "operativo" ? (
        <OperativoLayout nav={nav}>
          {children}
          <AssistantDock />
        </OperativoLayout>
      ) : (
        <div className="public-shell d-flex flex-column min-vh-100">
          <SkipLink target="#contenido" label={t("skipToContent")} />
          <SiteHeader />
          <main
            id="contenido"
            tabIndex={-1}
            className="public-main flex-grow-1 outline-none"
          >
            {children}
          </main>
          <SiteFooter />
          <AssistantDock />
        </div>
      )}
    </AssistantUiProvider>
  );
}
