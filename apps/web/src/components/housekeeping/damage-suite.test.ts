import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** Guardián de cargos por daños (F7): rutas, oráculos, cliente sin barril de servidor e i18n. */
const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const read = (p: string): string => readFileSync(p, "utf8");

describe("Cargos por daños · estructura (F7)", () => {
  it("existen las piezas de la demo", () => {
    for (const path of [
      `${ROOT}src/components/housekeeping/DamageChargeForm.tsx`,
      `${ROOT}src/components/reception/DamageClaimsPanel.tsx`,
      `${ROOT}src/components/guest/GuestChargeView.tsx`,
      `${ROOT}src/app/ama-de-llaves/danos/page.tsx`,
      `${ROOT}src/app/recepcion/danos/page.tsx`,
      `${ROOT}src/app/mis-noches/cargos/page.tsx`,
      `${ROOT}src/app/mis-noches/cargos/[id]/page.tsx`,
      `${ROOT}src/app/api/housekeeping/damage-charges/route.ts`,
      `${ROOT}src/app/api/reception/damage-charges/route.ts`,
      `${ROOT}src/app/api/public/damage-charges/[id]/route.ts`,
    ]) {
      expect(existsSync(path), path).toBe(true);
    }
  });

  it("los data-testid del plan están presentes y no hay firma on-chain en el flujo", () => {
    const form = read(`${ROOT}src/components/housekeeping/DamageChargeForm.tsx`);
    expect(form).toContain('data-testid="damage-charge-form"');
    expect(form).toContain('data-testid="evidence-missing"');
    expect(read(`${ROOT}src/components/reception/DamageClaimsPanel.tsx`)).toContain('data-testid="damage-claims-panel"');
    expect(read(`${ROOT}src/components/guest/GuestChargeView.tsx`)).toContain('data-testid="guest-damage-charge"');
    const api = read(`${ROOT}src/app/api/housekeeping/damage-charges/route.ts`);
    expect(api).toContain("signatureId: null");
    expect(api).toContain("DAMAGE_CHARGE_NOTICE");
  });

  it("los componentes son de cliente y no importan el barril de servidor", () => {
    for (const file of [
      "src/components/housekeeping/DamageChargeForm.tsx",
      "src/components/reception/DamageClaimsPanel.tsx",
      "src/components/guest/GuestChargeView.tsx",
    ]) {
      const source = read(`${ROOT}${file}`);
      expect(source).toContain('"use client"');
      expect(source).not.toMatch(/from "@hotel\/shared"/);
    }
  });

  it("las claves i18n de daños existen en ES/EN/RU", () => {
    for (const locale of ["es", "en", "ru"]) {
      const catalog = JSON.parse(read(`${ROOT}messages/${locale}.json`)) as {
        damages: Record<string, unknown>;
      };
      for (const key of ["pageTitle", "form.submit", "claims.accept", "guest.claim", "status.DISPUTED"]) {
        let cursor: unknown = catalog.damages;
        for (const part of key.split(".")) {
          cursor = typeof cursor === "object" && cursor !== null ? (cursor as Record<string, unknown>)[part] : undefined;
        }
        expect(cursor, `${locale} :: damages.${key}`).toBeTypeOf("string");
      }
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
