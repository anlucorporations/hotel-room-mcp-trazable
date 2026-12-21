#!/usr/bin/env node
/**
 * Proxy de prefijo para publicar un servicio bajo una ruta de Anlu ES.
 *
 * Tailscale Funnel elimina el prefijo público antes de reenviar la petición al contenedor. En
 * `web`, Next.js con `basePath` necesita recibir ese prefijo de vuelta; en `api`, el sidecar lo
 * usa para remapear `/api` → `/hotel/api` sobre el contenedor `web`.
 *
 * Variables: `PROXY_PORT` (fallback `PORT`, por defecto 8080), `TARGET_HOST` (127.0.0.1),
 * `INTERNAL_PORT` (3000) y `PROXY_PREFIX` (override de `ANLU_PUBLIC_PATH`).
 */
import http from "node:http";

const listenPort = Number(process.env.PROXY_PORT || process.env.PORT || 8080);
const targetHost = process.env.TARGET_HOST || "127.0.0.1";
const targetPort = Number(process.env.INTERNAL_PORT || 3000);
const prefix = (process.env.PROXY_PREFIX ?? process.env.ANLU_PUBLIC_PATH ?? "").replace(/\/+$/, "");

function withPrefix(url = "/") {
  if (!prefix) return url;
  const separator = url.search(/[?#]/);
  const pathname = separator < 0 ? url : url.slice(0, separator);
  const suffix = separator < 0 ? "" : url.slice(separator);
  if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return url;
  // La raíz de Next con basePath no lleva barra final (`/hotel`); Tailscale entrega `/` cuando
  // el navegador pide `/hotel/` o `/hotel`, así que se resuelve directamente al prefijo.
  if (pathname === "/" || pathname === "") return `${prefix}${suffix}`;
  return `${prefix}${pathname.startsWith("/") ? "" : "/"}${pathname}${suffix}`;
}

const server = http.createServer((req, res) => {
  const upstream = http.request(
    {
      host: targetHost,
      port: targetPort,
      method: req.method,
      path: withPrefix(req.url || "/"),
      headers: req.headers,
    },
    (upstreamResponse) => {
      res.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers);
      upstreamResponse.pipe(res);
    },
  );
  upstream.on("error", () => {
    if (!res.headersSent) res.writeHead(502, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "upstream_unavailable" }));
  });
  req.pipe(upstream);
});

server.listen(listenPort, "0.0.0.0", () => {
  console.log(
    `[anlu-prefix-proxy] :${listenPort} -> ${targetHost}:${targetPort} (prefijo: ${prefix || "(ninguno)"})`,
  );
});
