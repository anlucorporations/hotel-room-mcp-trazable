import { describe, expect, it } from "vitest";
import { formatBuildDate } from "./version";

/**
 * Formato de la fecha de build (2026-11-20).
 *
 * La navbar muestra la fecha **DD/MM/AAAA**. El pipeline la emite ya en ese formato, pero la
 * función también acepta ISO por si alguien la inyecta a mano; lo que no debe pasar nunca es
 * que la interfaz muestre un `Invalid Date` o una fecha en blanco que parezca un dato.
 */
describe("Fecha de build · formato DD/MM/AAAA", () => {
  it("respeta el formato que ya emite el pipeline", () => {
    expect(formatBuildDate("20/11/2026")).toBe("20/11/2026");
  });

  it("convierte una fecha ISO", () => {
    expect(formatBuildDate("2026-11-20")).toBe("20/11/2026");
    expect(formatBuildDate("2026-11-20T18:30:00Z")).toBe("20/11/2026");
  });

  it("devuelve vacío ante un valor no reconocible (nunca «Invalid Date»)", () => {
    expect(formatBuildDate("")).toBe("");
    expect(formatBuildDate("   ")).toBe("");
    expect(formatBuildDate("hace un rato")).toBe("");
    expect(formatBuildDate("20-11-2026")).toBe("");
  });
});
