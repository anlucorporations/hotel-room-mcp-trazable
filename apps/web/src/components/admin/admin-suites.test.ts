import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Guardián de las suites de administración (auditoría UI §2 · RepoTecnico/auditoria_ui_suites_adminlte.md).
 *
 * Se afirma por **fuente** (patrón `admin-shell.test.ts`) lo que es estructura, no comportamiento:
 *   1. El gating por rol y el bloque de sesión caducada son del `AdminPanel` compartido: ninguna
 *      suite vuelve a escribir su propio aviso de rol (las tres no pueden divergir).
 *   2. Las tablas las pinta `DataTable` (caption, `scope`, región desplazable): prohibido el
 *      `<table>` a mano en las suites.
 *   3. Los botones de un mismo papel salen de la **fuente única** (`components/ui/buttons.ts`):
 *      prohibido reescribir un primario `bg-azure` a mano.
 *   4. Los estados pendientes deshabilitan la acción (`disabled` en el submit y en el toggle).
 */

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const SUITES: ReadonlyArray<readonly [string, string]> = [
  ["PreventiveAdmin", "maintenance/PreventiveAdmin.tsx"],
  ["IncidentsAdmin", "maintenance/IncidentsAdmin.tsx"],
  ["SuppliesAdmin", "housekeeping/SuppliesAdmin.tsx"],
];

const source = (path: string): string => readFileSync(`${ROOT}${path}`, "utf8");

describe("Suites admin · gating por rol con AdminPanel (auditoría UI §2)", () => {
  it("las tres suites usan `AdminPanel` con el rol de administración", () => {
    for (const [name, path] of SUITES) {
      const src = source(path);
      expect(src, name).toContain("AdminPanel");
      expect(src, name).toContain('requiredRole="DEFAULT_ADMIN_ROLE"');
    }
  });

  it("las tres suites ya no contienen el gating por rol inline", () => {
    // El gate a mano era un `<p role="alert">` propio con `hasRole(...)`: si vuelve, las suites
    // vuelven a divergir del aviso canónico (`roleDenied` / sesión caducada) del panel compartido.
    for (const [name, path] of SUITES) {
      const src = source(path);
      expect(src, name).not.toMatch(/hasRole\("DEFAULT_ADMIN_ROLE"\)/);
      expect(src, name).not.toMatch(/data-testid="[\w-]+-role-denied"/);
    }
  });

  it("las tres suites ya no pintan `<table>` a mano (la tabla la da `DataTable`)", () => {
    for (const [name, path] of SUITES) {
      const src = source(path);
      expect(src, name).not.toContain("<table");
      expect(src, name).toContain("DataTable");
    }
  });
});

describe("Suites admin · botones de una sola fuente (auditoría UI §2)", () => {
  it("los primarios usan la constante compartida `BTN_PRIMARY`", () => {
    // `IncidentsAdmin` es de solo lectura (no tiene botones primarios en línea); las otras dos
    // abren sus diálogos con la constante compartida.
    for (const path of ["maintenance/PreventiveAdmin.tsx", "housekeeping/SuppliesAdmin.tsx"]) {
      const src = source(path);
      expect(src).toMatch(/import \{[^}]*\bBTN_PRIMARY\b[^}]*\} from "@\/components\/ui\/buttons"/);
      expect(src).toContain("BTN_PRIMARY");
    }
  });

  it("ninguna suite reescribe un primario inline (`bg-azure` en una clase de botón)", () => {
    for (const [name, path] of SUITES) {
      const src = source(path);
      // El string de la clase primaria solo puede venir de `buttons.ts`; si reaparece suelto aquí,
      // la fuente única está rota.
      expect(src, name).not.toMatch(/min-h-touch rounded-pill bg-azure/);
    }
  });

  it("`ModalShell` compone sus `MODAL_*` desde los `BTN_*_BASE` (una sola fuente)", () => {
    const src = source("../ui/ModalShell.tsx");
    expect(src).toMatch(/MODAL_PRIMARY = `\$\{BTN_PRIMARY_BASE\} px-5`/);
    expect(src).toMatch(/MODAL_SECONDARY = `\$\{BTN_SECONDARY_BASE\} px-4`/);
    expect(src).toMatch(/MODAL_DANGER = `\$\{BTN_DANGER_BASE\} px-5`/);
    expect(source("../ui/buttons.ts")).toContain("focus-visible:outline-2 focus-visible:outline-azure");
  });
});

describe("Suites admin · estados pendientes y badges de estado", () => {
  it("PreventiveAdmin deshabilita el alta y el toggle mientras hay una operación en curso", () => {
    const src = source("maintenance/PreventiveAdmin.tsx");
    expect(src).toMatch(/const \[saving, setSaving\] = useState/);
    expect(src).toMatch(/disabled=\{saving\}/);
    expect(src).toMatch(/disabled=\{busyPlanId === plan\.id\}/);
  });

  it("SuppliesAdmin deshabilita la reposición mientras hay una operación en curso", () => {
    const src = source("housekeeping/SuppliesAdmin.tsx");
    expect(src).toMatch(/const \[saving, setSaving\] = useState/);
    expect(src).toContain("disabled={saving}");
  });

  it("los estados se pintan con `StatusBadge` (pares de token, sin hex sueltos)", () => {
    for (const [name, path] of SUITES) {
      const src = source(path);
      expect(src, name).toContain("StatusBadge");
      expect(src, name).not.toMatch(/#[0-9A-Fa-f]{3,6}\b/);
    }
    const badge = source("ui/StatusBadge.tsx");
    for (const tone of ["success", "warning", "error", "info", "neutral"]) {
      expect(badge).toContain(tone);
    }
  });
});
