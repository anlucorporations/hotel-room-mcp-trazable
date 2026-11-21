/* eslint-disable no-console */
/**
 * render-complemento.mjs — maquetación y exportación del paquete @informeFinal (Fase 2).
 *
 * Convierte cada entregable Markdown de `RepoComplemento/` en:
 *   1. un HTML autocontenido (CSS incrustado, sin dependencias externas);
 *   2. un PDF A4 generado con Playwright Chromium.
 *
 * Dos modos de maqueta:
 *   · `documento` — InformeFinal y GuionAudioOverview: A4 vertical, portada, índice y
 *     cabecera/pie con el nombre del documento.
 *   · `diapositivas` — PresentacionComercial, PresentacionTecnica y ModuloEducativo:
 *     bloques separados por `---` renderizados como diapositivas 16:9 (una por página en el PDF).
 *
 * El conversor de markdown es propio y deliberadamente pequeño: encabezados, párrafos, listas
 * anidadas, tablas, citas, reglas, bloques de código y, en línea, negrita, cursiva, `código`,
 * enlaces e imágenes. Todo el texto de entrada se escapa (nunca se inyecta HTML del markdown).
 *
 * Uso (desde la raíz del monorepo):
 *   node scripts/informe-final/render-complemento.mjs                 # todos los que existan
 *   node scripts/informe-final/render-complemento.mjs --only=InformeFinal
 *   node scripts/informe-final/render-complemento.mjs --no-pdf
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(HERE, "..", "..");
const OUT_DIR = join(PROJECT_ROOT, "RepoComplemento");

/** Contrato del paquete: prefijo, modo de maqueta y título de portada. */
const DOCS = [
  {
    prefix: "InformeFinal",
    mode: "documento",
    title: "Informe final de entrega",
    subtitle: "Hotel Marina del Sol — plataforma de noches digitales",
    eyebrow: "Entrega técnica · Auditoría",
  },
  {
    prefix: "PresentacionComercial",
    mode: "diapositivas",
    title: "Presentación comercial",
    subtitle: "Hotel Marina del Sol · propuesta de valor B2B",
    eyebrow: "Material comercial",
  },
  {
    prefix: "PresentacionTecnica",
    mode: "diapositivas",
    title: "Presentación técnica",
    subtitle: "Arquitectura, datos y operación",
    eyebrow: "Material técnico · Marp / Slidev",
  },
  {
    prefix: "ModuloEducativo",
    mode: "diapositivas",
    title: "Módulo educativo de onboarding",
    subtitle: "De cero a operar la plataforma",
    eyebrow: "Capacitación",
  },
  {
    prefix: "GuionAudioOverview",
    mode: "documento",
    title: "Guion de Audio Overview",
    subtitle: "Resumen ejecutivo + arranque para talleres",
    eyebrow: "Audio · NotebookLM",
  },
];

const argv = process.argv.slice(2);
const SKIP_PDF = argv.includes("--no-pdf");
const ONLY = argv.find((a) => a.startsWith("--only="))?.slice("--only=".length);
const FECHA = argv.find((a) => a.startsWith("--fecha="))?.slice("--fecha=".length) ?? "20261120";

// --- utilidades ----------------------------------------------------------------------------------

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const slugify = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

// --- markdown ------------------------------------------------------------------------------------

/** En línea: escapa primero y aplica después las marcas (el orden evita inyección). */
function inline(text) {
  let out = escapeHtml(text);
  const codes = [];
  out = out.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${code}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => {
    const safe = /^(https?:|data:|\.{0,2}\/)/.test(src) ? src : "#";
    return `<img src="${safe}" alt="${alt}" />`;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const safe = /^(https?:|mailto:|#|\.{0,2}\/)/.test(href) ? href : "#";
    return `<a href="${safe}">${label}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
  return out;
}

const isTableSeparator = (line) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);
const splitRow = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

/**
 * Convierte un bloque de líneas markdown a HTML. Devuelve `{ html, headings }`, donde
 * `headings` alimenta el índice de los documentos.
 */
function renderMarkdown(markdown, { withToc = false } = {}) {
  const lines = markdown.replaceAll("\r\n", "\n").split("\n");
  const html = [];
  const headings = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Bloque de código
    if (/^\s*```/.test(line)) {
      const lang = line.trim().replace(/^```/, "").trim();
      const body = [];
      i += 1;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1;
      html.push(
        `<pre class="code"${lang ? ` data-lang="${escapeHtml(lang)}"` : ""}><code>${escapeHtml(
          body.join("\n"),
        )}</code></pre>`,
      );
      continue;
    }

    // Regla horizontal
    if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) {
      html.push("<hr />");
      i += 1;
      continue;
    }

    // Encabezados
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      const id = slugify(text);
      if (withToc && level >= 2 && level <= 3) headings.push({ level, text, id });
      html.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
      i += 1;
      continue;
    }

    // Tabla
    if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const head = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      html.push(
        "<table><thead><tr>" +
          head.map((cell) => `<th>${inline(cell)}</th>`).join("") +
          "</tr></thead><tbody>" +
          rows.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`).join("") +
          "</tbody></table>",
      );
      continue;
    }

    // Cita
    if (/^\s*>/.test(line)) {
      const body = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        body.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      html.push(`<blockquote>${inline(body.join(" "))}</blockquote>`);
      continue;
    }

    // Listas (con anidamiento por sangría)
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
        const match = lines[i].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
        items.push({ indent: match[1].length, ordered: /\d+\./.test(match[2]), text: match[3] });
        i += 1;
        // Continuación indentada del mismo ítem
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
          items[items.length - 1].text += ` ${lines[i].trim()}`;
          i += 1;
        }
      }
      const stack = [];
      const render = (start, end, level) => {
        const slice = items.slice(start, end);
        const base = slice[0].indent;
        let out = slice[0].ordered ? "<ol>" : "<ul>";
        let index = 0;
        while (index < slice.length) {
          const item = slice[index];
          if (item.indent > base) {
            const from = index;
            while (index < slice.length && slice[index].indent > base) index += 1;
            out += render(from, index, level + 1);
            continue;
          }
          const from = index;
          index += 1;
          while (index < slice.length && slice[index].indent > base) index += 1;
          out += `<li>${inline(item.text)}${index > from + 1 ? render(from + 1, index, level + 1) : ""}</li>`;
        }
        out += slice[0].ordered ? "</ol>" : "</ul>";
        return out;
      };
      html.push(render(0, items.length, 0));
      stack.length = 0;
      continue;
    }

    // Párrafo
    if (line.trim() !== "") {
      const body = [];
      while (i < lines.length && lines[i].trim() !== "" && !/^\s*(#{1,6}\s|```|>|\||([-*+]|\d+\.)\s+|---\s*$)/.test(lines[i])) {
        body.push(lines[i].trim());
        i += 1;
      }
      if (body.length) html.push(`<p>${inline(body.join(" "))}</p>`);
      continue;
    }

    i += 1;
  }

  return { html: html.join("\n"), headings };
}

// --- estilos -------------------------------------------------------------------------------------

/** Paleta tomada del manual imprimible del proyecto (`docs/pdf/manual-*.html`). */
const PALETTE = {
  mist: "#f7f9fb",
  mist2: "#f2f4f6",
  shell: "#ffffff",
  line: "#e0e3e5",
  lineStrong: "#74777f",
  ink: "#000c1e",
  inkSoft: "#505f76",
  pearl: "#e9c176",
  gold: "#a78541",
  corn: "#5d4201",
  fern: "#2f6b4f",
};

const BASE_CSS = `
  :root{--mist:${PALETTE.mist};--mist2:${PALETTE.mist2};--shell:${PALETTE.shell};--line:${PALETTE.line};
  --line-strong:${PALETTE.lineStrong};--ink:${PALETTE.ink};--ink-soft:${PALETTE.inkSoft};--pearl:${PALETTE.pearl};
  --gold:${PALETTE.gold};--corn:${PALETTE.corn};--fern:${PALETTE.fern};}
  *{box-sizing:border-box}
  html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{margin:0;background:var(--mist);color:var(--ink);
    font-family:"Inter","Segoe UI",system-ui,-apple-system,sans-serif;font-size:11pt;line-height:1.55}
  h1,h2,h3,h4{font-family:"Manrope","Segoe UI",system-ui,sans-serif;font-weight:800;letter-spacing:-.02em;color:var(--ink)}
  h1{font-size:26pt;line-height:1.15;margin:0 0 6mm}
  h2{font-size:15pt;margin:9mm 0 3mm;padding-top:2mm;border-top:1px solid var(--line)}
  h3{font-size:12.5pt;margin:6mm 0 2mm}
  h4{font-size:11pt;margin:5mm 0 1.5mm;color:var(--ink-soft)}
  p{margin:0 0 3mm}
  a{color:var(--ink);text-decoration:underline;text-decoration-thickness:.5px}
  ul,ol{margin:0 0 3mm;padding-left:6mm}
  li{margin:0 0 1.2mm}
  blockquote{margin:0 0 4mm;padding:3mm 4mm;border-left:3px solid var(--gold);background:var(--mist2);
    color:var(--ink-soft);font-size:10.5pt}
  blockquote p{margin:0}
  hr{border:0;border-top:1px solid var(--line);margin:6mm 0}
  table{width:100%;border-collapse:collapse;margin:0 0 4mm;font-size:9.8pt}
  th,td{text-align:left;vertical-align:top;padding:2mm 2.5mm;border-bottom:1px solid var(--line)}
  th{background:var(--mist2);font-weight:700;font-size:9.2pt;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-soft)}
  tr:nth-child(even) td{background:#fbfcfd}
  code{font-family:"JetBrains Mono","SFMono-Regular",Consolas,monospace;font-size:8.8pt;
    background:var(--mist2);border:1px solid var(--line);border-radius:3px;padding:.4mm 1.2mm}
  pre.code{background:var(--ink);color:#e8edf5;border-radius:4px;padding:3.5mm 4mm;overflow:hidden;
    font-family:"JetBrains Mono","SFMono-Regular",Consolas,monospace;font-size:8.2pt;line-height:1.45;
    margin:0 0 4mm;white-space:pre-wrap;word-break:break-word}
  pre.code code{background:none;border:0;padding:0;color:inherit;font-size:inherit}
  img{max-width:100%;height:auto}
  .cover{page-break-after:always;break-after:page;height:277mm;padding:16mm 18mm 12mm;background:var(--mist);
    border-bottom:6mm solid var(--ink);display:flex;flex-direction:column}
  .cover .eyebrow{font-size:9pt;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--corn);margin:0 0 8mm}
  .cover h1{font-size:34pt;line-height:1.05;margin:0 0 5mm;max-width:150mm}
  .cover .subtitle{font-size:13pt;color:var(--ink-soft);margin:0 0 14mm;max-width:140mm}
  .cover .rule{width:38mm;height:2.5mm;background:var(--pearl);margin:0 0 14mm}
  .cover .meta{margin-top:auto;font-size:9.5pt;color:var(--ink-soft)}
  .cover .meta strong{color:var(--ink)}
  .toc{page-break-after:always;break-after:page}
  .toc h2{border-top:0;margin-top:0}
  .toc ol{list-style:none;padding:0;font-size:10.5pt}
  .toc li{margin:0 0 2mm;padding-bottom:1.5mm;border-bottom:1px dotted var(--line)}
  .toc li.l3{padding-left:6mm;font-size:9.8pt;color:var(--ink-soft)}
  .doc{padding:0 0 10mm}
  @page{size:A4;margin:18mm 16mm 16mm}
`;

const SLIDES_CSS = `
  :root{--mist:${PALETTE.mist};--mist2:${PALETTE.mist2};--shell:${PALETTE.shell};--line:${PALETTE.line};
  --line-strong:${PALETTE.lineStrong};--ink:${PALETTE.ink};--ink-soft:${PALETTE.inkSoft};--pearl:${PALETTE.pearl};
  --gold:${PALETTE.gold};--corn:${PALETTE.corn};--fern:${PALETTE.fern};}
  *{box-sizing:border-box}
  html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{margin:0;background:#dfe3e8;color:var(--ink);
    font-family:"Inter","Segoe UI",system-ui,-apple-system,sans-serif;font-size:10.5pt;line-height:1.45}
  h1,h2,h3,h4{font-family:"Manrope","Segoe UI",system-ui,sans-serif;font-weight:800;letter-spacing:-.02em;margin:0 0 3mm}
  .slide{position:relative;width:297mm;height:167mm;padding:14mm 16mm 12mm;background:var(--shell);
    margin:0 auto 8mm;overflow:hidden;border-top:3mm solid var(--ink);page-break-after:always;break-after:page}
  .slide:last-child{page-break-after:auto;break-after:auto}
  .slide .n{position:absolute;right:10mm;bottom:6mm;font-size:8pt;color:var(--line-strong);font-weight:700;letter-spacing:.1em}
  .slide .brand{position:absolute;left:16mm;bottom:6mm;font-size:8pt;color:var(--line-strong);letter-spacing:.14em;text-transform:uppercase}
  .slide h1{font-size:22pt;line-height:1.15}
  .slide h2{font-size:17pt;line-height:1.2;padding-bottom:2.5mm;border-bottom:1px solid var(--line)}
  .slide h3{font-size:12.5pt;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.08em}
  .slide p{margin:0 0 2.5mm}
  .slide ul,.slide ol{margin:0 0 2.5mm;padding-left:5.5mm}
  .slide li{margin:0 0 1.6mm}
  .slide a{color:var(--ink);text-decoration:underline;text-decoration-thickness:.5px}
  .slide table{width:100%;border-collapse:collapse;font-size:9pt;margin:0 0 2.5mm}
  .slide th,.slide td{text-align:left;padding:1.6mm 2mm;border-bottom:1px solid var(--line);vertical-align:top}
  .slide th{background:var(--mist2);font-size:8.4pt;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-soft)}
  .slide code{font-family:"JetBrains Mono",Consolas,monospace;font-size:8.2pt;background:var(--mist2);
    border:1px solid var(--line);border-radius:3px;padding:.3mm 1mm}
  .slide pre.code{background:var(--ink);color:#e8edf5;border-radius:4px;padding:2.6mm 3mm;font-size:7.6pt;
    line-height:1.4;white-space:pre-wrap;word-break:break-word;margin:0 0 2.5mm;max-height:74mm;overflow:hidden;
    font-family:"JetBrains Mono",Consolas,monospace}
  .slide pre.code code{background:none;border:0;color:inherit;padding:0;font-size:inherit}
  .slide blockquote{margin:0 0 2.5mm;padding:2mm 3mm;border-left:2.5px solid var(--gold);background:var(--mist2);
    color:var(--ink-soft);font-size:9.4pt}
  .slide hr{display:none}
  .slide img{max-height:70mm;max-width:100%}
  @page{size:297mm 167mm;margin:0}
`;

// --- composición ---------------------------------------------------------------------------------

function cover(doc, markdownDate) {
  return `<section class="cover">
  <p class="eyebrow">${escapeHtml(doc.eyebrow)}</p>
  <h1>${escapeHtml(doc.title)}</h1>
  <div class="rule"></div>
  <p class="subtitle">${escapeHtml(doc.subtitle)}</p>
  <div class="meta">
    <p><strong>Proyecto:</strong> Hotel Marina del Sol — plataforma de noches digitales (piloto)</p>
    <p><strong>Fecha del paquete:</strong> ${escapeHtml(markdownDate)}</p>
    <p><strong>Serial:</strong> ${escapeHtml(FECHA)} · <strong>Documento:</strong> ${escapeHtml(doc.prefix)}</p>
  </div>
</section>`;
}

function buildDocumento(doc, markdown) {
  const withoutTitle = markdown.replace(/^#\s+.*$/m, "").trim();
  const { html, headings } = renderMarkdown(withoutTitle, { withToc: true });
  const toc = headings
    .map((h) => `<li class="l${h.level}"><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`)
    .join("\n");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8" />
<title>${escapeHtml(doc.title)} · ${escapeHtml(FECHA)}</title><style>${BASE_CSS}</style></head>
<body>${cover(doc, FECHA)}
<section class="toc"><h2>Índice</h2><ol>${toc}</ol></section>
<section class="doc">${html}</section></body></html>`;
}

function buildDiapositivas(doc, markdown) {
  // El front matter de Marp (--- … ---) es configuración del motor, no una diapositiva.
  const withoutFrontMatter = markdown.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
  const raw = withoutFrontMatter.replace(/^#\s+.*$/m, "").trim();
  const blocks = raw
    .split(/^\s*---\s*$/m)
    .map((block) => block.trim())
    .filter(Boolean);
  const slides = blocks
    .map((block, index) => {
      const { html } = renderMarkdown(block);
      return `<section class="slide">${html}
  <span class="brand">Hotel Marina del Sol · Serial ${FECHA}</span><span class="n">${index + 1} / ${blocks.length}</span></section>`;
    })
    .join("\n");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8" />
<title>${escapeHtml(doc.title)} · ${escapeHtml(FECHA)}</title><style>${SLIDES_CSS}</style></head>
<body>${slides}
<script>
/* Autoajuste y división de diapositivas.
   1. Reduce la tipografía de cada diapositiva (hasta 7 pt) para que el contenido quepa en la caja
      16:9, igual que hace el PDF, de modo que HTML y PDF se vean idénticos.
   2. Si aun así no cabe, mueve el contenido sobrante a una diapositiva de «continuación» que
      mantiene la misma numeración, para no recortar texto nunca. */
(function () {
  var MIN = 7.0;

  function applySizes(slide, size) {
    slide.style.fontSize = size + "pt";
    var pres = slide.querySelectorAll("pre.code");
    for (var i = 0; i < pres.length; i++) pres[i].style.fontSize = size - 2.4 + "pt";
    var tables = slide.querySelectorAll("table");
    for (var j = 0; j < tables.length; j++) tables[j].style.fontSize = size - 1.6 + "pt";
  }

  function overflows(slide) {
    return slide.scrollHeight > slide.clientHeight + 1;
  }

  function fit(slide) {
    var size = 10.5;
    applySizes(slide, size);
    while (overflows(slide) && size > MIN) {
      size -= 0.3;
      applySizes(slide, size);
    }
  }

  function movable(slide) {
    return [].filter.call(slide.children, function (child) {
      return !/(^|\s)(brand|n|cont-label)(\s|$)/.test(child.className);
    });
  }

  function split(slide) {
    var guard = 0;
    while (overflows(slide) && guard++ < 6) {
      var cont = slide.cloneNode(false);
      cont.classList.add("cont");
      var label = document.createElement("h3");
      label.className = "cont-label";
      label.textContent = "Continuación";
      cont.appendChild(label);
      var kids = movable(slide);
      var moved = 0;
      while (kids.length > 1 && overflows(slide)) {
        var last = kids.pop();
        cont.insertBefore(last, cont.children[1] || null);
        moved += 1;
      }
      if (!moved) break;
      slide.parentNode.insertBefore(cont, slide.nextSibling);
      slide = cont;
      applySizes(slide, parseFloat(slide.style.fontSize) || 7);
    }
  }

  // Crea la portada del deck a partir del primer bloque si este no trae encabezado propio.
  fitAll();
  function fitAll() {
    var slides = [].slice.call(document.querySelectorAll(".slide"));
    for (var i = 0; i < slides.length; i++) { fit(slides[i]); }
    for (var k = 0; k < slides.length; k++) { if (overflows(slides[k])) split(slides[k]); }
  }
})();
</script>
</body></html>`;
}

// --- PDF -----------------------------------------------------------------------------------------

async function renderPdf(htmlPath, pdfPath, mode) {
  const require = createRequire(join(PROJECT_ROOT, "apps", "web", "package.json"));
  const { chromium } = require("@playwright/test");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`file://${htmlPath}`, { waitUntil: "load" });
    if (mode === "diapositivas") {
      // Autoajuste: reduce la tipografía de cada diapositiva hasta que su contenido quepa.
      await page.evaluate(() => {
        for (const slide of document.querySelectorAll(".slide")) {
          let size = 10.5;
          const fits = () =>
            slide.scrollHeight <= slide.clientHeight + 1 && slide.scrollWidth <= slide.clientWidth + 1;
          while (!fits() && size > 6.4) {
            size -= 0.3;
            slide.style.fontSize = `${size}pt`;
            for (const pre of slide.querySelectorAll("pre.code")) pre.style.fontSize = `${size - 2.4}pt`;
            for (const table of slide.querySelectorAll("table")) table.style.fontSize = `${size - 1.6}pt`;
          }
        }
      });
      await page.waitForTimeout(150);
    }
    const options =
      mode === "diapositivas"
        ? { path: pdfPath, width: "297mm", height: "167mm", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } }
        : {
            path: pdfPath,
            format: "A4",
            printBackground: true,
            displayHeaderFooter: true,
            headerTemplate: `<div style="width:100%;font-size:7pt;color:#74777f;padding:0 16mm;font-family:Segoe UI,sans-serif;">
              <span style="letter-spacing:.12em;text-transform:uppercase;">Hotel Marina del Sol · ${FECHA}</span></div>`,
            footerTemplate: `<div style="width:100%;font-size:7pt;color:#74777f;padding:0 16mm;font-family:Segoe UI,sans-serif;
              display:flex;justify-content:space-between;"><span>${doc_currentPrefix()}</span>
              <span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
            margin: { top: "18mm", right: "16mm", bottom: "16mm", left: "16mm" },
          };
    await page.pdf(options);
  } finally {
    await browser.close();
  }
}

let currentPrefix = "";
const doc_currentPrefix = () => currentPrefix;

// --- main ----------------------------------------------------------------------------------------

const main = async () => {
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  const results = [];

  for (const doc of DOCS) {
    if (ONLY && doc.prefix !== ONLY) continue;
    const mdPath = join(OUT_DIR, `${doc.prefix}_${FECHA}.md`);
    if (!existsSync(mdPath)) {
      console.log(`· omitido ${doc.prefix}: no existe ${mdPath}`);
      continue;
    }
    const markdown = readFileSync(mdPath, "utf8");
    const isSlides = doc.mode === "diapositivas";
    const html = isSlides ? buildDiapositivas(doc, markdown) : buildDocumento(doc, markdown);
    const htmlPath = join(OUT_DIR, `${doc.prefix}_${FECHA}.html`);
    writeFileSync(htmlPath, html, "utf8");
    const counts = isSlides
      ? { slides: (html.match(/class="slide"/g) ?? []).length }
      : { headings: (html.match(/<h[23] id=/g) ?? []).length };

    let pdfPath = null;
    if (!SKIP_PDF) {
      currentPrefix = doc.prefix;
      pdfPath = join(OUT_DIR, `${doc.prefix}_${FECHA}.pdf`);
      await renderPdf(htmlPath, pdfPath, doc.mode);
    }
    results.push({ prefix: doc.prefix, mode: doc.mode, htmlPath, pdfPath, ...counts });
    console.log(`✓ ${doc.prefix} (${doc.mode}) ${JSON.stringify(counts)}`);
  }

  return results;
};

main().catch((error) => {
  console.error("FALLO:", error.message);
  process.exit(1);
});
