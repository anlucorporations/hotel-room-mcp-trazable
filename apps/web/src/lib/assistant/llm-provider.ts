import { AnthropicLlmClient } from "./anthropic-client";
import { OpenCodeLlmClient } from "./opencode-client";
import { OpenAiCompatibleLlmClient } from "./openai-compatible-client";
import type { LlmClient } from "./llm";

/**
 * Conmutador de proveedor de LLM del asistente (hito H1 de la v3).
 *
 * Es el **único** punto que conoce qué proveedor se usa; el orquestador solo ve el puerto
 * {@link LlmClient}. La decisión está en `RepoTecnico/propuesta_v3_asistente_ia.md` §5.4:
 *
 * - `vertex` (por defecto): **Gemini 2.5 Flash-Lite** en el endpoint regional **`europe-west1`**.
 *   Se autentica con la cuenta de servicio que ya tienen desplegada web, mcp y worker
 *   (`hotel-mcp-run@`), así que **no requiere ningún secreto nuevo** y el dato no sale de la UE.
 * - `anthropic`: se conserva como respaldo conmutable (mismo código, otra variable de entorno).
 * - `opencode`: **gateway LLM OpenCode** de la plataforma (`vm-dsh-dev:4090`, cuenta
 *   `txbarlovento@gmail.com`; contrato en `PlataformaGlobal/PARAMETROS_GLOBALES.md` §3.4). El
 *   endpoint `POST /api/experimental/generate/text` es solo de texto, así que el adaptador
 *   {@link OpenCodeLlmClient} implementa el protocolo de herramientas en el prompt: el orquestador
 *   y TODAS las funciones del MCP quedan intactos. Requiere `LLM_GATEWAY_URL` y la clave
 *   (`LLM_GATEWAY_API_KEY`, secreto `opcode-gateway-api-key`); falla EN CERRADO sin ellas.
 *
 * El import del SDK de Vertex es **dinámico**: las rutas de Anthropic y OpenCode no cargan
 * `google-auth-library` ni el Vercel AI SDK, de modo que el arranque en frío de Cloud Run no paga
 * código que no usa.
 */
export type AssistantProvider = "vertex" | "anthropic" | "opencode" | "freellmapi";

export const DEFAULT_VERTEX_MODEL = "gemini-2.5-flash-lite";
export const DEFAULT_VERTEX_LOCATION = "europe-west1";
export const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-4-6";
/** Proveedor y modelo por defecto del gateway OpenCode (decisión del dueño, MANUAL_ASISTENTES_V2). */
export const DEFAULT_OPENCODE_PROVIDER = "opencode-go";
export const DEFAULT_OPENCODE_MODEL = "claude-haiku-5-5";
export const DEFAULT_OPENCODE_USER = "opencode";
/** Modelo por defecto de freellmapi: el router elige el mejor modelo free disponible. */
export const DEFAULT_FREELM_MODEL = "auto";

/** Variables de entorno del conmutador; se inyectan para poder probarlo sin tocar `process.env`. */
export interface LlmProviderEnv {
  /** Permite pasar `process.env` directamente (su índice encaja con esta firma). */
  readonly [key: string]: string | undefined;
  readonly ASSISTANT_PROVIDER?: string;
  readonly ANTHROPIC_API_KEY?: string;
  readonly ANTHROPIC_MODEL?: string;
  /** Gateway OpenCode: URL, usuario Basic y clave (secreto `opcode-gateway-api-key`). */
  readonly LLM_GATEWAY_URL?: string;
  readonly OPENCODE_GATEWAY_URL?: string;
  readonly LLM_GATEWAY_USER?: string;
  readonly LLM_GATEWAY_API_KEY?: string;
  readonly GATEWAY_AUTH_KEY?: string;
  readonly LLM_MODEL_PROVIDER?: string;
  readonly LLM_MODEL_ID?: string;
  readonly OPENCODE_TIMEOUT_MS?: string;
  /** Gateway freellmapi (API compatible con OpenAI): URL base `/v1`, clave y modelo. */
  readonly FREELM_API_URL?: string;
  readonly FREELM_API_KEY?: string;
  readonly FREELM_MODEL?: string;
  readonly FREELM_TIMEOUT_MS?: string;
  readonly VERTEX_MODEL?: string;
  readonly VERTEX_LOCATION?: string;
  readonly VERTEX_MAX_OUTPUT_TOKENS?: string;
  readonly VERTEX_THINKING_BUDGET?: string;
  readonly GOOGLE_VERTEX_PROJECT?: string;
  readonly GOOGLE_CLOUD_PROJECT?: string;
  readonly GCLOUD_PROJECT?: string;
}

export type LlmClientResult =
  | {
      readonly ok: true;
      readonly provider: AssistantProvider;
      readonly client: LlmClient;
      /** Modelo efectivo; se registra en las trazas (sin PII) para poder auditar el coste. */
      readonly model: string;
      readonly location?: string;
    }
  | { readonly ok: false; readonly reason: string };

/** Compone el cliente de LLM según el entorno. No hace red: solo construye el adaptador. */
export async function createLlmClient(env: LlmProviderEnv): Promise<LlmClientResult> {
  const provider = (env.ASSISTANT_PROVIDER ?? "vertex").trim().toLowerCase();

  if (provider === "anthropic") return anthropicClient(env);
  if (provider === "opencode") return opencodeClient(env);
  if (provider === "freellmapi") return freellmapiClient(env);
  if (provider === "vertex") return vertexClient(env);

  return { ok: false, reason: `ASSISTANT_PROVIDER no soportado: ${provider}` };
}

function anthropicClient(env: LlmProviderEnv): LlmClientResult {
  const apiKey = env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) return { ok: false, reason: "falta ANTHROPIC_API_KEY" };
  const model = env.ANTHROPIC_MODEL?.trim() || DEFAULT_ANTHROPIC_MODEL;
  return {
    ok: true,
    provider: "anthropic",
    client: new AnthropicLlmClient({ apiKey, model }),
    model,
  };
}

/** Compone el cliente del gateway OpenCode. Falla EN CERRADO si falta URL o clave. */
function opencodeClient(env: LlmProviderEnv): LlmClientResult {
  const url = env.LLM_GATEWAY_URL?.trim() || env.OPENCODE_GATEWAY_URL?.trim();
  if (!url) return { ok: false, reason: "falta LLM_GATEWAY_URL del gateway OpenCode" };

  const apiKey = env.LLM_GATEWAY_API_KEY?.trim() || env.GATEWAY_AUTH_KEY?.trim();
  if (!apiKey) {
    // En Cloud Run la clave llega como secreto montado en `LLM_GATEWAY_API_KEY` (o `GATEWAY_AUTH_KEY`,
    // la convención `plataforma_cloudrun_secrets_flags`); sin ella no hay llamada posible.
    return { ok: false, reason: "falta LLM_GATEWAY_API_KEY (secreto opcode-gateway-api-key)" };
  }

  const user = env.LLM_GATEWAY_USER?.trim() || DEFAULT_OPENCODE_USER;
  const providerId = env.LLM_MODEL_PROVIDER?.trim() || DEFAULT_OPENCODE_PROVIDER;
  const model = env.LLM_MODEL_ID?.trim() || DEFAULT_OPENCODE_MODEL;

  const timeoutRaw = Number.parseInt(env.OPENCODE_TIMEOUT_MS ?? "", 10);
  const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : undefined;

  return {
    ok: true,
    provider: "opencode",
    client: new OpenCodeLlmClient({
      url,
      user,
      apiKey,
      providerId,
      modelId: model,
      timeoutMs,
    }),
    model,
  };
}

/**
 * Compone el cliente del gateway **freellmapi** (API compatible con OpenAI y *tool calling* nativo).
 * Falla EN CERRADO si falta la URL o la clave. Acepta también `LLM_GATEWAY_URL` / `LLM_GATEWAY_API_KEY`
 * como alternativa, pero **el modelo es siempre `auto`** (el router de freellmapi elige el mejor modelo
 * free) salvo que se fije explícitamente `FREELM_MODEL`. No se hereda `LLM_MODEL_ID`, que es del
 * gateway OpenCode y arrastraría un modelo concreto a freellmapi.
 */
function freellmapiClient(env: LlmProviderEnv): LlmClientResult {
  const url = env.FREELM_API_URL?.trim() || env.LLM_GATEWAY_URL?.trim();
  if (!url) return { ok: false, reason: "falta FREELM_API_URL (URL base del gateway freellmapi)" };

  const apiKey = env.FREELM_API_KEY?.trim() || env.LLM_GATEWAY_API_KEY?.trim();
  if (!apiKey) return { ok: false, reason: "falta FREELM_API_KEY (clave unificada del gateway)" };

  // `auto` = modo router de freellmapi: no fijamos un modelo concreto (decisión del dueño).
  const model = env.FREELM_MODEL?.trim() || DEFAULT_FREELM_MODEL;
  const timeoutRaw = Number.parseInt(
    env.FREELM_TIMEOUT_MS ?? env.OPENCODE_TIMEOUT_MS ?? "",
    10,
  );
  const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : undefined;

  return {
    ok: true,
    provider: "freellmapi",
    client: new OpenAiCompatibleLlmClient({ url, apiKey, model, timeoutMs }),
    model,
  };
}

async function vertexClient(env: LlmProviderEnv): Promise<LlmClientResult> {
  const [{ createVertex }, { VercelAiLlmClient }] = await Promise.all([
    import("@ai-sdk/google-vertex"),
    import("./vercel-ai-client"),
  ]);

  const location = env.VERTEX_LOCATION?.trim() || DEFAULT_VERTEX_LOCATION;
  const model = env.VERTEX_MODEL?.trim() || DEFAULT_VERTEX_MODEL;
  // El proyecto es obligatorio para el proveedor. `GOOGLE_VERTEX_PROJECT` es su variable nativa;
  // `GOOGLE_CLOUD_PROJECT`/`GCLOUD_PROJECT` son las que Cloud Run inyecta sola, así que se aceptan
  // como alternativas para no exigir configuración extra en el despliegue.
  const project =
    env.GOOGLE_VERTEX_PROJECT?.trim() ||
    env.GOOGLE_CLOUD_PROJECT?.trim() ||
    env.GCLOUD_PROJECT?.trim();

  try {
    const vertex = createVertex(project ? { project, location } : { location });
    return {
      ok: true,
      provider: "vertex",
      client: new VercelAiLlmClient({
        model: vertex(model),
        maxOutputTokens: parsePositiveInt(env.VERTEX_MAX_OUTPUT_TOKENS),
        // 0 por defecto: medido en H4, el razonamiento de Gemini 2.5 multiplica la latencia y puede
        // agotar el tope de salida antes de escribir la respuesta.
        thinkingBudget: parseNonNegativeInt(env.VERTEX_THINKING_BUDGET) ?? 0,
      }),
      model,
      location,
    };
  } catch (error) {
    // Falla EN CERRADO: si falta el proyecto o las credenciales, la ruta responde 503 y la UI
    // ofrece la navegación manual (CU-08 08e) en lugar de propagar un 500 sin explicación.
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

/** Entero positivo o `undefined` (deja que el adaptador aplique su valor por defecto). */
function parsePositiveInt(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

/** Entero no negativo o `undefined`. El `0` es un valor válido (razonamiento desactivado). */
function parseNonNegativeInt(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}
