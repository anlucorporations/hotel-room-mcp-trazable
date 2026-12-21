import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { contentImageUrl } from "@/lib/hotel-images";
import { withPublicPath } from "@/lib/public-path";
import { pick, type HomeImage } from "@/lib/home-view";

/**
 * `Hero` editorial de la home (propuesta de imagen visual §3.8 · Fase C).
 *
 * Distribución de referencia (2026-11-12, demo «Hotel Chain»): **foto a sangre, velo navy al 75 %**, 
 * contenido alineado a la izquierda, sobre-título dorado en mayúsculas y titular de gran tamaño con
 * tracking negativo. El velo garantiza la lectura sobre cualquier fotografía:
 * blanco sobre el compuesto al 70 % da 5,74:1 (medido en `RepoTecnico/propuestas_v3_identidad/`);
 * por debajo del 70 % no se usa.
 *
 * Sin portada en la BD el hero **no desaparece**: cae al marino plano (`bg-navy`), que también
 * cumple AA/AAA. La imagen se carga **sin** `loading="lazy"` porque es el LCP de la página.
 */
export async function Hero({ image, locale }: { image: HomeImage | null; locale: string }) {
  const t = await getTranslations("home");
  const alt = image === null ? "" : pick(locale, image.altEs, image.altEn, image.altRu);
  // Fallback de marca: si la BD aún no tiene portada (primer arranque, entorno degradado), el hero
  // usa una fotografía del hotel servida desde el propio origen en vez de quedarse en navy plano.
  const src =
    image === null ? withPublicPath("/images/hero-fallback.jpg") : contentImageUrl(image.fileName);

  return (
    <section aria-labelledby="home-hero" className="relative isolate overflow-hidden bg-navy">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      {/* Velo medido (75 % navy). Peor caso (foto blanca): compuesto #404956 → blanco 9,11:1,
      mist 8,63:1 y pearl (sobre-título) 5,36:1; todos ≥ AA. No se baja del 75 %. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-navy/75" />
      {/* Scrim superior: garantiza la lectura de la cabecera sobre cualquier fotografía. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-52 bg-gradient-to-b from-navy/80 via-navy/40 to-transparent"
      />

      <div className="relative mx-auto flex min-h-[640px] w-full max-w-7xl flex-col justify-center px-5 pb-28 pt-36 text-left text-shell tablet:min-h-[86vh] tablet:px-8 tablet:pt-40">
        {/* Sobre-título dorado (referencia «Hotel Chain»): 12px, mayúsculas, tracking amplio. */}
        <p className="text-overline font-bold uppercase tracking-[0.3em] text-pearl">{t("eyebrow")}</p>
        <h1
          id="home-hero"
          className="mt-6 max-w-[16ch] text-balance font-display text-display font-extrabold leading-[0.95] tracking-tighter text-shell"
        >
          {t("titleLead")}{" "}
          <em className="not-italic text-pearl">{t("titleHighlight")}</em>
          {t("titleTail")}
        </h1>
        <p className="mt-7 max-w-xl text-body-lg leading-relaxed text-mist/90">{t("subcopy")}</p>
        <p className="mt-3 text-small text-mist/80">{t("category")}</p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            href="/reservar"
            className="inline-flex min-h-touch items-center rounded-brand-sm bg-shell px-7 text-small font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-mist-2"
          >
            {t("ctaReserve")}
          </Link>
          <Link
            href="/catalogo"
            className="inline-flex min-h-touch items-center rounded-brand-sm border border-shell/60 px-7 text-small font-bold uppercase tracking-[0.12em] text-shell transition-colors hover:bg-navy-soft"
          >
            {t("ctaCatalog")}
          </Link>
          <Link
            href="#contacto"
            className="inline-flex min-h-touch items-center px-2 text-small font-semibold text-pearl underline decoration-pearl/70 underline-offset-4 transition-colors hover:text-shell"
          >
            {t("ctaContact")}
          </Link>
        </div>
      </div>
    </section>
  );
}
