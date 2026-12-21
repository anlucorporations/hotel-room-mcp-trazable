import { describe, expect, it } from "vitest";
import { OpenAiCompatibleLlmClient } from "./openai-compatible-client";
import { McpToolGateway } from "./mcp-gateway";
import { runAssistant } from "./orchestrator";
import { buildSystemPrompt } from "./prompt";
import { sanitizeConversation } from "./pii-sanitizer";
import type { ChatMessage } from "./types";

/**
 * **E2E EN VIVO** del asistente con el motor **freellmapi** (API compatible con OpenAI,
 * `https://llm-gateway-4xuv4pqhca-uc.a.run.app/v1`) contra el MCP real. Solo se ejecuta cuando se
 * define `LIVE_E2E=1` (nunca en CI): toca red real (gateway + MCP).
 *
 * Variables:
 *   LLM_GATEWAY_URL      (por defecto la URL del gateway freellmapi en GCP)
 *   LLM_GATEWAY_API_KEY  (unified key del dashboard)
 *   MCP_BASE_URL         (por defecto el MCP público de Anlu ES)
 *   LLM_MODEL_ID         (por defecto `auto`)
 */
const LIVE = process.env.LIVE_E2E === "1";
const GATEWAY_URL =
  process.env.LLM_GATEWAY_URL ?? "https://llm-gateway-4xuv4pqhca-uc.a.run.app/v1";
const GATEWAY_API_KEY = process.env.LLM_GATEWAY_API_KEY ?? "";
const MCP_URL = process.env.MCP_BASE_URL ?? "https://hotel.tail528be9.ts.net/mcp";
const MODEL = process.env.LLM_MODEL_ID ?? "auto";

describe.skipIf(!LIVE)("E2E en vivo — asistente con motor freellmapi", () => {
  it(
    "responde una consulta del hotel citando la fuente del RAG",
    { timeout: 120_000 },
    async () => {
      const gateway = new McpToolGateway(new URL(MCP_URL));
      const llm = new OpenAiCompatibleLlmClient({
        url: GATEWAY_URL,
        apiKey: GATEWAY_API_KEY,
        model: MODEL,
      });
      const messages: ChatMessage[] = [
        { role: "user", text: process.env.LIVE_MSG ?? "¿Dónde está el hotel y cómo llego?" },
      ];
      const sanitized = sanitizeConversation(messages);

      try {
        const result = await runAssistant(
          {
            llm,
            gateway,
            // En esta prueba (consulta de manual) no se prepara ninguna compra.
            validatePreparedTx: async () => ({ ok: false, reasons: ["no aplica"] }),
            system: buildSystemPrompt(new Date()),
            maxInputTokens: 6000,
            maxTurns: 12,
          },
          sanitized.messages,
        );

        console.warn(
          "[e2e-freellmapi] toolCalls:",
          result.toolCalls.map((c) => c.name).join(", ") || "(ninguna)",
          "| reply:",
          result.reply.slice(0, 300),
        );

        expect(result.reply.length).toBeGreaterThan(0);
        expect(result.domainToolCalls).toBeGreaterThan(0);
        // La herramienta concreta depende de la pregunta (manual, disponibilidad, propiedad…):
        // lo que se verifica es que el turno usó el MCP real y no respondió de memoria.
        expect(result.toolCalls.length).toBeGreaterThan(0);
      } finally {
        await gateway.close().catch(() => undefined);
      }
    },
  );
});
