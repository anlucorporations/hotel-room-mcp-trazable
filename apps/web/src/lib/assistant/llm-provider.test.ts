import { describe, expect, it } from "vitest";
import { AnthropicLlmClient } from "./anthropic-client";
import {
  DEFAULT_ANTHROPIC_MODEL,
  DEFAULT_FREELM_MODEL,
  DEFAULT_OPENCODE_MODEL,
  DEFAULT_VERTEX_LOCATION,
  DEFAULT_VERTEX_MODEL,
  createLlmClient,
} from "./llm-provider";
import { OpenCodeLlmClient } from "./opencode-client";
import { OpenAiCompatibleLlmClient } from "./openai-compatible-client";
import { VercelAiLlmClient } from "./vercel-ai-client";

describe("createLlmClient", () => {
  it("por defecto compone Vertex con el modelo y la región UE de la propuesta", async () => {
    const result = await createLlmClient({ GOOGLE_CLOUD_PROJECT: "hotel-mcp" });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.provider).toBe("vertex");
    expect(result.model).toBe(DEFAULT_VERTEX_MODEL);
    expect(result.location).toBe(DEFAULT_VERTEX_LOCATION);
    expect(result.client).toBeInstanceOf(VercelAiLlmClient);
  });

  it("respeta las variables VERTEX_MODEL y VERTEX_LOCATION", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "vertex",
      GOOGLE_CLOUD_PROJECT: "hotel-mcp",
      VERTEX_MODEL: "gemini-2.5-flash",
      VERTEX_LOCATION: "us-central1",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.model).toBe("gemini-2.5-flash");
    expect(result.location).toBe("us-central1");
  });

  it("acepta GCLOUD_PROJECT y GOOGLE_VERTEX_PROJECT como alternativas al proyecto explícito", async () => {
    await expect(createLlmClient({ GCLOUD_PROJECT: "hotel-mcp" })).resolves.toMatchObject({ ok: true });
    await expect(createLlmClient({ GOOGLE_VERTEX_PROJECT: "hotel-mcp" })).resolves.toMatchObject({
      ok: true,
    });
  });

  it("falla EN CERRADO si no hay proyecto: la ruta responde 503, no un 500", async () => {
    const result = await createLlmClient({ ASSISTANT_PROVIDER: "vertex" });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason.toLowerCase()).toContain("project");
  });

  it("con ASSISTANT_PROVIDER=anthropic y clave, devuelve el cliente de Anthropic", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "anthropic",
      ANTHROPIC_API_KEY: "sk-ant-de-prueba",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.provider).toBe("anthropic");
    expect(result.model).toBe(DEFAULT_ANTHROPIC_MODEL);
    expect(result.client).toBeInstanceOf(AnthropicLlmClient);
  });

  it("falla en cerrado si se pide Anthropic sin clave (el endpoint responde 503)", async () => {
    const result = await createLlmClient({ ASSISTANT_PROVIDER: "anthropic" });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain("ANTHROPIC_API_KEY");
  });

  it("rechaza un proveedor desconocido en lugar de adivinar", async () => {
    const result = await createLlmClient({ ASSISTANT_PROVIDER: "openai" });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain("openai");
  });

  it("normaliza mayúsculas y espacios del conmutador", async () => {
    const result = await createLlmClient({ ASSISTANT_PROVIDER: "  VERTEX  ", GOOGLE_CLOUD_PROJECT: "hotel-mcp" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.provider).toBe("vertex");
  });

  it("con ASSISTANT_PROVIDER=opencode y gateway completo, devuelve el cliente OpenCode", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "opencode",
      LLM_GATEWAY_URL: "http://100.125.94.21:4090",
      LLM_GATEWAY_API_KEY: "clave-de-prueba",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.provider).toBe("opencode");
    expect(result.model).toBe(DEFAULT_OPENCODE_MODEL);
    expect(result.client).toBeInstanceOf(OpenCodeLlmClient);
  });

  it("respeta LLM_MODEL_PROVIDER y LLM_MODEL_ID (contrato MANUAL_ASISTENTES_V2)", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "opencode",
      LLM_GATEWAY_URL: "http://gateway:4090",
      LLM_GATEWAY_API_KEY: "k",
      LLM_MODEL_PROVIDER: "opencode-go",
      LLM_MODEL_ID: "glm-5.3-flash",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.model).toBe("glm-5.3-flash");
  });

  it("acepta GATEWAY_AUTH_KEY como alternativa al secreto montado en Cloud Run", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "opencode",
      LLM_GATEWAY_URL: "http://gateway:4090",
      GATEWAY_AUTH_KEY: "k",
    });
    expect(result.ok).toBe(true);
  });

  it("falla EN CERRADO sin URL del gateway (la ruta responde 503)", async () => {
    const result = await createLlmClient({ ASSISTANT_PROVIDER: "opencode", LLM_GATEWAY_API_KEY: "k" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain("LLM_GATEWAY_URL");
  });

  it("falla EN CERRADO sin clave del gateway (secreto opcode-gateway-api-key)", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "opencode",
      LLM_GATEWAY_URL: "http://gateway:4090",
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain("LLM_GATEWAY_API_KEY");
  });
});

describe("ramas de borde del proveedor", () => {
  it("usa el modelo de Anthropic indicado por entorno", async () => {
    const resultado = await createLlmClient({
      ASSISTANT_PROVIDER: "anthropic",
      ANTHROPIC_API_KEY: "sk-de-prueba",
      ANTHROPIC_MODEL: "claude-de-prueba",
    } as never);

    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.model).toBe("claude-de-prueba");
  });

  it("tolera valores numéricos malformados del entorno (usa los por defecto)", async () => {
    const resultado = await createLlmClient({
      GOOGLE_CLOUD_PROJECT: "hotel-mcp",
      VERTEX_MAX_OUTPUT_TOKENS: "no-es-un-numero",
      VERTEX_THINKING_BUDGET: "tampoco",
    } as never);

    // Lo que importa: la composición no se rompe por una variable mal escrita.
    expect(resultado.ok).toBe(true);
  });
});

describe("valores numéricos límite del entorno", () => {
  it("un tope de salida de 0 se ignora (el adaptador aplica su valor por defecto)", async () => {
    const resultado = await createLlmClient({ GOOGLE_CLOUD_PROJECT: "hotel-mcp", VERTEX_MAX_OUTPUT_TOKENS: "0" } as never);

    expect(resultado.ok).toBe(true);
  });

  it("un presupuesto de razonamiento negativo se ignora", async () => {
    const resultado = await createLlmClient({ GOOGLE_CLOUD_PROJECT: "hotel-mcp", VERTEX_THINKING_BUDGET: "-1" } as never);

    expect(resultado.ok).toBe(true);
  });
});

describe("createLlmClient — motor freellmapi (API compatible con OpenAI)", () => {
  it("con ASSISTANT_PROVIDER=freellmapi y gateway completo, devuelve el cliente OpenAI-compatible", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "freellmapi",
      FREELM_API_URL: "https://llm-gateway.example/v1",
      FREELM_API_KEY: "freellmapi-test",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.provider).toBe("freellmapi");
    expect(result.model).toBe(DEFAULT_FREELM_MODEL);
    expect(result.client).toBeInstanceOf(OpenAiCompatibleLlmClient);
  });

  it("acepta LLM_GATEWAY_URL/LLM_GATEWAY_API_KEY como alternativa", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "freellmapi",
      LLM_GATEWAY_URL: "https://llm-gateway.example/v1",
      LLM_GATEWAY_API_KEY: "k",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.model).toBe(DEFAULT_FREELM_MODEL);
  });

  it("usa el modo auto de freellmapi y NO hereda LLM_MODEL_ID (que es de OpenCode)", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "freellmapi",
      FREELM_API_URL: "https://llm-gateway.example/v1",
      FREELM_API_KEY: "freellmapi-test",
      LLM_MODEL_ID: "minimaxai/minimax-m3.1-flash",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.model).toBe("auto");
  });

  it("respeta FREELM_MODEL si se fija explícitamente", async () => {
    const result = await createLlmClient({
      ASSISTANT_PROVIDER: "freellmapi",
      FREELM_API_URL: "https://llm-gateway.example/v1",
      FREELM_API_KEY: "freellmapi-test",
      FREELM_MODEL: "auto:smart",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.model).toBe("auto:smart");
  });

  it("falla en cerrado si falta URL o clave", async () => {
    const sinNada = await createLlmClient({ ASSISTANT_PROVIDER: "freellmapi" });
    expect(sinNada.ok).toBe(false);

    const sinClave = await createLlmClient({
      ASSISTANT_PROVIDER: "freellmapi",
      FREELM_API_URL: "https://llm-gateway.example/v1",
    });
    expect(sinClave.ok).toBe(false);
    if (!sinClave.ok) expect(sinClave.reason).toContain("FREELM_API_KEY");
  });
});
