/**
 * Identidad del artefacto desplegado (petición del responsable, 2026-11-20).
 *
 * Objetivo: que en CUALQUIER pantalla se pueda leer **qué versión está en uso y desde cuándo**,
 * sin depender de la consola de GCP. La fuente de verdad son tres variables inyectadas **en el
 * build** de la imagen (Next las incrusta en el bundle del cliente):
 *
 *   · `NEXT_PUBLIC_APP_VERSION` — etiqueta de release (p. ej. `v0.1.3`), la misma que
 *     identifica el artefacto desplegado por Anlu ES.
 *   · `NEXT_PUBLIC_DEPLOY_NUMBER` — número de despliegue/redespliegue (p. ej. `9`), se incrementa
 *     en cada despliegue y permite saber cuántas veces se ha publicado la versión.
 *   · `NEXT_PUBLIC_BUILD_DATE` — fecha del build en formato `DD/MM/AAAA`.
 *
 * La fecha se **genera en el build**, no se lee del reloj del servidor: así la etiqueta identifica
 * el artefacto exacto que se está ejecutando y no el momento en que se mira la pantalla. El
 * despliegue de Anlu ES puede además exponer `APP_VERSION` en runtime, que es lo que devuelve
 * `/api/health` para verificación operativa.
 *
 * En desarrollo (sin build de despliegue) se muestra `dev` y no se muestra fecha, para no inventar
 * datos.
 */

/** Etiqueta de release del artefacto; `dev` si el build no la recibió. */
export const APP_VERSION: string = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";

/** Número de despliegue/redespliegue; `0` si el build no lo recibió. */
export const DEPLOY_NUMBER: string = process.env.NEXT_PUBLIC_DEPLOY_NUMBER ?? "0";

/** Fecha del build tal como la inyectó el pipeline (`DD/MM/AAAA`); cadena vacía si no la hubo. */
export const BUILD_DATE: string = process.env.NEXT_PUBLIC_BUILD_DATE ?? "";

/**
 * Normaliza la fecha del build al formato `DD/MM/AAAA`.
 *
 * Acepta lo que pueden dar las distintas capas: `DD/MM/AAAA` (lo que ya emite el pipeline),
 * `AAAA-MM-DD` (ISO) o una marca de tiempo ISO completa. Devuelve la cadena vacía si el valor
 * no es una fecha reconocible, para que la interfaz no muestre un `Invalid Date`.
 */
export function formatBuildDate(raw: string): string {
  const value = raw.trim();
  if (!value) return "";

  // Ya viene en DD/MM/AAAA: se respeta tal cual (el pipeline la emite así).
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (dmy) return value;

  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(value);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;

  return "";
}

/** Texto completo de la etiqueta: `v4-txblv-12 · #9 · 20/11/2026` (o solo la versión si no hay fecha). */
export const RELEASE_LABEL: string = (() => {
  const date = formatBuildDate(BUILD_DATE);
  const deployPart = DEPLOY_NUMBER && DEPLOY_NUMBER !== "0" ? ` #${DEPLOY_NUMBER}` : "";
  return date ? `${APP_VERSION}${deployPart} · ${date}` : `${APP_VERSION}${deployPart}`;
})();

/** Fecha del build ya formateada (`DD/MM/AAAA`); cadena vacía si no la hubo. */
export const RELEASE_DATE: string = formatBuildDate(BUILD_DATE);

/**
 * `true` cuando el artefacto lleva metadatos reales (no es una build de desarrollo).
 * La interfaz usa esto para no pintar una etiqueta engañosa en local.
 */
export const HAS_RELEASE_METADATA: boolean = APP_VERSION !== "dev" || BUILD_DATE !== "";
