import { afterEach, describe, expect, it, vi } from "vitest";
import { logError, logWarn } from "./logging";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("logging web", () => {
  it("emite JSON con timestamp, nivel y servicio", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logError("[API] GET:", new Error("fallo"));

    const line = String(spy.mock.calls[0]?.[0] ?? "");
    const entry = JSON.parse(line) as Record<string, unknown>;
    expect(entry.level).toBe("error");
    expect(entry.service).toBe("web");
    expect(entry.message).toBe("[API] GET:");
    expect(String(entry.timestamp)).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(entry.error).toMatchObject({ name: "Error", message: "fallo" });
  });

  it("preserva los campos de una línea JSON ya estructurada", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    logWarn(JSON.stringify({ event: "assistant_request", model: "modelo" }));

    const entry = JSON.parse(String(spy.mock.calls[0]?.[0] ?? "")) as Record<string, unknown>;
    expect(entry.event).toBe("assistant_request");
    expect(entry.model).toBe("modelo");
    expect(entry.message).toBe("assistant_request");
  });

  it("redacta secretos básicos en el mensaje", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logError("password=secreto postgresql://usuario:clave@host/db");

    const entry = JSON.parse(String(spy.mock.calls[0]?.[0] ?? "")) as Record<string, unknown>;
    expect(String(entry.message)).not.toContain("secreto");
    expect(String(entry.message)).not.toContain("clave");
  });
});
