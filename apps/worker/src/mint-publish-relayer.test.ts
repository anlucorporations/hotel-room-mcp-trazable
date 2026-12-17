import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as ViemModule from "viem";

const { walletClient, publicClient } = vi.hoisted(() => ({
  walletClient: { writeContract: vi.fn() },
  publicClient: {
    readContract: vi.fn(),
    waitForTransactionReceipt: vi.fn(),
  },
}));

vi.mock("viem", async (importOriginal) => ({
  ...(await importOriginal<typeof ViemModule>()),
  http: vi.fn(() => ({ type: "http" })),
  createWalletClient: vi.fn(() => walletClient),
  createPublicClient: vi.fn(() => publicClient),
}));

const { ViemPublishMinter, assertContentHash } = await import("./mint-publish-relayer");
const { anvilChain } = await import("@hotel/shared");

const CONTRACT = "0x0000000000000000000000000000000000000a11" as const;
const PRIVATE_KEY =
  "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d" as const;
const TX_HASH = `0x${"cd".repeat(32)}` as const;
const OWNER = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const CONTENT_HASH = `0x${"ef".repeat(32)}` as const;

function makeMinter(
  options: {
    readonly gasPriceWei?: bigint;
    readonly gasLimit?: bigint;
    readonly confirmations?: number;
    readonly timeoutMs?: number;
  } = {},
) {
  return new ViemPublishMinter({
    rpcUrl: "http://127.0.0.1:8545",
    contractAddress: CONTRACT,
    chain: anvilChain,
    privateKey: PRIVATE_KEY,
    ...options,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  walletClient.writeContract.mockResolvedValue(TX_HASH);
  publicClient.waitForTransactionReceipt.mockResolvedValue({ status: "success" });
  publicClient.readContract.mockResolvedValue(true);
});

describe("ViemPublishMinter", () => {
  it("expone la dirección de la hot wallet", () => {
    expect(makeMinter().address).toMatch(/^0x[0-9a-fA-F]{40}$/);
  });

  it("consulta si una habitación está registrada", async () => {
    await expect(makeMinter().isRoomRegistered(101)).resolves.toBe(true);
    expect(publicClient.readContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: CONTRACT,
        functionName: "isRoomRegistered",
        args: [101n],
      }),
    );
  });

  it("hasNight devuelve true si ownerOf responde y false si revierte", async () => {
    const minter = makeMinter();
    await expect(minter.hasNight("11620261110")).resolves.toBe(true);

    publicClient.readContract.mockRejectedValue(new Error("ERC721: invalid token ID"));
    await expect(minter.hasNight("11620261110")).resolves.toBe(false);
  });

  it("ownerOf devuelve el dueño o null si no existe", async () => {
    const minter = makeMinter();
    publicClient.readContract.mockResolvedValue(OWNER);
    await expect(minter.ownerOf("11620261110")).resolves.toBe(OWNER);

    publicClient.readContract.mockRejectedValue(new Error("not found"));
    await expect(minter.ownerOf("11620261110")).resolves.toBeNull();
  });

  it("registerRoom envía la tx con gas legado y espera el recibo", async () => {
    const minter = makeMinter({ gasPriceWei: 2_000n, gasLimit: 700_000n });

    await expect(minter.registerRoom(101, "Simple")).resolves.toBe(TX_HASH);
    expect(walletClient.writeContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: CONTRACT,
        functionName: "registerRoom",
        args: [101n, "Simple"],
        gasPrice: 2_000n,
        gas: 700_000n,
      }),
    );
    expect(publicClient.waitForTransactionReceipt).toHaveBeenCalledWith({
      hash: TX_HASH,
      confirmations: 1,
    });
  });

  it("publishRoom envía la huella de contenido", async () => {
    await expect(makeMinter().publishRoom(101, CONTENT_HASH)).resolves.toBe(TX_HASH);
    expect(walletClient.writeContract).toHaveBeenCalledWith(
      expect.objectContaining({
        functionName: "publishRoom",
        args: [101n, CONTENT_HASH],
      }),
    );
  });

  it("respeta las confirmaciones y el timeout configurados", async () => {
    const minter = makeMinter({ confirmations: 3, timeoutMs: 1_234 });

    await minter.registerRoom(101, "Simple");

    expect(publicClient.waitForTransactionReceipt).toHaveBeenCalledWith({
      hash: TX_HASH,
      confirmations: 3,
    });
  });

  it("mintNight acuña la noche y devuelve dueño y tokenId", async () => {
    publicClient.readContract.mockResolvedValue(OWNER);

    const result = await makeMinter().mintNight({
      roomNumber: 116,
      dateYYYYMMDD: 20261110,
      priceWei: 100_000_000_000_000_000n,
      metadataURI: "ipfs://metadata",
    });

    expect(result).toEqual({ tokenId: "11620261110", txHash: TX_HASH, owner: OWNER });
    expect(walletClient.writeContract).toHaveBeenCalledWith(
      expect.objectContaining({
        functionName: "mint",
        args: [116n, 20261110n, 100_000_000_000_000_000n, "ipfs://metadata"],
      }),
    );
  });

  it("mintNight falla si la noche no aparece on-chain tras el minteo", async () => {
    publicClient.readContract.mockRejectedValue(new Error("not found"));
    await expect(
      makeMinter().mintNight({
        roomNumber: 116,
        dateYYYYMMDD: 20261110,
        priceWei: 1n,
        metadataURI: "ipfs://metadata",
      }),
    ).rejects.toThrow("no aparece on-chain");
  });

  it("propaga una transacción revertida", async () => {
    publicClient.waitForTransactionReceipt.mockResolvedValue({ status: "reverted" });
    await expect(makeMinter().registerRoom(101, "Simple")).rejects.toThrow("revirtió");
  });

  it("corta una llamada RPC que no responde por timeout", async () => {
    publicClient.readContract.mockReturnValue(new Promise(() => undefined));
    await expect(makeMinter({ timeoutMs: 5 }).isRoomRegistered(101)).rejects.toThrow(
      "timeout tras 5 ms",
    );
  });

  it("valida la huella de contenido", () => {
    expect(assertContentHash(CONTENT_HASH)).toBe(CONTENT_HASH);
    expect(() => assertContentHash("0x123")).toThrow("contentHash inválido");
  });
});
