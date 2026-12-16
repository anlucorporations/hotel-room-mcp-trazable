import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Guardián: en `apps/web/src` todo el logging de servidor pasa por `lib/logging.ts` (JSON con
 * timestamp/nivel/servicio). Se permite `console.*` únicamente dentro de ese módulo.
 */
const SRC = dirname(fileURLToPath(import.meta.url));

function files(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files(full, out);
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry.name) || entry.name.endsWith(".test.ts") || entry.name.endsWith(".test.tsx")) {
      continue;
    }
    if (statSync(full).isFile()) out.push(full);
  }
  return out;
}

describe("guardián de logging web", () => {
  it("no quedan console.* fuera de lib/logging.ts", () => {
    const offenders: string[] = [];
    const self = join(SRC, "logging.ts");
    for (const file of files(SRC)) {
      if (file === self) continue;
      const source = readFileSync(file, "utf8");
      if (/\bconsole\.(error|warn|info|debug|log)\(/.test(source)) offenders.push(file);
    }
    expect(offenders, "Usa `@/lib/logging` en lugar de `console.*`").toEqual([]);
  });
});
