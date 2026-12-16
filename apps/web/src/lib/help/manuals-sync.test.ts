import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { MANUALS } from "./manuals.generated";
import { findListProblems } from "./list-structure.mjs";

/**
 * Guardián de sincronía de los manuales (Ayuda).
 *
 * `manuals.generated.ts` lo produce `apps/web/scripts/build-manuals.mjs` a partir de los manuales
 * literales de `docs/`. Como es un artefacto generado y versionado, puede quedarse obsoleto en
 * cuanto alguien edite un manual y no vuelva a ejecutar `pnpm --filter @hotel/web run manuals`.
 * Esta prueba cierra esa brecha: es el invariante que garantiza que el módulo que consume la
 * sección de Ayuda sigue reflejando los ficheros `.md` reales.
 *
 * Qué comprueba (sin Playwright ni red: solo lectura de ficheros):
 *   1. Los 42 manuales fuente existen (3 generales + 5 de suites vNext + 34 casos de uso). El manual
 *      de despliegue/entorno se retiró y se rehará para la plataforma Anlu ES.
 *   2. `MANUALS` cubre todos los slugs, en orden, con `slug`/`title`/`lead`/`pdf`/`group`/`block`.
 *   3. TODOS los títulos `##` del markdown aparecen en `MANUALS`, en orden y con el mismo número
 *      de secciones `##` y `###`.
 *   4. El `html` de cada sección no contiene markdown sin convertir (`**`, `|…|`, enlaces, anclas,
 *      encabezados) y no repite el encabezado de la sección (lo pinta el componente).
 *   5. Los `id` de ancla son legibles, únicos dentro del documento y las rutas de imagen/PDF son
 *      las que sirve la carpeta pública de la web.
 */

const here = dirname(fileURLToPath(import.meta.url));
/** Raíz del monorepo: `apps/web/src/lib/help` → cinco niveles arriba. */
const ROOT = resolve(here, "..", "..", "..", "..", "..");
const DOCS = join(ROOT, "docs");

/** Orden de iniciación del sistema (espejo de `CU_ORDER` del generador). */
const CU_ORDER = [
  "cu-16-roles",
  "cu-01-acceso-back-office",
  "cu-12-royalty",
  "cu-02-mintear-noche",
  "cu-17-onboarding-web3",
  "cu-04-catalogo",
  "cu-09-historico",
  "cu-08-asistente-ia",
  "cu-05-compra-primaria",
  "cu-06-listar-reventa",
  "cu-07-compra-secundaria",
  "cu-10-aviso-email",
  "cu-11-dashboard",
  "cu-13-caducadas",
  "cu-15-retirar-fondos",
  "cu-14-pausa",
  "cu-pr-01-faucet",
  "cu-30-acceso-owner",
  "cu-31-panel-dia-recepcion",
  "cu-32-buscar-reserva",
  "cu-33-checkin-qr",
  "cu-34-checkout",
  "cu-35-cargos-adicionales",
  "cu-36-reventa-huesped",
  "cu-37-avisos-reventa",
  "cu-38-liberar-habitacion",
  "cu-39-ficha-detalle-habitacion",
  "cu-40-menu-wallet",
  "cu-41-seccion-sistemas",
  "cu-42-gestion-usuarios",
  "cu-43-gobernar-contrato",
  "cu-44-finanzas-retirar",
  "cu-45-operaciones",
  "cu-46-seguridad-operador",
];

/** Descubre los 32 manuales de caso de uso, en el orden de iniciación (espejo del generador). */
function listCuSources(): Array<{ slug: string; file: string; group: string; block: string | null }> {
  const cuRoot = join(DOCS, "Manuales", "05-casos-de-uso");
  if (!existsSync(cuRoot)) return [];
  const found = new Map<string, { slug: string; file: string; group: string; block: string | null }>();
  for (const entry of readdirSync(cuRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const name of readdirSync(join(cuRoot, entry.name))) {
      if (!/^CU-.+\.md$/.test(name)) continue;
      const slug = name
        .replace(/\.md$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      found.set(slug, {
        slug,
        file: `Manuales/05-casos-de-uso/${entry.name}/${name}`,
        group: "casos-de-uso",
        block: entry.name,
      });
    }
  }
  return CU_ORDER.map((slug) => found.get(slug)).filter(
    (source): source is { slug: string; file: string; group: string; block: string | null } =>
      source !== undefined,
  );
}

/** Espejo de `listSuiteSources()` del generador: manuales de rol de las suites vNext. */
function listSuiteSources(): Array<{ slug: string; file: string; group: string; block: string | null }> {
  const root = join(DOCS, "Manuales", "07-suites-vnext");
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((name) => /^\d{2}-.+\.md$/.test(name))
    .sort()
    .map((name) => ({
      slug: name
        .replace(/\.md$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
      file: `Manuales/07-suites-vnext/${name}`,
      group: "suites-vnext",
      block: null,
    }));
}

/** Espejo de `listDespliegueSources()` del generador: manuales de despliegue y operación. */
function listDespliegueSources(): Array<{ slug: string; file: string; group: string; block: string | null }> {
  const root = join(DOCS, "Manuales", "04-Despliegue");
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((name) => /^\d{2}-.+\.md$/.test(name))
    .sort()
    .map((name) => ({
      slug: name
        .replace(/\.md$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
      file: `Manuales/04-Despliegue/${name}`,
      group: "despliegue",
      block: null,
    }));
}

/** Espejo de `SOURCES` + `listCuSources()` + `listSuiteSources()` + `listDespliegueSources()` de `apps/web/scripts/build-manuals.mjs`. */
const SOURCES = [
  { slug: "cliente", file: "manual-cliente.md", group: "general", block: null },
  { slug: "comprador", file: "manual-comprador.md", group: "general", block: null },
  { slug: "recepcion", file: "manual-recepcion.md", group: "general", block: null },
  ...listCuSources(),
  ...listSuiteSources(),
  ...listDespliegueSources(),
];

/** Títulos de encabezado del manual, con su nivel y su texto (sin el prefijo `#`). */
function headingsOf(markdown: string): Array<{ level: number; title: string }> {
  const headings: Array<{ level: number; title: string }> = [];
  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const match = /^(#{2,3})\s+(.*)$/.exec(line);
    if (!match) continue;
    headings.push({ level: match[1]?.length ?? 0, title: (match[2] ?? "").trim() });
  }
  return headings;
}

/** Título H1 del manual (el que usa `ManualDoc.title`). */
function titleOf(markdown: string): string {
  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const match = /^#\s+(.*)$/.exec(line);
    if (match) return (match[1] ?? "").trim();
  }
  return "";
}

const manuals = SOURCES.map((source) => ({
  ...source,
  path: join(DOCS, source.file),
  markdown: existsSync(join(DOCS, source.file)) ? readFileSync(join(DOCS, source.file), "utf8") : "",
}));

describe("guardián de manuales generados (Ayuda)", () => {
  it("los manuales fuente (3 generales + 5 suites + 34 casos de uso) existen en docs/", () => {
    const missing = manuals.filter((manual) => !existsSync(manual.path)).map((manual) => manual.file);
    expect(missing, `faltan manuales literales en docs/: ${missing.join(", ")}`).toEqual([]);
    expect(manuals.length, "se esperaban 42 manuales fuente").toBe(42);
  });

  it("MANUALS cubre todos los slugs con sus campos obligatorios", () => {
    expect(MANUALS.map((doc) => doc.slug)).toEqual(SOURCES.map((source) => source.slug));

    for (const doc of MANUALS) {
      expect(doc.title.trim(), `${doc.slug}: title vacío`).not.toBe("");
      expect(doc.lead.trim(), `${doc.slug}: lead vacío`).not.toBe("");
      expect(doc.pdf, `${doc.slug}: pdf inesperado`).toBe(`/manual/manual-${doc.slug}.pdf`);
      expect(doc.sections.length, `${doc.slug}: sin secciones`).toBeGreaterThan(0);
    }

    // Agrupación: 3 generales + 5 suites vNext + 34 casos de uso; solo los CU declaran bloque.
    const source = new Map(SOURCES.map((item) => [item.slug, item]));
    expect(MANUALS.filter((doc) => doc.group === "general").length).toBe(3);
    expect(MANUALS.filter((doc) => doc.group === "suites-vnext").length).toBe(5);
    expect(MANUALS.filter((doc) => doc.group === "casos-de-uso").length).toBe(34);
    expect(MANUALS.filter((doc) => doc.group === "despliegue").map((doc) => doc.slug)).toEqual([]);
    for (const doc of MANUALS) {
      expect(doc.group, `${doc.slug}: grupo inesperado`).toBe(source.get(doc.slug)?.group);
      if (doc.group === "casos-de-uso") {
        expect(doc.block ?? "", `${doc.slug}: caso de uso sin bloque`).not.toBe("");
      } else {
        expect(doc.block, `${doc.slug}: solo los casos de uso declaran bloque`).toBeNull();
      }
    }

    // El lead es TODO el preámbulo ya convertido a HTML (la cita inicial y el resto de bloques, en
    // los manuales actuales la ilustración de portada): sin markdown crudo y con una sola cita.
    for (const doc of MANUALS) {
      expect(doc.lead.startsWith("<blockquote>"), `${doc.slug}: el lead no empieza por la cita`).toBe(
        true,
      );
      expect(
        doc.lead.split("<blockquote>").length - 1,
        `${doc.slug}: la cita del lead aparece más de una vez`,
      ).toBe(1);
      expect(doc.lead.includes("**"), `${doc.slug}: el lead conserva markdown crudo`).toBe(false);
    }
  });

  it("todo título ## y ### del markdown aparece en MANUALS (mismo número de secciones)", () => {
    for (const manual of manuals) {
      const doc = MANUALS.find((candidate) => candidate.slug === manual.slug);
      expect(doc, `${manual.slug}: no está en MANUALS`).toBeDefined();

      const expected = headingsOf(manual.markdown);
      const level2 = expected.filter((heading) => heading.level === 2);
      const level3 = expected.filter((heading) => heading.level === 3);

      expect(
        doc?.sections.filter((section) => section.level === 2).length,
        `${manual.file}: número de secciones ## distinto`,
      ).toBe(level2.length);
      expect(
        doc?.sections.filter((section) => section.level === 3).length,
        `${manual.file}: número de subsecciones ### distinto`,
      ).toBe(level3.length);

      // Mismo orden y mismos títulos, nivel a nivel.
      expect(
        doc?.sections.map((section) => `${section.level}:${section.title}`),
        `${manual.file}: los títulos generados no coinciden con el markdown ` +
          `(¿módulo obsoleto? ejecuta \`pnpm --filter @hotel/web run manuals\`)`,
      ).toEqual(expected.map((heading) => `${heading.level}:${heading.title}`));

      expect(doc?.title.trim(), `${manual.file}: el H1 no coincide`).toBe(titleOf(manual.markdown));
    }
  });

  it("ninguna sección conserva markdown sin convertir en su html", () => {
    const offenders: string[] = [];

    for (const doc of MANUALS) {
      for (const [index, section] of doc.sections.entries()) {
        const html = section.html;
        const where = `${doc.slug}#${section.id}`;

        // Una sección `##` que solo agrupa subsecciones `###` puede no tener cuerpo propio
        // (así ocurre en «3. Escanear un resguardo, paso a paso»); el resto debe tener contenido.
        const groupsSubsections =
          section.level === 2 && doc.sections[index + 1]?.level === 3;
        if (!groupsSubsections) {
          expect(html.trim(), `${where}: html vacío`).not.toBe("");
        }

        if (html.includes("**")) offenders.push(`${where}: negrita sin convertir (**)`);
        if (/(^|\n)\s*\|/.test(html)) offenders.push(`${where}: fila de tabla cruda (|)`);
        if (/\[[^\]]+\]\([^)]+\)/.test(html)) offenders.push(`${where}: enlace markdown sin convertir`);
        if (/(^|\n)#{1,6}\s/.test(html)) offenders.push(`${where}: encabezado markdown sin convertir`);
        if (/<\/?h[1-6][\s>]/.test(html)) offenders.push(`${where}: el html incluye su propio encabezado`);
        if (html.includes("\u0000")) offenders.push(`${where}: marcador interno sin resolver`);
      }
    }

    expect(
      offenders,
      `Estas secciones del módulo generado tienen markdown crudo. Ejecuta ` +
        `\`pnpm --filter @hotel/web run manuals\`:\n  ${offenders.join("\n  ")}`,
    ).toEqual([]);
  });

  it("los id de ancla son legibles y únicos, y las rutas apuntan a la carpeta pública", () => {
    for (const doc of MANUALS) {
      const ids = doc.sections.map((section) => section.id);
      expect(new Set(ids).size, `${doc.slug}: hay id de ancla duplicados`).toBe(ids.length);

      for (const id of ids) {
        expect(id, `id de ancla no legible en ${doc.slug}`).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      }

      // Los `##` numerados conservan su número como prefijo del ancla.
      const numbered = doc.sections.filter((section) => /^\d+\.\s/.test(section.title));
      // El manual de despliegue numera por temas («Tema 1 — …») en vez de «1. Título»: su
      // equivalente de ancla es el slug legible `tema-N…`.
      const themed = doc.sections.filter((section) => /^Tema\s+\d+\s*[—-]/.test(section.title));
      expect(
        numbered.length + themed.length,
        `${doc.slug}: sin secciones numeradas`,
      ).toBeGreaterThan(0);
      for (const section of numbered) {
        const expectedPrefix = `${/^(\d+)/.exec(section.title)?.[1]}-`;
        expect(section.id.startsWith(expectedPrefix), `${doc.slug}: ancla sin número (${section.id})`).toBe(
          true,
        );
      }
      for (const section of themed) {
        expect(
          section.id.startsWith("tema-"),
          `${doc.slug}: ancla del tema no legible (${section.id})`,
        ).toBe(true);
      }
    }
  });

  it("toda imagen del markdown llega al módulo, con su recuento y su ruta pública", () => {
    for (const manual of manuals) {
      const doc = MANUALS.find((candidate) => candidate.slug === manual.slug);
      expect(doc, `${manual.slug}: no está en MANUALS`).toBeDefined();

      // Imágenes referenciadas en el `.md`: `![alt](imagenes/x.svg)` (incluidas las del preámbulo).
      const referenced = [...manual.markdown.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((match) =>
        (match[1] ?? "").split(/[\\/]/).pop() ?? "",
      );
      // El manual de despliegue es puramente textual (sin infografías): si no referencia ninguna
      // imagen, nada puede perderse y no hay portada que comprobar.
      if (referenced.length === 0) {
        const renderedNone = [
          ...(doc?.lead ?? "").matchAll(/<img\s/g),
          ...(doc?.sections ?? []).flatMap((section) => [...section.html.matchAll(/<img\s/g)]),
        ].length;
        expect(renderedNone, `${manual.file}: el módulo añade imágenes que el markdown no tiene`).toBe(
          0,
        );
        continue;
      }
      expect(referenced.length, `${manual.file}: el markdown no referencia ninguna imagen`).toBeGreaterThan(
        0,
      );

      // El módulo no puede perder ninguna: ni las del preámbulo (`lead`) ni las de las secciones.
      const html = [doc?.lead ?? "", ...(doc?.sections ?? []).map((section) => section.html)].join("\n");
      const rendered = [...html.matchAll(/<img\s+src="\/manual\/imagenes\/([^"]+)"/g)].map(
        (match) => match[1] ?? "",
      );

      expect(
        rendered.length,
        `${manual.file}: imágenes en el markdown = ${referenced.length} y en el módulo = ` +
          `${rendered.length} (¿se perdió el preámbulo? ejecuta ` +
          `\`pnpm --filter @hotel/web run manuals\`)`,
      ).toBe(referenced.length);

      // Mismo recuento por fichero de imagen, no solo el total.
      const countByFile = (list: readonly string[]): Map<string, number> => {
        const map = new Map<string, number>();
        for (const name of list) map.set(name, (map.get(name) ?? 0) + 1);
        return map;
      };
      expect(Object.fromEntries(countByFile(rendered))).toEqual(
        Object.fromEntries(countByFile(referenced)),
      );

      // La ilustración de portada es del PREÁMBULO: debe estar en `lead`, una sola vez. Los
      // manuales generales usan `doc-portada-*`; los de caso de uso, su propia infografía `doc-cu-*`.
      const coverPrefix = doc?.group === "casos-de-uso" ? "doc-cu-" : "doc-portada-";
      const portada = referenced.find((name) => name.startsWith(coverPrefix));
      expect(portada, `${manual.file}: sin imagen de portada (${coverPrefix}*) en el preámbulo`).toBeDefined();
      const inLead = [
        ...(doc?.lead ?? "").matchAll(/<img\s+src="\/manual\/imagenes\/([^"]+)"/g),
      ].filter((match) => match[1] === portada);
      expect(inLead.length, `${manual.file}: la portada no está (o está repetida) en lead`).toBe(1);
      expect(
        (doc?.lead ?? "").split(`/manual/imagenes/${portada}`).length - 1,
        `${manual.file}: la portada del lead aparece más de una vez`,
      ).toBe(1);
    }
  });

  it("las listas del html están bien formadas (invariantes de las reglas `list`/`listitem` de axe)", () => {
    const offenders: string[] = [];

    for (const doc of MANUALS) {
      const blocks: Array<[string, string]> = [
        [`${doc.slug}#lead`, doc.lead],
        ...doc.sections.map(
          (section) => [`${doc.slug}#${section.id}`, section.html] as [string, string],
        ),
      ];

      for (const [where, html] of blocks) {
        for (const problem of findListProblems(html)) offenders.push(`${where}: ${problem}`);
      }

      // Recuento global del documento: un `<li>` no puede quedar fuera de su lista ni perderse.
      const document = [doc.lead, ...doc.sections.map((section) => section.html)].join("\n");
      for (const problem of findListProblems(document)) offenders.push(`${doc.slug}: ${problem}`);

      // Cada lista declarada tiene sus puntos: si el conversor pierde el contenedor, aquí se ve.
      const lists = (document.match(/<ul>|<ol>/g) ?? []).length;
      const items = (document.match(/<li>/g) ?? []).length;
      expect(items, `${doc.slug}: hay <li> sin ninguna lista contenedora`).toBeGreaterThanOrEqual(lists);
    }

    expect(
      offenders,
      `El HTML generado tiene listas mal formadas (axe fallará con \`list\`/\`listitem\`). ` +
        `Ejecuta \`pnpm --filter @hotel/web run manuals\`:\n  ${offenders.join("\n  ")}`,
    ).toEqual([]);
  });

  it("las imágenes del html usan la ruta pública /manual/imagenes/", () => {
    for (const doc of MANUALS) {
      const html = [doc.lead, ...doc.sections.map((section) => section.html)].join("\n");
      for (const match of html.matchAll(/<img\s+src="([^"]+)"/g)) {
        expect(match[1], `${doc.slug}: ruta de imagen no pública (${match[1]})`).toMatch(
          /^\/manual\/imagenes\/[A-Za-z0-9._-]+\.(svg|png)$/,
        );
      }
      // Cualquier `src="../imagenes/…"` sería la ruta del HTML imprimible: no debe llegar a la web.
      expect(/\.\.\/imagenes\//.test(html), `${doc.slug}: ruta relativa de docs/pdf en el módulo`).toBe(
        false,
      );
    }
  });
});
