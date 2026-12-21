import { describe, expect, it, vi } from "vitest";
import {
  OpenAiCompatibleLlmClient,
  parseToolArguments,
  toOpenAiMessages,
  toOpenAiTools,
} from "./openai-compatible-client";
import type { LlmRequest } from "./types";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("toOpenAiMessages", () => {
  it("traduce system, usuario, asistente y resultados de herramienta", () => {
    const messages = toOpenAiMessages("eres el asistente", [
      { role: "user", text: "¿dónde está el hotel?" },
      {
        role: "assistant",
        text: "",
        toolUses: [{ id: "call_1", name: "searchHotelManuals", input: { query: "ubicación" } }],
      },
      {
        role: "user",
        toolResults: [{ toolUseId: "call_1", content: '{"hits":[]}' }],
      },
      { role: "assistant", text: "En la costa.", toolUses: [] },
    ]);

    expect(messages[0]).toEqual({ role: "system", content: "eres el asistente" });
    expect(messages[1]).toEqual({ role: "user", content: "¿dónde está el hotel?" });
    expect(messages[2]).toEqual({
      role: "assistant",
      content: null,
      tool_calls: [
        {
          id: "call_1",
          type: "function",
          function: { name: "searchHotelManuals", arguments: '{"query":"ubicación"}' },
        },
      ],
    });
    expect(messages[3]).toEqual({ role: "tool", tool_call_id: "call_1", content: '{"hits":[]}' });
    expect(messages[4]).toEqual({ role: "assistant", content: "En la costa." });
  });

  it("marca los resultados de herramienta con error", () => {
    const messages = toOpenAiMessages("s", [
      {
        role: "user",
        toolResults: [{ toolUseId: "call_1", content: "STAY_NOT_AVAILABLE", isError: true }],
      },
    ]);
    expect(messages[1]).toMatchObject({ role: "tool", content: "ERROR: STAY_NOT_AVAILABLE" });
  });
});

describe("toOpenAiTools", () => {
  it("expone nombre, descripción y JSON Schema como function tool", () => {
    const tools = toOpenAiTools([
      {
        name: "searchHotelManuals",
        description: "Busca en los manuales",
        inputSchema: { type: "object", properties: { query: { type: "string" } } },
      },
    ]);
    expect(tools).toEqual([
      {
        type: "function",
        function: {
          name: "searchHotelManuals",
          description: "Busca en los manuales",
          parameters: { type: "object", properties: { query: { type: "string" } } },
        },
      },
    ]);
  });
});

describe("parseToolArguments", () => {
  it("parsea JSON a objeto y tolera valores inválidos", () => {
    expect(parseToolArguments('{"room":3,"date":20260615}')).toEqual({ room: 3, date: 20260615 });
    expect(parseToolArguments("no-json")).toEqual({});
    expect(parseToolArguments("[]")).toEqual({});
    expect(parseToolArguments(undefined)).toEqual({});
  });
});

describe("OpenAiCompatibleLlmClient", () => {
  it("llama a /chat/completions con Bearer, tools y devuelve tool_calls + uso", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        choices: [
          {
            message: {
              content: null,
              tool_calls: [
                {
                  id: "call_abc",
                  type: "function",
                  function: { name: "searchHotelManuals", arguments: '{"query":"comisión"}' },
                },
              ],
            },
          },
        ],
        usage: { prompt_tokens: 120, completion_tokens: 30, prompt_tokens_details: { cached_tokens: 10 } },
      }),
    );

    const client = new OpenAiCompatibleLlmClient({
      url: "https://llm-gateway.example/v1/",
      apiKey: "freellmapi-test",
      model: "auto",
      fetchImpl,
    });
    const request: LlmRequest = {
      system: "sistema",
      turns: [{ role: "user", text: "¿comisión de reventa?" }],
      tools: [{ name: "searchHotelManuals", description: "d", inputSchema: { type: "object" } }],
    };

    const result = await client.createMessage(request);

    expect(result.text).toBe("");
    expect(result.toolUses).toEqual([
      { id: "call_abc", name: "searchHotelManuals", input: { query: "comisión" } },
    ]);
    expect(result.usage).toEqual({ inputTokens: 120, outputTokens: 30, cachedInputTokens: 10 });

    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(String(url)).toBe("https://llm-gateway.example/v1/chat/completions");
    expect((init?.headers as Record<string, string>).authorization).toBe("Bearer freellmapi-test");
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.model).toBe("auto");
    expect(body.tool_choice).toBe("auto");
    expect(body.tools).toHaveLength(1);
  });

  it("devuelve texto final cuando no hay tool_calls", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({ choices: [{ message: { content: "Hola" } }], usage: { prompt_tokens: 5, completion_tokens: 2 } }),
    );
    const client = new OpenAiCompatibleLlmClient({
      url: "https://g/v1",
      apiKey: "k",
      model: "auto",
      fetchImpl,
    });
    const result = await client.createMessage({ system: "s", turns: [], tools: [] });
    expect(result.text).toBe("Hola");
    expect(result.toolUses).toEqual([]);
  });

  it("lanza si el gateway responde error HTTP (la ruta lo convierte en 503)", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ error: "x" }, 429));
    const client = new OpenAiCompatibleLlmClient({
      url: "https://g/v1",
      apiKey: "k",
      model: "auto",
      fetchImpl,
    });
    await expect(client.createMessage({ system: "s", turns: [], tools: [] })).rejects.toThrow(/429/);
  });
});
