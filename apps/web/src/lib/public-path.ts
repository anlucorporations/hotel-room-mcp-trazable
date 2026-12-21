/** Prefijo público de la aplicación (`NEXT_PUBLIC_BASE_PATH`), sin barra final. */
export function publicBasePath(): string {
  return (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim().replace(/\/+$/, "");
}

/**
 * Antepone el `basePath` público a una ruta absoluta del mismo origen. Las URLs externas,
 * relativas o que ya llevan el prefijo se devuelven intactas.
 */
export function withPublicPath(url: string): string {
  const base = publicBasePath();
  if (!base) return url;
  if (!url.startsWith("/") || url.startsWith("//")) return url;
  const separator = url.search(/[?#]/);
  const pathname = separator < 0 ? url : url.slice(0, separator);
  const suffix = separator < 0 ? "" : url.slice(separator);
  if (pathname === base || pathname.startsWith(`${base}/`)) return url;
  return `${base}${pathname}${suffix}`;
}

/**
 * Reescribe los `src`/`href` absolutos de un HTML generado (manuales, contenido de ayuda) para
 * servirlos bajo el prefijo público sin provocar peticiones a la raíz del dominio.
 */
export function prefixInlineHtml(html: string): string {
  const base = publicBasePath();
  if (!base) return html;
  return html.replace(/(\b(?:src|href)=["'])(\/[^"']*)/g, (_match, attribute: string, url: string) => {
    const rewritten = withPublicPath(url);
    return rewritten === url ? `${attribute}${url}` : `${attribute}${rewritten}`;
  });
}
