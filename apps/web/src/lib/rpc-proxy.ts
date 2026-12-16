import { InMemoryRateLimiter, type RateLimitDecision } from "@/lib/assistant/rate-limit";

/** Tamaño máximo del cuerpo JSON-RPC aceptado por el proxy (256 KiB). */
export const RPC_PROXY_MAX_BODY_BYTES = 256 * 1024;
/** Número máximo de llamadas en una petición JSON-RPC por lotes. */
export const RPC_PROXY_MAX_BATCH_SIZE = 50;

/**
 * Métodos JSON-RPC permitidos desde el navegador. Deja fuera métodos de firma/custodia
 * (`eth_sign`, `personal_*`), administración del nodo (`admin_*`, `debug_*`, `anvil_*`) y
 * cualquier método desconocido.
 */
export const RPC_PROXY_ALLOWED_METHODS: ReadonlySet<string> = new Set([
  "web3_clientVersion",
  "net_version",
  "eth_chainId",
  "eth_blockNumber",
  "eth_getBlockByNumber",
  "eth_getBlockByHash",
  "eth_getBlockTransactionCountByNumber",
  "eth_getBlockTransactionCountByHash",
  "eth_getBalance",
  "eth_getCode",
  "eth_getStorageAt",
  "eth_getTransactionCount",
  "eth_call",
  "eth_estimateGas",
  "eth_gasPrice",
  "eth_maxPriorityFeePerGas",
  "eth_feeHistory",
  "eth_getLogs",
  "eth_getTransactionByHash",
  "eth_getTransactionReceipt",
  "eth_sendRawTransaction",
]);

export interface RpcProxyValidationError {
  readonly ok: false;
  readonly httpStatus: number;
  readonly code: number;
  readonly message: string;
}

export type RpcProxyValidationResult =
  | { readonly ok: true }
  | RpcProxyValidationError;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateSingleRequest(value: unknown): RpcProxyValidationResult {
  if (!isPlainObject(value)) {
    return {
      ok: false,
      httpStatus: 400,
      code: -32600,
      message: "Petición JSON-RPC inválida.",
    };
  }
  if (value.jsonrpc !== "2.0" || typeof value.method !== "string" || value.method.length === 0) {
    return {
      ok: false,
      httpStatus: 400,
      code: -32600,
      message: "Petición JSON-RPC inválida.",
    };
  }
  if (!RPC_PROXY_ALLOWED_METHODS.has(value.method)) {
    return {
      ok: false,
      httpStatus: 403,
      code: -32601,
      message: "Método RPC no permitido.",
    };
  }
  return { ok: true };
}

/**
 * Valida un cuerpo JSON-RPC (objeto o lote). La validación es previa al reenvío: si una sola
 * llamada del lote no es válida o usa un método no permitido, se rechaza el lote completo.
 */
export function validateRpcProxyPayload(value: unknown): RpcProxyValidationResult {
  if (Array.isArray(value)) {
    if (value.length === 0 || value.length > RPC_PROXY_MAX_BATCH_SIZE) {
      return {
        ok: false,
        httpStatus: 400,
        code: -32600,
        message: "Lote JSON-RPC inválido o demasiado grande.",
      };
    }
    for (const item of value) {
      const result = validateSingleRequest(item);
      if (!result.ok) return result;
    }
    return { ok: true };
  }
  return validateSingleRequest(value);
}

const limiter = new InMemoryRateLimiter({
  maxPerMinute: 240,
  maxPerDay: 100_000,
  maxCharsPerMinute: 0,
});

/** Límite defensivo por cliente (se comparte con el resto de peticiones del proxy). */
export function checkRpcProxyRateLimit(clientKey: string): RateLimitDecision {
  return limiter.check(clientKey, 0);
}
