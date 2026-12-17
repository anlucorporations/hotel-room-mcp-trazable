import { describe, expect, it } from "vitest";
import { deploymentSchema } from "./schema";

const ADDRESS = "0x0000000000000000000000000000000000000001";
const HASH = `0x${"a".repeat(64)}`;

const base = {
  chainId: 31337,
  address: ADDRESS,
  deploymentBlock: 1,
  abiHash: HASH,
};

describe("registro de despliegue", () => {
  it("acepta un registro mínimo sin operations ni auction", () => {
    expect(deploymentSchema.parse(base)).toEqual(base);
  });

  it("acepta operations y auction opcionales", () => {
    const parsed = deploymentSchema.parse({
      ...base,
      operations: { address: ADDRESS, deploymentBlock: 2, abiHash: HASH },
      auction: { address: ADDRESS, deploymentBlock: 3, abiHash: HASH },
    });

    expect(parsed.operations?.deploymentBlock).toBe(2);
    expect(parsed.auction?.deploymentBlock).toBe(3);
  });

  it("rechaza una subasta con dirección inválida", () => {
    expect(() =>
      deploymentSchema.parse({
        ...base,
        auction: { address: "0x123", deploymentBlock: 3, abiHash: HASH },
      }),
    ).toThrow();
  });
});
