import { describe, expect, it, vi } from "vitest";
import {
  OpenCodeLlmClient,
  parseToolCalls,
  renderPrompt,
  type OpenCodeLlmClientOptions,
} from "./opencode-client";
import type { LlmRequest, Turn } from "./types";

/** Doble de `fetch` que responde con la salida del gateway. */
function fetchOk(text: string): typeof fetch {
  return vi.fn(async () =>
    new Response(JSON.stringify({ data: { text } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  ) as unknown as typeof fetch;
}

function client(fetchImpl: typeof fetch): OpenCodeLlmClient {
  const options: OpenCodeLlmClientOptions = {
    url: "http://100.125.94.21:4090/",
    user: "opencode",
    apiKey: "secreto-de-prueba",
    providerId: "opencode-go",
    modelId: "claude-haiku-5-5",
    fetchImpl,
  };
  return new OpenCodeLlmClient(options);
}

const TOOL = {
  name: "getAvailability",
  description: "Consulta noches disponibles",
  inputSchema: { type: "object", properties: { nights: { type: "array" } } },
};

describe("OpenCodeLlmClient", () => {
  it("llama al endpoint del gateway con Basic auth y el modelo del dueño", async () => {
    const f = fetchOk("Hola, respondo en texto");
    const result = await client(f).createMessage({
      system: "Eres el asistente del hotel.",
      turns: [{ role: "user", text: "¿Qué habitaciones hay?" }],
      tools: [],
    });

    expect(result.text).toBe("Hola, respondo en texto");
    expect(result.toolUses).toEqual([]);
    const fetchMock = f as unknown as ReturnType<typeof vi.fn>;
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://100.125.94.21:4090/api/experimental/generate/text");
    expect((init.headers as Record<string, string>).authorization).toBe(
      `Basic ${btoa("opencode:secreto-de-prueba")}`,
    );
    const body = JSON.parse(init.body as string) as {
      prompt: string;
      model: { providerID: string; id: string };
    };
    expect(body.model).toEqual({ providerID: "opencode-go", id: "claude-haiku-5-5" });
    expect(body.prompt).toContain("USUARIO: ¿Qué habitaciones hay?");
  });

  it("con herramientas, emite toolUses cuando el modelo responde con el JSON del protocolo", async () => {
    const f = fetchOk('{"tool_calls":[{"name":"getAvailability","input":{"nights":[20261120]}}]}');
    const result = await client(f).createMessage({
      system: "Eres el asistente del hotel.",
      turns: [{ role: "user", text: "Noches libres el 20/11" }],
      tools: [TOOL],
    });

    expect(result.toolUses).toHaveLength(1);
    expect(result.toolUses[0]?.name).toBe("getAvailability");
    expect(result.toolUses[0]?.input).toEqual({ nights: [20261120] });
    expect(result.toolUses[0]?.id ?? "").toMatch(/^oc_/);
  });

  it("tolera el JSON cercado en un bloque de código", async () => {
    const f = fetchOk('```json\n{"tool_calls":[{"name":"getAvailability","input":{}}]}\n```');
    const result = await client(f).createMessage({
      system: "s",
      turns: [{ role: "user", text: "u" }],
      tools: [TOOL],
    });
    expect(result.toolUses).toHaveLength(1);
    expect(result.toolUses[0]?.input).toEqual({});
  });

  it("descarta las llamadas a herramientas desconocidas y reintenta con recordatorio", async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { text: '{"tool_calls":[{"name":"borrarTodo"}]}' } })),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ data: { text: '{"tool_calls":[{"name":"getAvailability","input":{}}]}' } }),
        ),
      ) as unknown as typeof fetch;

    const result = await client(f).createMessage({
      system: "s",
      turns: [{ role: "user", text: "u" }],
      tools: [TOOL],
    });

    expect(result.toolUses).toHaveLength(1);
    expect(result.toolUses[0]?.name).toBe("getAvailability");
    expect((f as unknown as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(
      (f as unknown as ReturnType<typeof vi.fn>).mock.calls[1]?.[1]?.body as string,
    ) as { prompt: string };
    expect(secondBody.prompt).toContain("RECORDATORIO");
  });

  it("sin JSON utilizable tras el reintento, devuelve el texto como respuesta final", async () => {
    const f = fetchOk("No entiendo el formato, respondo en prosa.");
    const result = await client(f).createMessage({
      system: "s",
      turns: [{ role: "user", text: "u" }],
      tools: [TOOL],
    });
    expect(result.text).toContain("prosa");
    expect(result.toolUses).toEqual([]);
  });

  it("lanza en error HTTP del gateway (la ruta responde 503)", async () => {
    const f = vi.fn(async () => new Response("boom", { status: 502 })) as unknown as typeof fetch;
    await expect(
      client(f).createMessage({ system: "s", turns: [], tools: [] }),
    ).rejects.toThrow(/HTTP 502/);
  });

  it("serializa los resultados de herramientas en el prompt para el siguiente turno", () => {
    const turns: Turn[] = [
      { role: "user", text: "u" },
      { role: "assistant", text: "", toolUses: [{ id: "oc_1", name: "getAvailability", input: {} }] },
      {
        role: "user",
        toolResults: [{ toolUseId: "oc_1", content: "[{tokenId:1}]", isError: false }],
      },
    ];
    const prompt = renderPrompt("sys", turns, [TOOL]);
    expect(prompt).toContain("RESULTADO DE HERRAMIENTA (oc_1): [{tokenId:1}]");
    expect(prompt).toContain("# Protocolo de herramientas");
    expect(prompt).toContain("getAvailability");
  });
});

describe("parseToolCalls", () => {
  it("devuelve el texto íntegro cuando no hay JSON", () => {
    const parsed = parseToolCalls("Buenas tardes, ¿qué desea?");
    expect(parsed.text).toBe("Buenas tardes, ¿qué desea?");
    expect(parsed.toolUses).toEqual([]);
    expect(parsed.usable).toBe(true);
  });

  it("marca como no utilizable un JSON de tool_calls todas inválidas", () => {
    const parsed = parseToolCalls('{"tool_calls":[{"name":"  "}]}');
    expect(parsed.usable).toBe(false);
  });
});

describe("LlmRequest completo — smoketest del render", () => {
  it("no filtra el system fuera de su sitio y cierra con la instrucción de respuesta", () => {
    const request: LlmRequest = {
      system: "PROMPT-SECRETO",
      turns: [{ role: "user", text: "hola" }],
      tools: [TOOL],
    };
    const prompt = renderPrompt(request.system, request.turns, request.tools);
    expect(prompt.startsWith("PROMPT-SECRETO")).toBe(true);
    expect(prompt.endsWith("Responde ahora con el objeto JSON de tool_calls o con tu respuesta final en texto.")).toBe(true);
  });
});
