import { afterEach, describe, expect, it } from "vitest";
import { createLogger } from "./logger";

const previousLevel = process.env.LOG_LEVEL;

afterEach(() => {
  if (previousLevel === undefined) delete process.env.LOG_LEVEL;
  else process.env.LOG_LEVEL = previousLevel;
});

describe("logger del worker", () => {
  it("usa nivel info por defecto", () => {
    delete process.env.LOG_LEVEL;
    expect(createLogger("worker").level).toBe("info");
  });

  it("respeta LOG_LEVEL", () => {
    process.env.LOG_LEVEL = "warn";
    expect(createLogger("worker").level).toBe("warn");
  });
});
