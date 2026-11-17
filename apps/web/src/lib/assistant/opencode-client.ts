import type { LlmClient } from "./llm";
import type { LlmRequest, LlmResponse, ToolDescriptor, ToolUse, Turn } from "./types";

/**
 * Adaptador del puerto {@link LlmClient} sobre el **gateway LLM OpenCode** de la plataforma
 * (`vm-dsh-dev:4090`, cuenta `txbarlovento@gmail.com`; contrato en
 * `PlataformaGlobal/PARAMETROS_GLOBALES.md` §3.4 y MANUAL_ASISTENTES_V2).
 *
 * El gateway expone `POST /api/experimental/generate/text` con `{ prompt, model }` y autenticación
 * Basic (`opencode:<opcode-gateway-api-key>`). Es un endpoint **solo de texto**: no acepta un
 * parámetro de `tools` nativo. Para que el asistente conserve TODAS las funciones del MCP (catálogo,
 * precios, subastas, `buildPurchaseTx`, estancias…), este adaptador implementa el protocolo de
 * herramientas **en el prompt**:
 *
 * 1. Cuando hay herramientas, se les enseña al modelo la lista (nombre, descripción, JSON Schema) y
 *    se le pide responder ÚNICAMENTE con `{"tool_calls":[{"name","input"}]}` cuando necesite datos.
 * 2. El orquestador (que no cambia) sigue ejecutando las herramientas contra el MCP, devolviendo los
 *    resultados y re-llamando a `createMessage` hasta que el modelo responde con texto final.
 * 3. Si el modelo no devuelve JSON utilizable, la salida se trata como texto final (el orquestador
 *    ya tiene guardas deterministas para respuestas inservibles).
 *
 * Los guardrails existentes no se tocan: `validatePreparedTx` sigue validando toda compra contra el
 * precio on-chain antes del handoff y el alcance sigue fijado por el conjunto de herramientas.
 */
export interface OpenCodeLlmClientOptions {
  /** URL base del gateway, p. ej. `http://100.125.94.21:4090`. */
  readonly url: string;
  /** Usuario Basic del gateway (fijo: `opencode`). */
  readonly user: string;
  /** Secreto `opcode-gateway-api-key` (Secret Manager; nunca en repos ni `.env`). */
  readonly apiKey: string;
  /** Proveedor del modelo dentro de OpenCode (decisión del dueño: `opencode-go`). */
  readonly providerId: string;
  /** Identificador del modelo (decisión del dueño: `claude-haiku-5-5`). */
  readonly modelId: string;
  /** Timeout por llamada al gateway (el bucle de herramientas puede multiplicar el total). */
  readonly timeoutMs?: number;
  /** Punto de inyección de `fetch` para pruebas deterministas. */
  readonly fetchImpl?: typeof fetch;
}

/** `generate/text` no informa de uso; se estima a ~4 caracteres/token para la telemetría (RNF-24). */
const CHARS_PER_TOKEN = 4;

/** Un solo reintento ante una respuesta sin JSON utilizable cuando hay herramientas (guarda anti-bucle). */
const MAX_PARSE_RETRIES = 1;

/** Identificador generado para las llamadas a herramientas (el gateway no aporta id). */
function newToolUseId(seq: number): string {
  return `oc_${seq}_${Math.random().toString(36).slice(2, 10)}`;
}

export class OpenCodeLlmClient implements LlmClient {
  private readonly endpoint: string;
  private readonly authHeader: string;
  private readonly body: { readonly providerID: string; readonly id: string };
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: OpenCodeLlmClientOptions) {
    this.endpoint = `${options.url.replace(/\/+$/, "")}/api/experimental/generate/text`;
    // Básico siempre presente: el gateway lo exige para cualquier ruta de la API.
    this.authHeader = `Basic ${btoa(`${options.user}:${options.apiKey}`)}`;
    this.body = { providerID: options.providerId, id: options.modelId };
    this.timeoutMs = options.timeoutMs ?? 60_000;
    this.fetchImpl = options.fetchImpl ?? fetch.bind(globalThis);
  }

  async createMessage(request: LlmRequest): Promise<LlmResponse> {
    const hasTools = request.tools.length > 0;
    let prompt = renderPrompt(request.system, request.turns, hasTools ? request.tools : undefined);

    for (let attempt = 0; ; attempt += 1) {
      const text = await this.generate(prompt);
      const known = new Set(request.tools.map((t) => t.name));
      const parsed = hasTools ? parseToolCalls(text, known) : { text, toolUses: [], usable: true };

      if (parsed.usable) {
        return {
          text: parsed.text,
          toolUses: parsed.toolUses,
          usage: {
            inputTokens: Math.ceil(prompt.length / CHARS_PER_TOKEN),
            outputTokens: Math.ceil(text.length / CHARS_PER_TOKEN),
            cachedInputTokens: 0,
          },
        };
      }
      if (attempt >= MAX_PARSE_RETRIES) {
        // Sin JSON utilizable tras el reintento: la salida original es lo que hay (texto final).
        return {
          text,
          toolUses: [],
          usage: {
            inputTokens: Math.ceil(prompt.length / CHARS_PER_TOKEN),
            outputTokens: Math.ceil(text.length / CHARS_PER_TOKEN),
            cachedInputTokens: 0,
          },
        };
      }
      // Reintento con recordatorio explícito del formato (el modelo contestó en prosa teniendo tools).
      prompt = `${prompt}\n\n(RECORDATORIO: responde ÚNICAMENTE con el objeto JSON de tool_calls, sin texto ni bloques de código.)`;
    }
  }

  /** Una llamada HTTP al gateway; lanza en error de red/HTTP para que la ruta responda 503. */
  private async generate(prompt: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchImpl(this.endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: this.authHeader,
        },
        body: JSON.stringify({ prompt, model: this.body }),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`gateway OpenCode HTTP ${response.status}`);
      }
      const payload = (await response.json()) as { data?: { text?: unknown } };
      const text = payload?.data?.text;
      if (typeof text !== "string") {
        throw new Error("gateway OpenCode: respuesta sin data.text");
      }
      return text;
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * Serializa la conversación a texto. Los resultados de herramientas vuelven como bloques
 * `RESULTADO DE HERRAMIENTA`, con el nombre de la herramienta para dar contexto al modelo.
 */
export function renderPrompt(
  system: string,
  turns: readonly Turn[],
  tools?: readonly ToolDescriptor[],
): string {
  const parts: string[] = [];
  if (tools?.length) {
    const catalog = tools
      .map((t) => `- ${t.name}: ${t.description}\n  esquema: ${JSON.stringify(t.inputSchema)}`)
      .join("\n");
    parts.push(
      `${system}`,
      "",
      "# Herramientas disponibles",
      "",
      catalog,
      "",
      "# Protocolo de herramientas",
      "",
      [
        "Cuando necesites datos de esas herramientas o preparar una compra, responde ÚNICAMENTE con un",
        'objeto JSON de una línea con esta forma exacta: {"tool_calls":[{"name":"<nombre>","input":{…}}]}',
        "para TODAS las llamadas que necesites en este turno, sin texto adicional y sin bloques de código.",
        "Cuando ya tengas todos los datos necesarios, responde con texto normal para el usuario (sin JSON).",
        "No inventes resultados de herramientas: si falta un dato, pide la llamada correspondiente.",
      ].join("\n"),
    );
  } else {
    parts.push(system);
  }

  for (const turn of turns) {
    if (turn.role === "assistant") {
      if (turn.text) parts.push(`ASISTENTE: ${turn.text}`);
      if (turn.toolUses.length > 0) {
        const calls = turn.toolUses
          .map((tu) => JSON.stringify({ name: tu.name, input: tu.input }))
          .join(", ");
        parts.push(`ASISTENTE (llamadas emitidas): [${calls}]`);
      }
    } else {
      if (turn.text) parts.push(`USUARIO: ${turn.text}`);
      for (const r of turn.toolResults ?? []) {
        parts.push(
          `RESULTADO DE HERRAMIENTA (${r.toolUseId}${r.isError ? ", error" : ""}): ${r.content}`,
        );
      }
    }
  }

  if (tools?.length) {
    parts.push(
      "",
      "Responde ahora con el objeto JSON de tool_calls o con tu respuesta final en texto.",
    );
  }
  return parts.join("\n");
}

export interface ParsedToolCalls {
  readonly text: string;
  readonly toolUses: readonly ToolUse[];
  /** `false` = la salida era un intento de llamada malformado (merece reintento con recordatorio). */
  readonly usable: boolean;
}

/**
 * Extrae `tool_calls` de la salida del modelo. Tolera bloques de código ```json y prosa alrededor.
 * Solo acepta llamadas a herramientas CONOCIDAS (las del turno); las desconocidas se descartan para
 * que una alucinación de nombre no llegue al MCP.
 */
export function parseToolCalls(
  text: string,
  knownNames?: ReadonlySet<string>,
): ParsedToolCalls {
  const trimmed = text.trim();
  if (!trimmed) return { text: "", toolUses: [], usable: false };

  const candidate = extractJsonCandidate(trimmed);
  if (!candidate) return { text: trimmed, toolUses: [], usable: true };

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    return { text: trimmed, toolUses: [], usable: true };
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.tool_calls) || parsed.tool_calls.length === 0) {
    return { text: trimmed, toolUses: [], usable: true };
  }

  const toolUses: ToolUse[] = [];
  let seq = 0;
  for (const raw of parsed.tool_calls) {
    if (!isRecord(raw) || typeof raw.name !== "string" || raw.name.trim() === "") continue;
    const name = raw.name.trim();
    // Una alucinación de nombre no llega al MCP: se descarta (y si no queda ninguna, reintento).
    if (knownNames && !knownNames.has(name)) continue;
    // `input` ausente o no-objeto se normaliza a {}: el MCP valida el esquema igualmente.
    const input = isRecord(raw.input) ? raw.input : {};
    toolUses.push({ id: newToolUseId(++seq), name, input });
  }
  if (toolUses.length === 0) {
    // Había JSON con tool_calls pero todas inválidas: se reintentará con el recordatorio.
    return { text: trimmed, toolUses: [], usable: false };
  }
  // El texto sobrante alrededor del JSON no es para el usuario cuando el modelo estaba llamando.
  const remainder = trimmed.replace(candidate, "").trim();
  return { text: remainder, toolUses, usable: true };
}

/** Primer candidato JSON entre el primer `{` y el último `}` de la salida. */
function extractJsonCandidate(text: string): string | null {
  // Un bloque de código cercado tiene prioridad: es la forma que más fuerza al formato.
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const fencedBody = fenced?.[1];
  const source = fencedBody !== undefined && fencedBody.includes("{") ? fencedBody : text;
  const start = source.indexOf("{");
  const end = source.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  return source.slice(start, end + 1);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
