import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** Guardián del terminal (F5): rutas, oráculos, sin datos sensibles y i18n. */
const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const read = (p: string): string => readFileSync(p, "utf8");

describe("Terminal de mantenimiento · estructura (F5)", () => {
  it("existen páginas, componentes y APIs del ciclo", () => {
    for (const path of [
      "src/app/terminal/layout.tsx",
      "src/app/terminal/page.tsx",
      "src/app/terminal/reportar/page.tsx",
      "src/app/terminal/cambiar-pin/page.tsx",
      "src/components/terminal/PinPad.tsx",
      "src/components/terminal/TerminalBoard.tsx",
      "src/components/terminal/TerminalReportForm.tsx",
      "src/app/api/terminal/auth/route.ts",
      "src/app/api/terminal/auth/change-pin/route.ts",
      "src/app/api/terminal/tasks/route.ts",
      "src/app/api/terminal/incidents/route.ts",
    ]) {
      expect(existsSync(`${ROOT}${path}`), path).toBe(true);
    }
  });

  it("usa los data-testid del plan y la puerta de sesión", () => {
    expect(read(`${ROOT}src/components/terminal/PinPad.tsx`)).toContain('data-testid="terminal-pin"');
    expect(read(`${ROOT}src/components/terminal/TerminalBoard.tsx`)).toContain('data-testid="terminal-board"');
    expect(read(`${ROOT}src/components/terminal/TerminalLogin.tsx`)).toContain('data-testid="terminal-offline"');
    const layout = read(`${ROOT}src/app/terminal/layout.tsx`);
    expect(layout).toContain("readTerminalSessionFromCookieHeader");
    expect(layout).toContain("<TerminalLogin />");
  });

  it("el DTO del terminal no expone importes, huéspedes ni configuración (D-C35)", () => {
    const route = read(`${ROOT}src/app/api/terminal/tasks/route.ts`);
    // Los comentarios del DTO pueden nombrar lo que se excluye; el criterio es que no se serialicen
    // esos campos en la respuesta.
    expect(route).not.toMatch(/amountCents\s*:|priceWei\s*:/);
    expect(route).not.toMatch(/guestName|guestEmail/);
    expect(read(`${ROOT}src/components/terminal/TerminalBoard.tsx`)).not.toContain("@hotel/shared");
    expect(read(`${ROOT}src/components/terminal/PinPad.tsx`)).toContain('"use client"');
  });

  it("i18n del terminal en ES/EN/RU con las claves usadas", () => {
    for (const locale of ["es", "en", "ru"]) {
      const catalog = JSON.parse(read(`${ROOT}messages/${locale}.json`)) as {
        terminal: Record<string, unknown>;
      };
      for (const key of ["loginTitle", "boardTitle", "offline", "reportSubmit", "changePinSubmit"]) {
        expect(catalog.terminal[key], `${locale}:terminal.${key}`).toBeTypeOf("string");
      }
      expect(catalog.terminal.role).toBeTypeOf("object");
      expect(catalog.terminal.kind).toBeTypeOf("object");
    }
  });
});

/**
 * Guardianes de fuente · correcciones MINOR de la auditoría UI (auditoria_ui_suites_adminlte.md §3):
 * banners de error canónicos, FIELD compartido y tablas con scroll horizontal.
 */
describe("Guardián de fuente · patrón de error y FIELD (auditoría UI §3)", () => {
  const read = (p: string): string => readFileSync(p, "utf8");
  const bannerFiles = [
    "src/components/housekeeping/HousekeepingBoard.tsx",
    "src/components/housekeeping/AssignmentBoard.tsx",
    "src/components/maintenance/MaintenanceBoard.tsx",
    "src/components/maintenance/ReportIncidentPanel.tsx",
    "src/components/maintenance/MaintenanceReports.tsx",
    "src/components/maintenance/IncidentList.tsx",
    "src/components/maintenance/PreventiveBoard.tsx",
    "src/components/maintenance/IncidentDetail.tsx",
    "src/components/maintenance/CommonAreasBoard.tsx",
    "src/components/terminal/PinPad.tsx",
  ];

  it("(a) todo banner de error lleva role=\"alert\" y text-error sobre bg-error-bg, nunca text-ink", () => {
    for (const path of bannerFiles) {
      const lines = read(`${ROOT}${path}`).split("\n");
      lines.forEach((line, index) => {
        if (!line.includes("bg-error-bg")) return;
        expect(line.includes('role="alert"'), `${path}:${index + 1} role="alert"`).toBe(true);
        expect(line, `${path}:${index + 1} text-error`).toMatch(/text-error(?!-)/);
        expect(line, `${path}:${index + 1} sin text-ink`).not.toMatch(/text-ink(?!-)/);
      });
    }
  });

  it("(b) text-coral-text está prohibido en banners de error", () => {
    for (const path of bannerFiles) {
      const source = read(`${ROOT}${path}`);
      for (const line of source.split("\n")) {
        if (line.includes('role="alert"')) {
          expect(line.includes("coral-text"), `${path}: coral-text en banner de error`).toBe(false);
        }
      }
    }
    expect(read(`${ROOT}src/components/maintenance/ReportIncidentPanel.tsx`)).not.toContain("coral-text");
  });

  it("(c) FIELD se importa de ui/formTokens en CommonAreasBoard y TerminalBoard", () => {
    for (const path of [
      "src/components/maintenance/CommonAreasBoard.tsx",
      "src/components/terminal/TerminalBoard.tsx",
    ]) {
      const source = read(`${ROOT}${path}`);
      expect(source, `${path} importa FIELD de formTokens`).toContain('from "@/components/ui/formTokens"');
      expect(source, `${path} no define FIELD local`).not.toMatch(/const FIELD\s*=/);
    }
  });

  it("(d) las tablas de suministros e informes están dentro de overflow-x-auto", () => {
    for (const path of [
      "src/app/ama-de-llaves/suministros/page.tsx",
      "src/app/ama-de-llaves/informes/page.tsx",
    ]) {
      const source = read(`${ROOT}${path}`);
      const table = source.indexOf("<table");
      const open = source.lastIndexOf("overflow-x-auto", table);
      expect(open, `${path} overflow-x-auto antes de <table>`).toBeGreaterThanOrEqual(0);
      expect(open, `${path} el wrapper envuelve la tabla`).toBeLessThan(table);
      expect(source.indexOf("</table>") < source.indexOf("</div>", table), `${path} </table> antes del cierre del wrapper`).toBe(true);
    }
  });
});
