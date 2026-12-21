import type { LlmClient } from "./llm";
import type { LlmRequest, LlmResponse, ToolDescriptor, ToolUse, Turn } from "./types";

/**
 * Adaptador del puerto {@link LlmClient} sobre una **API compatible con OpenAI** (`/v1/chat/completions`),
 * usado por el motor **gateway freellmapi** de la plataforma
 * (`https://llm-gateway-4xuv4pqhca-uc.a.run.app/v1`, cuenta anlucorporationses).
 *
 * A diferencia del adaptador OpenCode (que serializa las herramientas en el prompt porque su endpoint
 * es solo de texto), freellmapi expone **tool calling nativo** OpenAI-style (`tools` / `tool_choice` /
 * `tool_calls`). Por eso este cliente habla el dialecto estándar y deja que el orquestador siga
 * ejecutando y validando las herramientas SIN cambios: aquí solo se traduce `LlmRequest` ↔ JSON de
 * OpenAI y `LlmResponse` ↔ `choices[0].message`.
 *
 * No se añade dependencia nueva (`ai`/`@ai-sdk/openai-compatible`): el formato es simple y así el
 * arranque en frío no carga código que no se usa.
 */
export interface OpenAiCompatibleLlmClientOptions {
  /** URL base de la API, **con** el prefijo `/v1` (p. ej. `https://…/v1`). */
  readonly url: string;
  /** Clave unificada del gateway (`freellmapi-…`), enviada como `Authorization: Bearer`. */
  readonly apiKey: string;
  /** Identificador del modelo (`auto` o un id concreto, p. ej. `gemini-2.5-flash-lite`). */
  readonly model: string;
  /** Timeout por llamada al gateway (el bucle de herramientas puede multiplicar el total). */
  readonly timeoutMs?: number;
  /** Punto de inyección de `fetch` para pruebas deterministas. */
  readonly fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 60_000;

interface OpenAiToolCall {
  readonly id?: unknown;
  readonly type?: unknown;
  readonly function?: { readonly name?: unknown; readonly arguments?: unknown };
}

interface OpenAiResponse {
  readonly choices?: readonly {
    readonly message?: {
      readonly content?: unknown;
      readonly tool_calls?: readonly OpenAiToolCall[];
    };
  }[];
  readonly usage?: {
    readonly prompt_tokens?: unknown;
    readonly completion_tokens?: unknown;
    readonly prompt_tokens_details?: { readonly cached_tokens?: unknown };
  };
}

export class OpenAiCompatibleLlmClient implements LlmClient {
  private readonly endpoint: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: OpenAiCompatibleLlmClientOptions) {
    this.endpoint = `${options.url.replace(/\/+$/, "")}/chat/completions`;
    this.apiKey = options.apiKey;
    this.model = options.model;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = options.fetchImpl ?? fetch.bind(globalThis);
  }

  async createMessage(request: LlmRequest): Promise<LlmResponse> {
    const hasTools = request.tools.length > 0;
    const body: Record<string, unknown> = {
      model: this.model,
      messages: toOpenAiMessages(request.system, request.turns),
    };
    if (hasTools) {
      body.tools = toOpenAiTools(request.tools);
      body.tool_choice = "auto";
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    let payload: OpenAiResponse;
    try {
      const response = await this.fetchImpl(this.endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`freellmapi HTTP ${response.status}`);
      }
      payload = (await response.json()) as OpenAiResponse;
    } finally {
      clearTimeout(timer);
    }

    const message = payload.choices?.[0]?.message ?? {};
    const text = typeof message.content === "string" ? message.content : "";
    const rawCalls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
    const toolUses: ToolUse[] = [];
    rawCalls.forEach((call, index) => {
      const name = call.function?.name;
      if (typeof name !== "string" || name.trim() === "") return;
      const id = typeof call.id === "string" && call.id !== "" ? call.id : `call_${index}`;
      toolUses.push({ id, name: name.trim(), input: parseToolArguments(call.function?.arguments) });
    });

    const usage = payload.usage;
    return {
      text,
      toolUses,
      usage: {
        inputTokens: toCount(usage?.prompt_tokens),
        outputTokens: toCount(usage?.completion_tokens),
        cachedInputTokens: toCount(usage?.prompt_tokens_details?.cached_tokens),
      },
    };
  }
}

/** Traduce los turnos neutrales del orquestador a `messages` de OpenAI Chat Completions. */
export function toOpenAiMessages(system: string, turns: readonly Turn[]): Record<string, unknown>[] {
  const messages: Record<string, unknown>[] = [{ role: "system", content: system }];

  for (const turn of turns) {
    if (turn.role === "assistant") {
      const message: Record<string, unknown> = { role: "assistant" };
      if (turn.toolUses.length > 0) {
        message.content = turn.text === "" ? null : turn.text;
        message.tool_calls = turn.toolUses.map((use) => ({
          id: use.id,
          type: "function",
          function: { name: use.name, arguments: JSON.stringify(use.input) },
        }));
      } else {
        message.content = turn.text;
      }
      messages.push(message);
      continue;
    }

    // Turno de usuario con resultados de herramientas: cada resultado va como mensaje `tool`.
    for (const result of turn.toolResults ?? []) {
      messages.push({
        role: "tool",
        tool_call_id: result.toolUseId,
        content: result.isError ? `ERROR: ${result.content}` : result.content,
      });
    }
    if (turn.text !== undefined && turn.text !== "") {
      messages.push({ role: "user", content: turn.text });
    }
  }

  return messages;
}

/** Traduce los descriptores del MCP (JSON Schema) al formato `tools` de OpenAI. */
export function toOpenAiTools(tools: readonly ToolDescriptor[]): Record<string, unknown>[] {
  return tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema,
    },
  }));
}

/** Los proveedores devuelven los argumentos como string JSON (a veces doble-codificado): se normaliza. */
export function parseToolArguments(raw: unknown): Record<string, unknown> {
  if (typeof raw !== "string") return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPlainObject(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
}
