/**
 * Soporte de `basePath` para despliegues bajo una ruta pública (Anlu ES: `/hotel`).
 *
 * Next antepone el `basePath` a sus enlaces y activos, pero no a las llamadas `fetch`,
 * `EventSource`, `XMLHttpRequest` ni a los enlaces/imágenes escritos a mano con rutas absolutas.
 * Este módulo las reescribe en el navegador para que la app funcione bajo el prefijo público.
 * Sin `NEXT_PUBLIC_BASE_PATH` no hace nada (desarrollo local, tests y despliegues en raíz).
 */
const RAW_BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim();
const BASE_PATH = RAW_BASE_PATH ? `/${RAW_BASE_PATH.replace(/^\/+|\/+$/g, "")}` : "";

function withBasePath(url: string): string {
  if (!BASE_PATH) return url;
  if (!url.startsWith("/") || url.startsWith("//")) return url;
  const separator = url.search(/[?#]/);
  const pathname = separator < 0 ? url : url.slice(0, separator);
  const suffix = separator < 0 ? "" : url.slice(separator);
  if (pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`)) return url;
  return `${BASE_PATH}${pathname}${suffix}`;
}

function rewriteInput(input: RequestInfo | URL): RequestInfo | URL {
  if (typeof input === "string") return withBasePath(input);
  if (input instanceof URL) {
    if (typeof window === "undefined" || input.origin !== window.location.origin) return input;
    return new URL(withBasePath(`${input.pathname}${input.search}${input.hash}`), input.origin);
  }
  return input;
}

function fixElement(element: Element): void {
  const anchor = element.closest?.("a[href]") as HTMLAnchorElement | null;
  if (anchor) {
    const href = anchor.getAttribute("href");
    if (href) {
      const rewritten = withBasePath(href);
      if (rewritten !== href) anchor.setAttribute("href", rewritten);
    }
  }
  if (element.tagName === "IMG") {
    const img = element as HTMLImageElement;
    const src = img.getAttribute("src");
    if (src) {
      const rewritten = withBasePath(src);
      if (rewritten !== src) img.setAttribute("src", rewritten);
    }
  }
}

if (typeof window !== "undefined" && BASE_PATH) {
  const originalFetch = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
    originalFetch(rewriteInput(input), init)) as typeof window.fetch;

  const OriginalEventSource = window.EventSource;
  if (OriginalEventSource) {
    window.EventSource = class extends OriginalEventSource {
      constructor(url: string | URL, config?: EventSourceInit) {
        super(typeof url === "string" ? withBasePath(url) : url, config);
      }
    } as typeof EventSource;
  }

  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (
    this: XMLHttpRequest,
    method: string,
    url: string | URL,
    ...rest: unknown[]
  ) {
    return (originalOpen as (...args: unknown[]) => void).call(
      this,
      method,
      typeof url === "string" ? withBasePath(url) : url,
      ...rest,
    );
  } as typeof XMLHttpRequest.prototype.open;

  document.addEventListener(
    "click",
    (event) => {
      if (event.defaultPrevented) return;
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href) return;
      const rewritten = withBasePath(href);
      if (rewritten !== href) anchor.setAttribute("href", rewritten);
    },
    true,
  );

  const fixTree = (root: ParentNode) => {
    if (root instanceof Element) fixElement(root);
    root.querySelectorAll?.("a[href], img[src]").forEach((element) => fixElement(element));
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => fixTree(document), { once: true });
  } else {
    fixTree(document);
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "attributes" && mutation.target instanceof Element) {
        fixElement(mutation.target);
        continue;
      }
      mutation.addedNodes.forEach((node) => {
        if (node instanceof Element) fixTree(node);
      });
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["href", "src"],
  });
}
