import { afterEach, describe, expect, it, vi } from "vitest";
import type * as ChainConfig from "./chain";

/**
 * Selección de red del cliente (migración a 31337, 2026-11-16).
 *
 * La red del proyecto es el **Anvil de producción** (`vm-blockchain`, chainId **31337**). El RPC
 * local de desarrollo/CI se resuelve por URL (localhost) apuntando a la misma cadena. La red
 * histórica de Codecrypto (Besu, 81234) solo se activa si se pide explícitamente con
 * `NEXT_PUBLIC_NETWORK=besu`.
 */

const MANAGED = ["NEXT_PUBLIC_RPC_URL", "NEXT_PUBLIC_NETWORK", "NEXT_PUBLIC_CHAIN_ID"] as const;
const saved: Record<string, string | undefined> = {};

function setEnv(values: Partial<Record<(typeof MANAGED)[number], string | undefined>>): void {
  for (const key of MANAGED) {
    if (!(key in saved)) saved[key] = process.env[key];
    const value = values[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

/** Reimporta el módulo para que vuelva a resolver la cadena con el entorno actual. */
async function loadChain(): Promise<typeof ChainConfig> {
  vi.resetModules();
  return import("./chain");
}

afterEach(() => {
  for (const key of MANAGED) {
    const value = saved[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  vi.resetModules();
});

describe("config/chain · Anvil 31337 por defecto, Besu solo por entorno", () => {
  it("con RPC remoto del proyecto (Anvil) la cadena activa es la red vigente", async () => {
    setEnv({
      NEXT_PUBLIC_RPC_URL: "https://hotel-anvil-proxy-173076294289.europe-west1.run.app",
      NEXT_PUBLIC_NETWORK: undefined,
      NEXT_PUBLIC_CHAIN_ID: "31337",
    });

    const { activeChain, isLocalRpc } = await loadChain();

    expect(isLocalRpc("https://hotel-anvil-proxy-173076294289.europe-west1.run.app")).toBe(false);
    expect(activeChain.id).toBe(31337);
    expect(activeChain.name).toBe("Anvil Hotel Marina del Sol");
    expect(activeChain.rpcUrls.default.http[0]).toBe(
      "https://hotel-anvil-proxy-173076294289.europe-west1.run.app",
    );
  });

  it("con RPC local se usa la misma cadena apuntando al RPC local", async () => {
    setEnv({
      NEXT_PUBLIC_RPC_URL: "http://127.0.0.1:8545",
      NEXT_PUBLIC_NETWORK: undefined,
      NEXT_PUBLIC_CHAIN_ID: "31337",
    });

    const { activeChain } = await loadChain();

    expect(activeChain.id).toBe(31337);
    expect(activeChain.name).toBe("Anvil Hotel Marina del Sol");
    expect(activeChain.rpcUrls.default.http[0]).toBe("http://127.0.0.1:8545");
  });

  it("NEXT_PUBLIC_NETWORK=besu activa la red histórica de Codecrypto (81234)", async () => {
    setEnv({
      NEXT_PUBLIC_RPC_URL: "https://besu.alumnos.codecrypto.academy",
      NEXT_PUBLIC_NETWORK: "besu",
      NEXT_PUBLIC_CHAIN_ID: "81234",
    });

    const { activeChain } = await loadChain();

    expect(activeChain.id).toBe(81234);
    expect(activeChain.name).toBe("Codecrypto Besu");
  });

  it("una chainId distinta (p. ej. Polygon) se declara por entorno", async () => {
    setEnv({
      NEXT_PUBLIC_RPC_URL: "https://polygon-rpc.example",
      NEXT_PUBLIC_NETWORK: undefined,
      NEXT_PUBLIC_CHAIN_ID: "137",
    });

    const { activeChain } = await loadChain();

    expect(activeChain.id).toBe(137);
    expect(activeChain.name).toContain("137");
  });
});
