import "server-only";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { ActivityRecord, HotelImageRecord, HotelOfferRecord } from "@hotel/shared";
import { contentImageUrl } from "@/lib/hotel-images";
import { pick, type HomeReview } from "@/lib/home-view";
import type { HomeContent } from "@/lib/home-content";
import { BookingBar } from "@/components/booking/BookingBar";
import { MoreLink } from "@/components/public/MoreLink";
import { ExperienceCard } from "./ExperienceCard";
import { Hero } from "./Hero";
import { SuiteCard } from "./SuiteCard";
import { TestimonialCard } from "./TestimonialCard";

/**
 * Home one-page de la suite pública (F6 · D-66…D-71, D-76 · Fase C de la imagen visual).
 *
 * Secciones: **hero editorial con velo marino**, servicios, alojamiento con tarjetas reales,
 * planes informativos, actividades, experiencia con galería, reseñas con nota media y contacto con
 * mapa. Las secciones que dependen de datos se pintan solo si hay contenido (degradación elegante);
 * el resto es texto de marca. El **catálogo** (con precios verificables contra la cadena) vive en
 * `/catalogo`.
 *
 * El mapa es un `<iframe>` de OpenStreetMap con `loading="lazy"` y `title` accesible: no bloquea el
 * LCP (D-67) y la CSP lo permite explícitamente (`frame-src`).
 */

const SERVICES = ["wifi", "breakfast", "pool", "spa", "parking", "beach"] as const;
/** Estilos de respaldo cuando aún no hay fichas publicadas: clave i18n del texto y tipo del dominio. */
const STYLES = [
  { key: "simple", type: "simple" },
  { key: "double", type: "doble" },
  { key: "suite", type: "suite" },
] as const;

const MAP_EMBED =
  "https://www.openstreetmap.org/export/embed.html?bbox=-0.4920%2C38.3345%2C-0.4700%2C38.3560&layer=mapnik&marker=38.3452%2C-0.4810";

export async function HomeSections({ content, locale }: { content: HomeContent; locale: string }) {
  const t = await getTranslations("home");
  const roomType = await getTranslations("roomType");

  return (
    <>
      {/* 1 · Hero editorial con velo marino (Fase C) */}
      <Hero image={content.hero} locale={locale} />

      {/* 1b · Barra de reserva flotante: se solapa con el borde inferior del hero (Fase C.2) */}
      <section aria-label={t("booking.title")} className="relative z-10 mx-auto -mt-14 w-full max-w-6xl px-5 tablet:-mt-16">
        <h2 className="sr-only">{t("booking.title")}</h2>
        <BookingBar />
        <p className="mt-2 text-caption text-ink-soft">{t("booking.helper")}</p>
      </section>

      {/* 2 · Servicios */}
      <section id="servicios" aria-labelledby="home-services" className="bg-shell px-5 py-20 tablet:px-8 tablet:py-28">
        <div className="mx-auto w-full max-w-7xl">
          <h2 id="home-services" className="max-w-[22ch] text-balance section-heading font-display text-h1">{t("services.title")}</h2>
          <p className="mt-3 max-w-prose text-body text-ink-soft">{t("services.subtitle")}</p>
          <ul className="mt-10 grid gap-8 tablet:grid-cols-3">
            {SERVICES.map((key) => (
              <li key={key} className="border-t border-line pt-5">
                <h3 className="font-display text-h3 font-semibold text-ink">{t(`services.items.${key}.title`)}</h3>
                <p className="mt-2 text-body-sm text-ink-soft">{t(`services.items.${key}.body`)}</p>
              </li>
            ))}
          </ul>
          <MoreLink href="/servicios" label={t("more")} section={t("services.title")} />
        </div>
      </section>

      {/* 3 · Alojamiento: tarjetas reales de habitación (Fase C); sin fichas publicadas, texto de marca */}
      <section id="habitaciones" aria-labelledby="home-styles" className="px-5 py-20 tablet:px-8 tablet:py-28">
        <div className="mx-auto w-full max-w-7xl">
          <h2 id="home-styles" className="max-w-[22ch] text-balance section-heading font-display text-h1">{t("styles.title")}</h2>
          <p className="mt-3 max-w-prose text-body text-ink-soft">{t("styles.subtitle")}</p>
          {content.suites.length === 0 ? (
            <ul className="mt-10 grid gap-8 tablet:grid-cols-3">
              {STYLES.map(({ key, type }) => (
                <li key={key} className="border-t border-line pt-5">
                  <h3 className="font-display text-h3 font-semibold text-ink">{roomType(type)}</h3>
                  <p className="mt-2 text-body-sm text-ink-soft">{t(`styles.items.${key}`)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="mt-10 grid gap-6 tablet:grid-cols-2 desktop:grid-cols-3">
              {content.suites.map((suite) => (
                <SuiteCard key={suite.id} suite={suite} locale={locale} />
              ))}
            </ul>
          )}
          <MoreLink href="/habitaciones" label={t("more")} section={t("styles.title")} />
        </div>
      </section>

      {/* 4 · Planes informativos (D-69) */}
      <section id="planes" aria-labelledby="home-plans" className="bg-shell px-5 py-20 tablet:px-8 tablet:py-28">
        <div className="mx-auto w-full max-w-7xl">
          <h2 id="home-plans" className="max-w-[22ch] text-balance section-heading font-display text-h1">{t("plans.title")}</h2>
          <p className="mt-3 max-w-prose text-body text-ink-soft">{t("plans.subtitle")}</p>
          {content.offers.length === 0 ? (
            <p className="mt-6 text-small text-ink-soft">{t("plans.empty")}</p>
          ) : (
            <ul className="mt-10 grid gap-6 tablet:grid-cols-2">
              {content.offers.slice(0, 2).map((offer: HotelOfferRecord) => (
                <li key={offer.id} className="group">
                  <div className="relative overflow-hidden rounded-brand-lg bg-mist-2">
                    {offer.imageFileName && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={contentImageUrl(offer.imageFileName)}
                        alt=""
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.03]"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-navy/85 to-transparent"
                    />
                    <h3 className="absolute bottom-5 left-6 right-6 font-display text-h3 font-extrabold leading-tight tracking-tight text-shell">
                      {pick(locale, offer.titleEs, offer.titleEn, offer.titleRu)}
                    </h3>
                  </div>
                  <div className="pt-4">
                    <p className="text-body-sm text-ink-soft">
                      {pick(locale, offer.bodyEs, offer.bodyEn, offer.bodyRu)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <MoreLink href="/planes" label={t("more")} section={t("plans.title")} />
        </div>
      </section>

      {/* 5 · Actividades */}
      <section aria-labelledby="home-activities" className="px-5 py-20 tablet:px-8 tablet:py-28">
        <div className="mx-auto w-full max-w-7xl">
          <h2 id="home-activities" className="max-w-[22ch] text-balance section-heading font-display text-h1">{t("activities.title")}</h2>
          <p className="mt-3 max-w-prose text-body text-ink-soft">{t("activities.subtitle")}</p>
          {content.activities.length === 0 ? (
            <p className="mt-6 text-small text-ink-soft">{t("activities.empty")}</p>
          ) : (
            <ul className="mt-10 grid gap-8 tablet:grid-cols-3">
              {content.activities.slice(0, 3).map((activity: ActivityRecord) => (
                <li key={activity.id} className="border-t border-line pt-5">
                  <h3 className="font-display text-h3 font-semibold text-ink">
                    {pick(locale, activity.nameEs, activity.nameEn, activity.nameRu)}
                  </h3>
                  <p className="mt-2 text-body-sm text-ink-soft">
                    {pick(locale, activity.descriptionEs, activity.descriptionEn, activity.descriptionRu)}
                  </p>
                  {activity.priceCents > 0 && (
                    <p className="mt-2 text-small font-semibold text-azure-deep">
                      {t("activities.price", { price: (activity.priceCents / 100).toFixed(2), currency: activity.currency })}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <MoreLink href="/actividades" label={t("more")} section={t("activities.title")} />
        </div>
      </section>

      {/* 6 · Experiencia con galería (D-66, D-70) */}
      <section id="galeria" aria-labelledby="home-experience" className="bg-shell px-5 py-20 tablet:px-8 tablet:py-28">
        <div className="mx-auto w-full max-w-7xl">
          <h2 id="home-experience" className="max-w-[22ch] text-balance section-heading font-display text-h1">{t("experience.title")}</h2>
          <p className="mt-3 max-w-prose text-body text-ink-soft">{t("experience.subtitle")}</p>
          {content.gallery.length === 0 ? (
            <p className="mt-6 text-small text-ink-soft">{t("experience.empty")}</p>
          ) : (
            <ul className="mt-10 grid grid-cols-1 gap-4 tablet:grid-cols-3">
              {content.gallery.slice(0, 6).map((image: HotelImageRecord) => (
                <ExperienceCard
                  key={image.id}
                  locale={locale}
                  image={{
                    fileName: image.fileName,
                    altEs: image.altTextEs,
                    altEn: image.altTextEn,
                    altRu: image.altTextRu,
                  }}
                />
              ))}
            </ul>
          )}
          <MoreLink href="/experiencias" label={t("more")} section={t("experience.title")} />
        </div>
      </section>

      {/* 7 · Reseñas (D-68) */}
      <section id="resenas" aria-labelledby="home-reviews" className="px-5 py-20 tablet:px-8 tablet:py-28">
        <div className="mx-auto w-full max-w-7xl">
          <h2 id="home-reviews" className="max-w-[22ch] text-balance section-heading font-display text-h1">{t("reviews.title")}</h2>
          <p className="mt-3 max-w-prose text-body text-ink-soft">{t("reviews.subtitle")}</p>
          {content.reviewsSummary.average !== null && (
            <p className="mt-3 font-display text-h3 font-semibold text-azure-deep" data-testid="reviews-average">
              {t("reviews.average", {
                average: content.reviewsSummary.average.toFixed(2),
                count: content.reviewsSummary.count,
              })}
            </p>
          )}
          {content.reviews.length === 0 ? (
            <p className="mt-4 text-small text-ink-soft">{t("reviews.empty")}</p>
          ) : (
            <ul className="mt-10 grid gap-8 tablet:grid-cols-3">
              {content.reviews.slice(0, 3).map((review: HomeReview) => (
                <TestimonialCard key={review.id} review={review} />
              ))}
            </ul>
          )}
          <MoreLink href="/resenas" label={t("more")} section={t("reviews.title")} />
        </div>
      </section>

      {/* 8 · Contacto y mapa (D-67) */}
      <section id="ubicacion" aria-labelledby="home-contact" className="bg-shell px-5 py-20 tablet:px-8 tablet:py-28">
        <div className="mx-auto grid w-full max-w-6xl gap-6 tablet:grid-cols-2">
          <div>
            <h2 id="home-contact" className="max-w-[22ch] text-balance section-heading font-display text-h1">{t("contact.title")}</h2>
            <p className="mt-3 max-w-prose text-body text-ink-soft">{t("contact.subtitle")}</p>
            <address className="mt-4 flex flex-col gap-1 text-small not-italic text-ink">
              <span id="contacto" aria-hidden="true" />
              <span>{t("contact.address")}</span>
              <a className="text-azure-deep underline" href={`tel:${t("contact.phoneHref")}`}>{t("contact.phone")}</a>
              <a className="text-azure-deep underline" href={`mailto:${t("contact.email")}`}>{t("contact.email")}</a>
            </address>
          </div>
          <div className="overflow-hidden rounded-brand-sm border border-line">
            <iframe
              title={t("contact.mapTitle")}
              src={MAP_EMBED}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-72 w-full"
            />
          </div>
        </div>
        <div className="mx-auto mt-6 w-full max-w-6xl">
          <MoreLink href="/contacto" label={t("more")} section={t("contact.title")} />
        </div>
      </section>

      {/* 9 · Banda de descubrimiento (2026-09-28): empresa, distribución y Ayuda */}
      <section aria-labelledby="home-band" className="px-5 pb-20 pt-6 tablet:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 rounded-brand-lg border border-line bg-shell p-6 tablet:flex-row tablet:items-center tablet:justify-between">
          <div>
            <h2 id="home-band" className="font-display text-h2 font-semibold">
              {t("band.title")}
            </h2>
            <p className="mt-1.5 max-w-prose text-small text-ink-soft">{t("band.helpBody")}</p>
          </div>
          <ul className="flex flex-wrap gap-3">
            <li>
              <Link
                href="/empresa"
                className="inline-flex min-h-touch items-center rounded-pill border border-azure px-4 text-small font-semibold text-azure transition-colors hover:bg-azure-deep hover:text-shell"
              >
                {t("band.company")}
              </Link>
            </li>
            <li>
              <Link
                href="/instalaciones"
                className="inline-flex min-h-touch items-center rounded-pill border border-azure px-4 text-small font-semibold text-azure transition-colors hover:bg-azure-deep hover:text-shell"
              >
                {t("band.facilities")}
              </Link>
            </li>
            <li>
              <Link
                href="/ayuda"
                className="inline-flex min-h-touch items-center rounded-pill bg-azure px-4 text-small font-semibold text-shell transition-colors hover:bg-azure-deep"
              >
                {t("band.help")}
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
