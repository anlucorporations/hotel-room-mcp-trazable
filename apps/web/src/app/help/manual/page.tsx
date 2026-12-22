import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PublicShell } from "@/components/layout/PublicShell";
import { MANUALS, type ManualDoc } from "@/lib/help/manuals.generated";
import { prefixInlineHtml, withPublicPath } from "@/lib/public-path";
import styles from "../manual.module.css";

/**
 * Sección de Ayuda del hotel — punto de entrada `/help/manual`.
 *
 * Índice navegable de todos los manuales del sistema (temas → secciones → sub-secciones),
 * con las imágenes de cada manual ya embebidas en su HTML y descarga de PDF.
 *
 * Los datos y los PDF vienen del mismo lugar que `/ayuda`: `docs/Manuales/**` y
 * `apps/web/scripts/build-manuals.mjs` generan `manuals.generated.ts` y las copias públicas
 * en `apps/web/public/manual/`. Aquí solo se añade otra ruta de acceso al mismo contenido;
 * no se toca ni se duplica texto de `/ayuda`.
 */

/** Tarjeta de un manual: enlace de lectura, cita inicial e infografía, y descarga del PDF. */
function ManualCard({
  manual,
  read,
  downloadPdf,
}: {
  readonly manual: ManualDoc;
  readonly read: string;
  readonly downloadPdf: string;
}) {
  return (
    <li className="flex">
      <article className="flex w-full flex-col gap-3 rounded-brand border border-line bg-shell p-5 shadow-sm">
        <h3 className="font-display text-h3 font-semibold leading-snug">
          <Link href={`/help/manual/${manual.slug}`} className="transition-colors hover:text-azure">
            {manual.title}
          </Link>
        </h3>
        <div
          className={`${styles.manual} text-small`}
          dangerouslySetInnerHTML={{ __html: prefixInlineHtml(manual.lead) }}
        />
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
          <Link
            href={`/help/manual/${manual.slug}`}
            className="text-small font-semibold text-azure-deep underline transition-colors hover:text-coral-text"
          >
            {read}
          </Link>
          <a
            href={withPublicPath(manual.pdf)}
            download
            className="text-small font-medium text-ink-soft underline transition-colors hover:text-ink"
          >
            {downloadPdf}
          </a>
        </div>
      </article>
    </li>
  );
}

/** Grupo de manuales con su título de sección. */
function GrupoManuales({
  title,
  tagline,
  manuals,
  read,
  downloadPdf,
}: {
  readonly title: string;
  readonly tagline: string;
  readonly manuals: readonly ManualDoc[];
  readonly read: string;
  readonly downloadPdf: string;
}) {
  if (manuals.length === 0) return null;
  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="font-display text-h3 font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-small text-ink-soft">{tagline}</p>
      </div>
      <nav aria-label={title}>
        <ul className="grid gap-5 tablet:grid-cols-3">
          {manuals.map((manual) => (
            <ManualCard
              key={manual.slug}
              manual={manual}
              read={read}
              downloadPdf={downloadPdf}
            />
          ))}
        </ul>
      </nav>
    </section>
  );
}

/** Casos de uso agrupados por bloque de iniciación, conservando el orden de `MANUALS`. */
function CasosPorBloque({
  manuals,
  read,
  downloadPdf,
}: {
  readonly manuals: readonly ManualDoc[];
  readonly read: string;
  readonly downloadPdf: string;
}) {
  const bloques: Array<{ block: string; manuals: ManualDoc[] }> = [];
  for (const manual of manuals) {
    const block = manual.block ?? "";
    const last = bloques[bloques.length - 1];
    if (last && last.block === block) last.manuals.push(manual);
    else bloques.push({ block, manuals: [manual] });
  }

  return (
    <section className="flex flex-col gap-8">
      <div>
        <h2 className="font-display text-h3 font-semibold tracking-tight">
          {"Manuales por caso de uso"}
        </h2>
        <p className="mt-1 text-small text-ink-soft">
          Los 32 casos de uso, en el mismo orden en que se pone en marcha el sistema.
        </p>
      </div>

      <figure className="overflow-hidden rounded-brand border border-line bg-mist-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG de manual servido estático */}
        <img
          src={withPublicPath("/manual/imagenes/doc-mapa-iniciacion-sistema.svg")}
          alt="Mapa de la iniciación del sistema: nueve bloques y sus 32 casos de uso"
          className="h-auto w-full"
        />
      </figure>

      {bloques.map((group) => (
        <div key={group.block} className="flex flex-col gap-4">
          <h3 className="font-display text-h4 font-semibold tracking-tight text-azure-deep">
            {group.block}
          </h3>
          <nav aria-label={group.block}>
            <ul className="grid gap-5 tablet:grid-cols-2 desktop:grid-cols-3">
              {group.manuals.map((manual) => (
                <ManualCard
                  key={manual.slug}
                  manual={manual}
                  read={read}
                  downloadPdf={downloadPdf}
                />
              ))}
            </ul>
          </nav>
        </div>
      ))}
    </section>
  );
}

/** Pantallazos reales de la aplicación (docs/imagenes/capturas, servidos desde /manual/imagenes). */
const CAPTURAS: Array<{ src: string; alt: string; pie: string }> = [
  {
    src: "/manual/imagenes/hotel-admin.png",
    alt: "Pantalla de acceso del back-office",
    pie: "Back-office: acceso con usuario, contraseña y código TOTP (doble factor).",
  },
  {
    src: "/manual/imagenes/hotel-admin-paso1.png",
    alt: "Panel de administración del hotel",
    pie: "Panel de administración: menú de gestión del hotel.",
  },
  {
    src: "/manual/imagenes/hotel-catalogo.png",
    alt: "Catálogo de habitaciones",
    pie: "Catálogo de habitaciones y noches disponibles para comprar.",
  },
  {
    src: "/manual/imagenes/hotel-salud.png",
    alt: "Salud del sistema",
    pie: 'Salud del sistema: {"status":"ok","service":"web","version":"v0.1.3"}.',
  },
];

export default async function HelpManualPage() {
  const t = await getTranslations("help");

  const general = MANUALS.filter((manual) => manual.group === "general");
  const casos = MANUALS.filter((manual) => manual.group === "casos-de-uso");
  const suites = MANUALS.filter((manual) => manual.group === "suites-vnext");
  const despliegue = MANUALS.filter((manual) => manual.group === "despliegue");

  return (
    <PublicShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-5 py-10">
        <header>
          <h1 className="font-display text-h2 font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-body text-ink-soft">{t("tagline")}</p>
        </header>

        <p className="rounded-brand border border-line bg-mist-2 px-4 py-3 text-small text-ink-soft">
          {t("testNetworkNote")} {t("spanishOnly")}
        </p>

        <GrupoManuales
          title={t("generalTitle")}
          tagline={t("generalTagline")}
          manuals={general}
          read={t("read")}
          downloadPdf={t("downloadPdf")}
        />
        <GrupoManuales
          title={t("deployTitle")}
          tagline={t("deployTagline")}
          manuals={despliegue}
          read={t("read")}
          downloadPdf={t("downloadPdf")}
        />
        <GrupoManuales
          title={t("suitesTitle")}
          tagline={t("suitesTagline")}
          manuals={suites}
          read={t("read")}
          downloadPdf={t("downloadPdf")}
        />
        <CasosPorBloque manuals={casos} read={t("read")} downloadPdf={t("downloadPdf")} />

        <section className="flex flex-col gap-5">
          <div>
            <h2 className="font-display text-h3 font-semibold tracking-tight">
              Capturas de la aplicación
            </h2>
            <p className="mt-1 text-small text-ink-soft">
              Pantallazos reales del back-office, el catálogo y el endpoint de salud (servidos
              desde `apps/web/public/manual/imagenes/`).
            </p>
          </div>
          <nav aria-label="Capturas de la aplicación">
            <ul className="grid gap-5 tablet:grid-cols-2 desktop:grid-cols-4">
              {CAPTURAS.map((captura) => (
                <li key={captura.src} className="flex flex-col gap-2">
                  <figure className="m-0 overflow-hidden rounded-brand border border-line bg-shell">
                    {/* eslint-disable-next-line @next/next/no-img-element -- Imagen estática del manual servida desde public/ */}
                    <img
                      src={withPublicPath(captura.src)}
                      alt={captura.alt}
                      className="h-auto w-full aspect-[16/9] object-cover"
                    />
                    <figcaption className="mt-2 text-small text-ink-soft">{captura.pie}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </nav>
        </section>
      </div>
    </PublicShell>
  );
}
