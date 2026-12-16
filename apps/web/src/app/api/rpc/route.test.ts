import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import {
  RPC_PROXY_MAX_BATCH_SIZE,
  checkRpcProxyRateLimit,
} from "@/lib/rpc-proxy";

const peticion = (
  body: unknown,
  headers: Record<string, string> = {},
): Request =>
  new Request("http://localhost/api/rpc", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const rpc = (method: string, params: unknown[] = []) => ({
  jsonrpc: "2.0",
  id: 1,
  method,
  params,
});

const upstreamOk = () =>
  new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x7a69" }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

beforeEach(() => {
  vi.stubEnv("RPC_URL", "http://10.20.0.11:8545");
  vi.stubEnv("HOTEL_RPC_API_KEY", "clave-de-prueba");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/rpc — proxy same-origin", () => {
  it("reenvía una llamada permitida al RPC interno con la API key en servidor", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(upstreamOk());

    const response = await POST(peticion(rpc("eth_chainId")));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      jsonrpc: "2.0",
      id: 1,
      result: "0x7a69",
    });
    const [url, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(url).toBe("http://10.20.0.11:8545");
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>)["x-api-key"]).toBe("clave-de-prueba");
  });

  it("no añade X-API-Key cuando el secreto está vacío", async () => {
    vi.stubEnv("HOTEL_RPC_API_KEY", "");
    vi.mocked(fetch).mockResolvedValueOnce(upstreamOk());

    await POST(peticion(rpc("eth_blockNumber")));

    const [, init] = vi.mocked(fetch).mock.calls[0]!;
    expect((init?.headers as Record<string, string>)["x-api-key"]).toBeUndefined();
  });

  it("rechaza métodos no permitidos sin contactar con el RPC", async () => {
    const response = await POST(peticion(rpc("eth_accounts")));

    expect(response.status).toBe(403);
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("rechaza JSON inválido", async () => {
    const response = await POST(peticion("{no-es-json"));
    expect(response.status).toBe(400);
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("rechaza un lote por encima del máximo", async () => {
    const batch = Array.from({ length: RPC_PROXY_MAX_BATCH_SIZE + 1 }, (_, i) => ({
      ...rpc("eth_chainId"),
      id: i + 1,
    }));
    const response = await POST(peticion(batch));
    expect(response.status).toBe(400);
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("acepta y reenvía un lote válido", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(upstreamOk());
    const response = await POST(
      peticion([rpc("eth_chainId"), { ...rpc("eth_blockNumber"), id: 2 }]),
    );
    expect(response.status).toBe(200);
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
  });

  it("rechaza cuerpos demasiado grandes", async () => {
    const response = await POST(peticion("x".repeat(256 * 1024 + 1)));
    expect(response.status).toBe(413);
  });

  it("responde 503 si no hay RPC configurado", async () => {
    vi.stubEnv("RPC_URL", "");
    const response = await POST(peticion(rpc("eth_chainId")));
    expect(response.status).toBe(503);
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("traduce un fallo de red a 502", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("conexión rechazada"));
    const response = await POST(peticion(rpc("eth_chainId")));
    expect(response.status).toBe(502);
  });

  it("traduce un timeout a 504", async () => {
    const timeout = new Error("timeout");
    timeout.name = "TimeoutError";
    vi.mocked(fetch).mockRejectedValueOnce(timeout);
    const response = await POST(peticion(rpc("eth_chainId")));
    expect(response.status).toBe(504);
  });

  it("aplica un límite de peticiones por cliente", async () => {
    const ip = "203.0.113.10";
    for (let i = 0; i < 240; i++) {
      expect(checkRpcProxyRateLimit(ip).allowed).toBe(true);
    }
    const response = await POST(peticion(rpc("eth_chainId"), { "x-forwarded-for": ip }));
    expect(response.status).toBe(429);
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });
});
