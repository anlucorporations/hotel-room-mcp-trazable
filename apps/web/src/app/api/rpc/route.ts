import { NextResponse } from "next/server";
import {
  RPC_PROXY_MAX_BODY_BYTES,
  checkRpcProxyRateLimit,
  validateRpcProxyPayload,
} from "@/lib/rpc-proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UPSTREAM_TIMEOUT_MS = 15_000;

function rpcError(
  httpStatus: number,
  code: number,
  message: string,
  headers?: HeadersInit,
): NextResponse {
  return NextResponse.json(
    { jsonrpc: "2.0", id: null, error: { code, message } },
    { status: httpStatus, headers: { "cache-control": "no-store", ...headers } },
  );
}

function clientKey(request: Request): string {
  const headers = request.headers;
  return (
    headers.get("cf-connecting-ip") ??
    headers.get("true-client-ip") ??
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "127.0.0.1"
  );
}

/**
 * Proxy JSON-RPC same-origin. El navegador habla con `/api/rpc`; el servidor reenvía al Anvil
 * global interno (o al `rpc-gateway`) añadiendo `X-API-Key`. La clave nunca se inyecta en el
 * bundle del cliente (`NEXT_PUBLIC_*`).
 */
export async function POST(request: Request): Promise<Response> {
  const decision = checkRpcProxyRateLimit(clientKey(request));
  if (!decision.allowed) {
    return rpcError(429, -32000, "Demasiadas solicitudes RPC.", {
      "Retry-After": String(decision.retryAfterSeconds),
    });
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declaredLength) && declaredLength > RPC_PROXY_MAX_BODY_BYTES) {
    return rpcError(413, -32600, "Cuerpo JSON-RPC demasiado grande.");
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return rpcError(400, -32700, "No se pudo leer el cuerpo de la petición.");
  }
  if (Buffer.byteLength(raw, "utf8") > RPC_PROXY_MAX_BODY_BYTES) {
    return rpcError(413, -32600, "Cuerpo JSON-RPC demasiado grande.");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return rpcError(400, -32700, "JSON inválido.");
  }

  const validation = validateRpcProxyPayload(payload);
  if (!validation.ok) {
    return rpcError(validation.httpStatus, validation.code, validation.message);
  }

  const upstream = process.env.RPC_URL?.trim();
  if (!upstream) {
    return rpcError(503, -32000, "RPC no configurado.");
  }
  try {
    const parsed = new URL(upstream);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return rpcError(503, -32000, "RPC no configurado.");
    }
  } catch {
    return rpcError(503, -32000, "RPC no configurado.");
  }

  const headers: Record<string, string> = { "content-type": "application/json" };
  const apiKey = process.env.HOTEL_RPC_API_KEY?.trim();
  if (apiKey) headers["x-api-key"] = apiKey;

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(upstream, {
      method: "POST",
      headers,
      body: raw,
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    const isTimeout =
      error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return isTimeout
      ? rpcError(504, -32000, "Tiempo de espera agotado del RPC.")
      : rpcError(502, -32000, "RPC no disponible.");
  }

  const text = await upstreamResponse.text().catch(() => "");
  return new NextResponse(text, {
    status: upstreamResponse.status,
    headers: {
      "content-type": upstreamResponse.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    },
  });
}
