import { describe, expect, it } from "vitest";
import { createPublicClient, http } from "viem";
import { anvilChain } from "@hotel/shared";
import { OpenCodeLlmClient } from "./opencode-client";
import { McpToolGateway } from "./mcp-gateway";
import { createTxValidator } from "./chain-pricing";
import { runAssistant } from "./orchestrator";
import { buildSystemPrompt } from "./prompt";
import { sanitizeConversation } from "./pii-sanitizer";
import type { ChatMessage } from "./types";

/**
 * **E2E EN VIVO** del asistente con el motor de LLM del gateway OpenCode de la plataforma
 * (cuenta txbarlovento@gmail.com) contra el MCP server real. Solo se ejecuta cuando se define
 * `LIVE_E2E=1` (nunca en CI): toca red real (gateway + RPC de Anvil + MCP).
 */

const LIVE = process.env.LIVE_E2E === "1";
const GATEWAY_URL = process.env.LLM_GATEWAY_URL ?? "http://100.125.94.21:4090";
const GATEWAY_API_KEY = process.env.LLM_GATEWAY_API_KEY ?? "";
const MCP_URL = process.env.MCP_BASE_URL ?? "http://127.0.0.1:8788/mcp";
const CONTRACT = (process.env.CONTRACT_ADDRESS ??
  "0xC28A41F67436047D26bEa3C167eEd56A9cA80866") as `0x${string}`;
const RPC_URL = process.env.RPC_URL ?? "http://100.85.239.67:8545";

describe.skipIf(!LIVE)("E2E en vivo — asistente con motor OpenCode", () => {
  it("responde una consulta de disponibilidad usando las herramientas del MCP", { timeout: 120_000 }, async () => {
    const gateway = new McpToolGateway(new URL(MCP_URL));
    const llm = new OpenCodeLlmClient({
      url: GATEWAY_URL,
      user: process.env.LLM_GATEWAY_USER ?? "opencode",
      apiKey: GATEWAY_API_KEY,
      providerId: process.env.LLM_MODEL_PROVIDER ?? "opencode-go",
      modelId: process.env.LLM_MODEL_ID ?? "claude-haiku-5-5",
    });
    const publicClient = createPublicClient({ chain: anvilChain, transport: http(RPC_URL) });
    const validatePreparedTx = createTxValidator(publicClient, {
      contractAddress: CONTRACT,
      chainId: 31337,
    });

    const messages: ChatMessage[] = [
      {
        role: "user",
        text:
          process.env.LIVE_MSG ??
          "¿Qué noches del hotel están disponibles para comprar? Dime tipos y precios.",
      },
    ];
    const sanitized = sanitizeConversation(messages);

    try {
      const result = await runAssistant(
        {
          llm,
          gateway,
          validatePreparedTx,
          system: buildSystemPrompt(new Date()),
          maxInputTokens: 6000,
          maxTurns: 12,
        },
        sanitized.messages,
      );

      console.warn("[e2e-live] toolCalls:", result.toolCalls.length, "reply:", result.reply.slice(0, 200));
      expect(result.reply.length).toBeGreaterThan(0);
      expect(result.domainToolCalls).toBeGreaterThan(0);
    } finally {
      await gateway.close().catch(() => undefined);
    }
  });
});
