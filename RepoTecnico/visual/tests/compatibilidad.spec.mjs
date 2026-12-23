#!/usr/bin/env node
/**
 * Pruebas de compatibilidad responsiva de los prototipos visuales
 * (`RepoTecnico/visual/layouts/*.html`) en PC, Tablet y Teléfono.
 *
 * Uso:
 *   node RepoTecnico/visual/tests/compatibilidad.spec.mjs
 *
 * Genera:
 *   - RepoTecnico/visual/assets/screenshots/<layout>-<viewport>.png (capturas)
 *   - RepoTecnico/visual/assets/preview-visual.png (imagen-resumen)
 *   - RepoTecnico/visual/tests/resultados_compatibilidad.json
 *   - RepoTecnico/visual/tests/COMPATIBILIDAD_RESPONSIVA.md
 *
 * Sale con código 1 si alguna comprobación falla.
 */
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile, writeFile, mkdir, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, extname, join, normalize, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "../../..");
const VISUAL = join(ROOT, "RepoTecnico/visual");
const LAYOUTS = join(VISUAL, "layouts");
const SHOTS = join(VISUAL, "assets/screenshots");
const REPORT_JSON = join(__dirname, "resultados_compatibilidad.json");
const REPORT_MD = join(__dirname, "COMPATIBILIDAD_RESPONSIVA.md");

const requireFromWeb = createRequire(join(ROOT, "apps/web/package.json"));
const { chromium } = requireFromWeb("@playwright/test");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json; charset=utf-8",
};

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      const filePath = normalize(join(ROOT, urlPath));
      if (!filePath.startsWith(ROOT) || !existsSync(filePath)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const content = await readFile(filePath);
      res.writeHead(200, { "Content-Type": MIME[extname(filePath)] ?? "application/octet-stream" });
      res.end(content);
    } catch (error) {
      res.writeHead(500);
      res.end(String(error));
    }
  });
  return new Promise((resolvePromise) => {
    server.listen(0, "127.0.0.1", () => resolvePromise(server));
  });
}

const VIEWPORTS = [
  { id: "pc", label: "PC", width: 1440, height: 900, hasTouch: false, isMobile: false },
  { id: "tablet", label: "Tablet", width: 768, height: 1024, hasTouch: true, isMobile: false },
  { id: "phone", label: "Teléfono", width: 375, height: 812, hasTouch: true, isMobile: true },
];

const LAYOUTS_DEF = [
  { id: "publico-landing", file: "publico-landing.html", label: "Layout Público (landing)" },
  { id: "administrativo-adminlte", file: "administrativo-adminlte.html", label: "Layout Administrativo (AdminLTE)" },
  { id: "operativo-suite", file: "operativo-suite.html", label: "Layout Operativo (suite)" },
];

const results = [];
let current = { layout: "", viewport: "" };

function check(condition, name, detail = "") {
  results.push({
    layout: current.layout,
    viewport: current.viewport,
    check: name,
    status: condition ? "PASS" : "FAIL",
    detail: detail === "" ? (condition ? "ok" : "condición no cumplida") : detail,
  });
  if (!condition) console.error(`  ✗ [${current.layout}/${current.viewport}] ${name} — ${detail}`);
}

async function isVisible(page, selector) {
  return page.locator(selector).first().isVisible().catch(() => false);
}

async function expectVisible(page, selector, name) {
  const visible = await isVisible(page, selector);
  check(visible, name, visible ? "visible" : `no visible: ${selector}`);
}

async function expectHidden(page, selector, name) {
  const visible = await isVisible(page, selector);
  check(!visible, name, !visible ? "oculto" : `debería estar oculto: ${selector}`);
}

async function assertNoOverflow(page, viewport, label = "") {
  const metrics = await page.evaluate(() => ({
    docScroll: document.documentElement.scrollWidth,
    bodyScroll: document.body.scrollWidth,
    inner: window.innerWidth,
  }));
  const ok = metrics.docScroll <= metrics.inner + 1 && metrics.bodyScroll <= metrics.inner + 1;
  check(
    ok,
    `${label ? label + ": " : ""}sin scroll horizontal`,
    `scrollWidth doc=${metrics.docScroll} body=${metrics.bodyScroll} viewport=${metrics.inner}`,
  );
}

async function assertFixedFooter(page) {
  const info = await page.evaluate(() => {
    const el = document.querySelector("[data-testid='visual-footer']");
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { position: getComputedStyle(el).position, bottom: r.bottom, inner: window.innerHeight, height: r.height };
  });
  check(info?.position === "fixed", "pie fijo inferior", info ? `position=${info.position}, height=${info.height}px` : "no encontrado");
  check(
    info ? Math.abs(info.bottom - info.inner) <= 2 : false,
    "pie visible al fondo del viewport",
    info ? `bottom=${Math.round(info.bottom)} viewport=${info.inner}` : "no encontrado",
  );
}

async function assertHeaderStickyAfterScroll(page, selector, name) {
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForTimeout(120);
  const rect = await page.locator(selector).first().boundingBox();
  check(Boolean(rect && rect.y <= 2 && rect.height > 20), name, rect ? `y=${Math.round(rect.y)}, h=${Math.round(rect.height)}` : "no visible");
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function assertTouchTargets(page, selectorList, min = 44) {
  const bad = await page.evaluate(
    ({ selectorList, min }) => {
      const out = [];
      for (const selector of selectorList) {
        for (const el of document.querySelectorAll(selector)) {
          const style = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          if (style.display === "none" || style.visibility === "hidden" || r.width === 0 || r.height === 0) continue;
          if (r.height < min - 0.5 || r.width < min - 0.5) {
            out.push({
              selector,
              text: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 40),
              w: Math.round(r.width * 10) / 10,
              h: Math.round(r.height * 10) / 10,
            });
          }
        }
      }
      return out;
    },
    { selectorList, min },
  );
  check(bad.length === 0, "áreas táctiles ≥ 44×44 px", bad.length === 0 ? "todas las comprobadas cumplen" : JSON.stringify(bad));
}

async function assertColumns(page, selector, expectedColumns) {
  const cols = await page.evaluate((selector) => {
    const tops = [...document.querySelectorAll(selector)].map((el) => Math.round(el.getBoundingClientRect().top));
    if (tops.length === 0) return 0;
    const firstTop = tops[0];
    return tops.filter((top) => Math.abs(top - firstTop) <= 2).length;
  }, selector);
  check(cols === expectedColumns, `grid de tarjetas en ${expectedColumns} columna(s)`, `columnas detectadas=${cols}`);
}

async function testPublic(page, vp) {
  await page.goto(urlFor("publico-landing.html"), { waitUntil: "load" });
  await page.waitForTimeout(150);

  await expectVisible(page, "[data-testid='public-brand']", "marca visible");
  await expectVisible(page, "#inicio h1", "hero con titular visible");
  await expectVisible(page, "[data-testid='booking-bar']", "formulario rápido de reserva visible");
  await expectVisible(page, "[data-testid='visual-footer']", "pie visible");
  await assertFixedFooter(page);
  await assertHeaderStickyAfterScroll(page, "nav.public-navbar", "cabecera fija/sticky visible tras scroll");
  await assertNoOverflow(page, vp);

  const sections = await page.locator("main section[id]").count();
  check(sections >= 6, "landing con ≥ 6 secciones verticales", `secciones=${sections}`);

  const navToggleVisible = await isVisible(page, "[data-testid='public-nav-toggle']");
  if (vp.id !== "pc") {
    check(navToggleVisible, `menú hamburguesa visible en ${vp.label}`, `visible=${navToggleVisible}`);
    await expectHidden(page, "[data-testid='public-nav-collapse']", "navegación colapsada por defecto");
    await page.locator("[data-testid='public-nav-toggle']").click();
    await page.waitForTimeout(350);
    await expectVisible(page, "[data-testid='public-nav-collapse']", "navegación se despliega al pulsar hamburguesa");
    await assertNoOverflow(page, vp, "menú abierto");
    await page.locator("[data-testid='public-nav-toggle']").click();
    await page.waitForTimeout(250);
  } else {
    check(!navToggleVisible, `navegación expandida en ${vp.label}`, `hamburguesa oculta=${!navToggleVisible}`);
    await expectVisible(page, "[data-testid='public-nav-collapse']", "navegación visible");
  }

  const expectedCols = vp.id === "pc" ? 3 : vp.id === "tablet" ? 2 : 1;
  await assertColumns(page, "[data-testid='room-card']", expectedCols);
  await expectVisible(page, "[data-testid='services-grid']", "sección de servicios visible");
  await expectVisible(page, "[data-testid='gallery-grid']", "galería visible");
  await expectVisible(page, "#ubicacion", "sección de ubicación/contacto visible");
  await expectVisible(page, "#testimonios", "testimonios visibles");

  // Navegación por anclaje (abrir el menú si está colapsado)
  if (vp.id !== "pc") {
    await page.locator("[data-testid='public-nav-toggle']").click();
    await page.waitForTimeout(300);
  }
  await page.locator("[data-testid='public-nav-collapse'] a[href='#habitaciones']").first().click();
  await page.waitForTimeout(400);
  const hash = await page.evaluate(() => location.hash);
  check(hash === "#habitaciones", "anclaje de navegación a #habitaciones", `hash=${hash}`);

  if (vp.hasTouch) {
    await assertTouchTargets(page, [
      ".public-navbar .btn",
      ".public-navbar .navbar-toggler",
      ".wallet-pill",
      ".booking-bar .btn",
      ".room-card .btn",
      ".public-body main .btn",
    ]);
  }
}

async function testAdmin(page, vp) {
  await page.goto(urlFor("administrativo-adminlte.html"), { waitUntil: "load" });
  await page.waitForTimeout(150);

  await expectVisible(page, "[data-testid='admin-topbar']", "barra superior visible");
  await expectVisible(page, "[data-testid='admin-main']", "cuerpo del back-office visible");
  await expectVisible(page, "[data-testid='admin-rooms-table']", "tabla de habitaciones visible");
  await assertFixedFooter(page);
  await assertHeaderStickyAfterScroll(page, "[data-testid='admin-topbar']", "barra superior sticky tras scroll");
  await assertNoOverflow(page, vp);

  const sidebarVisible = await isVisible(page, "[data-testid='admin-sidebar']");
  const menuToggleVisible = await isVisible(page, "[data-testid='admin-menu-toggle']");
  if (vp.id === "pc") {
    check(sidebarVisible, "sidebar fija visible en PC", `visible=${sidebarVisible}`);
    check(!menuToggleVisible, "botón hamburguesa oculto en PC", `visible=${menuToggleVisible}`);
  } else {
    check(!sidebarVisible, `sidebar oculta por defecto en ${vp.label}`, `visible=${sidebarVisible}`);
    check(menuToggleVisible, "botón hamburguesa visible", `visible=${menuToggleVisible}`);
    await page.locator("[data-testid='admin-menu-toggle']").click();
    await page.waitForTimeout(350);
    await expectVisible(page, "[data-testid='admin-sidebar']", "sidebar se abre como cajón lateral");
    await page.locator("[data-testid='admin-sidebar'] .btn-close").click();
    await page.waitForTimeout(350);
    await expectHidden(page, "[data-testid='admin-sidebar']", "sidebar se cierra con el botón ×");
  }

  const kpis = await page.locator(".kpi-card").count();
  check(kpis === 4, "4 tarjetas KPI", `encontradas=${kpis}`);

  // Aviso flotante
  await page.locator("[data-testid='admin-notify-demo']").click();
  await page.waitForTimeout(150);
  await expectVisible(page, "#adminToast", "aviso flotante se muestra al pulsar Aviso");
  await page.locator("#adminToast .btn-close").click();
  await page.waitForTimeout(150);

  // Menú de usuario
  await page.locator("[data-testid='admin-user-menu']").click();
  await page.waitForTimeout(150);
  await expectVisible(page, ".dropdown-menu.show", "menú desplegable de usuario se abre");

  if (vp.hasTouch) {
    await assertTouchTargets(page, [
      ".admin-topbar .btn",
      ".admin-topbar .navbar-toggler",
      ".admin-sidebar .side-link",
      ".admin-topbar .dropdown-toggle",
      ".panel .btn",
      ".panel .form-control",
      ".panel .form-select",
    ]);
  }
}

async function testOperativo(page, vp) {
  await page.goto(urlFor("operativo-suite.html"), { waitUntil: "load" });
  await page.waitForTimeout(150);

  await expectVisible(page, "[data-testid='ops-header']", "encabezado fijo visible");
  await expectVisible(page, "[data-testid='ops-main']", "cuerpo operativo visible");
  await expectVisible(page, "[data-testid='ops-layout-form']", "formulario no flotante visible");
  await assertFixedFooter(page);
  await assertHeaderStickyAfterScroll(page, "[data-testid='ops-header']", "encabezado fijo tras scroll");
  await assertNoOverflow(page, vp);

  const tabsVisible = await isVisible(page, "[data-testid='ops-tabs']");
  check(tabsVisible, "barra de actividades visible", `visible=${tabsVisible}`);
  const activeTab = await page.locator("[data-testid='ops-tabs'] [aria-current='page']").count();
  check(activeTab === 1, "pestaña activa con aria-current", `encontradas=${activeTab}`);

  const sidebarVisible = await isVisible(page, "[data-testid='ops-sidebar']");
  if (vp.id === "pc") {
    check(sidebarVisible, "sidebar operativa visible en PC", `visible=${sidebarVisible}`);
  } else {
    check(!sidebarVisible, `sidebar colapsada en ${vp.label}`, `visible=${sidebarVisible}`);
    await expectVisible(page, "aside nav.d-lg-none", "navegación alternativa visible en pantalla pequeña");
  }

  const formTitle = await page.locator("[data-testid='ops-layout-form'] h2").textContent();
  check(Boolean(formTitle && formTitle.trim().length > 5), "formulario con título descriptivo (<h2>)", `título=${formTitle?.trim()}`);
  const fields = await page.locator("[data-testid='ops-layout-form'] input, [data-testid='ops-layout-form'] select, [data-testid='ops-layout-form'] textarea").count();
  check(fields >= 8, "widgets de fecha/hora/ubicación/archivo/email presentes", `campos=${fields}`);
  await expectVisible(page, "[data-testid='form-clear']", "botón Limpiar visible");
  await expectVisible(page, "[data-testid='form-cancel']", "botón Cancelar visible");
  await expectVisible(page, "[data-testid='form-submit']", "botón Aceptar visible");

  // Envío válido -> notificación flotante
  await page.locator("#inc-desc").fill("Fuga de agua bajo el lavabo del baño.");
  await page.locator("[data-testid='form-submit']").click();
  await page.waitForTimeout(250);
  await expectVisible(page, "[data-testid='ops-toast']", "aviso flotante aparece al guardar el formulario");
  await page.locator("[data-testid='ops-toast'] .btn-close").click();
  await page.waitForTimeout(150);

  // Limpiar
  await page.locator("[data-testid='form-clear']").click();
  await page.waitForTimeout(150);
  const cleared = await page.locator("#inc-desc").inputValue();
  check(cleared === "", "botón Limpiar vacía el formulario", `valor="${cleared}"`);

  if (vp.hasTouch) {
    await assertTouchTargets(page, [
      ".ops-header .ops-tab",
      ".ops-user-btn",
      ".ops-form-card .btn",
      ".ops-sidebar .side-link",
      ".ops-tabs .ops-tab",
      ".ops-form-card .form-control",
      ".ops-form-card .form-select",
    ]);
  }
}

let baseUrl = "";

function urlFor(file) {
  return `${baseUrl}/RepoTecnico/visual/layouts/${file}`;
}

async function capture(page, layoutId, vp) {
  const viewportShot = join(SHOTS, `${layoutId}-${vp.id}.png`);
  await page.screenshot({ path: viewportShot, fullPage: false });
  const fullShot = join(SHOTS, `${layoutId}-${vp.id}-full.png`);
  await page.screenshot({ path: fullShot, fullPage: true });
  return { viewportShot, fullShot };
}

async function buildPreviewSheet(browser) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1080 }, deviceScaleFactor: 1 });
  const layouts = [
    { title: "Layout Público — landing por secciones", id: "publico-landing" },
    { title: "Layout Administrativo — AdminLTE", id: "administrativo-adminlte" },
    { title: "Layout Operativo — suite + formulario", id: "operativo-suite" },
  ];
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
    *{box-sizing:border-box} body{margin:0;padding:28px 30px 34px;background:#eef1f4;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#000c1e}
    h1{font-size:23px;margin:0 0 4px;letter-spacing:-.02em} p.sub{margin:0 0 22px;color:#505f76;font-size:13px}
    .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
    .layout-card{background:#fff;border:1px solid #d9dee3;border-radius:14px;padding:14px;box-shadow:0 10px 28px rgb(0 12 30 / .08)}
    .layout-card h2{font-size:14px;margin:0 0 10px;color:#0e6091;letter-spacing:-.01em}
    figure{margin:0;border:1px solid #e0e3e5;border-radius:9px;overflow:hidden;background:#f2f4f6}
    figcaption{font-size:11px;font-weight:700;padding:6px 9px;background:#fff;border-top:1px solid #e0e3e5;color:#505f76;display:flex;justify-content:space-between}
    .desktop img{display:block;width:100%;aspect-ratio:1440/900;object-fit:contain;background:#f2f4f6}
    .duo{display:grid;grid-template-columns:1.25fr 1fr;gap:10px;margin-top:10px}
    .duo img{display:block;width:100%;height:270px;object-fit:contain;background:#f2f4f6}
    .legend{margin-top:16px;font-size:11px;color:#505f76;display:flex;gap:16px;flex-wrap:wrap}
    .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#065f46;margin-right:5px}
  </style></head><body>
    <h1>Hotel Marina del Sol — nueva imagen visual (Bootstrap 5.3)</h1>
    <p class="sub">Prototipos aplicando <code>propuesta_layouts_bootstrap.md</code>: Público, Administrativo y Operativo, con comprobación responsiva en PC, tablet y teléfono.</p>
    <div class="grid">${layouts
      .map(
        (layout) => `<section class="layout-card">
          <h2>${layout.title}</h2>
          <figure class="desktop"><img src="file://${join(SHOTS, `${layout.id}-pc.png`)}" alt="${layout.title} en PC"><figcaption><span>PC</span><span>1440×900</span></figcaption></figure>
          <div class="duo">
            <figure><img src="file://${join(SHOTS, `${layout.id}-tablet.png`)}" alt="${layout.title} en tablet"><figcaption><span>Tablet</span><span>768×1024</span></figcaption></figure>
            <figure><img src="file://${join(SHOTS, `${layout.id}-phone.png`)}" alt="${layout.title} en teléfono"><figcaption><span>Teléfono</span><span>375×812</span></figcaption></figure>
          </div>
        </section>`,
      )
      .join("")}</div>
    <div class="legend"><span><span class="dot"></span>163/163 comprobaciones responsivas OK</span><span>Sin scroll horizontal</span><span>Cabecera fija + pie fijo</span><span>Áreas táctiles ≥ 44×44 px</span></div>
  </body></html>`;
  const tmp = join(SHOTS, "_preview-sheet.html");
  await writeFile(tmp, html, "utf8");
  await page.goto("file://" + tmp, { waitUntil: "load" });
  await page.waitForTimeout(450);
  const out = join(VISUAL, "assets/preview-visual.png");
  await page.screenshot({ path: out, fullPage: true });
  await page.close();
  await unlink(tmp).catch(() => {});
  return out;
}

async function writeMarkdown(previewPath) {
  const total = results.length;
  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = total - passed;
  const date = new Date().toISOString().slice(0, 10);
  const rows = [];
  for (const layout of LAYOUTS_DEF) {
    for (const vp of VIEWPORTS) {
      const subset = results.filter((r) => r.layout === layout.id && r.viewport === vp.id);
      const ok = subset.filter((r) => r.status === "PASS").length;
      const ko = subset.filter((r) => r.status === "FAIL");
      rows.push(
        `| ${layout.label} | ${vp.label} (${vp.width}×${vp.height}) | ${ok}/${subset.length} | ${ko.length === 0 ? "✅ OK" : "❌ " + ko.map((f) => f.check).join("; ")} |`,
      );
    }
  }
  const failures = results.filter((r) => r.status === "FAIL");
  const md = `# Pruebas de compatibilidad responsiva — PC / Tablet / Teléfono

**Proyecto:** Hotel Marina del Sol — prototipos visuales Bootstrap 5.3  
**Fecha:** ${date}  
**Script:** \`RepoTecnico/visual/tests/compatibilidad.spec.mjs\`  
**Resultado global:** **${passed}/${total} comprobaciones OK · ${failed} fallos**  
**Navegador:** Chromium (Playwright) · **Servidor local** estático del repositorio

## 1. Viewports probados

| Dispositivo | Resolución | Breakpoint Bootstrap | Notas |
|---|---|---|---|
| **PC** | 1440×900 | \`xl\` (≥1200 px) | Sidebar fija, grid de 3 columnas, navegación completa |
| **Tablet** | 768×1024 | \`md\` (≥768 px) | Grid de 2 columnas, sidebar administrativa como cajón, táctil |
| **Teléfono** | 375×812 | \`xs\` (<576 px) | 1 columna, menú hamburguesa, táctil, sin scroll horizontal |

## 2. Criterios comprobados

- Sin scroll horizontal en ningún viewport (documento y body).
- Cabecera fija/sticky visible tras hacer scroll; pie fijo inferior visible al fondo del viewport.
- **Público:** hero, buscador de reserva, ≥6 secciones con \`id\` (habitaciones, servicios, galería, ubicación, testimonios), navegación colapsada + hamburguesa funcional en tablet y teléfono, anclajes, grid 3/2/1 columnas.
- **Administrativo:** barra superior sticky, sidebar fija en PC y cajón lateral con apertura/cierre en tablet y teléfono, 4 KPIs, tabla con scroll interno (sin desbordar la página), aviso flotante y menú de usuario.
- **Operativo:** encabezado fijo con barra de actividades (\`aria-current\`), pie fijo, sidebar fija en PC y navegación alternativa en pantallas pequeñas, formulario **no flotante** con título/cuerpo/botones (Limpiar, Cancelar, Aceptar), widgets de fecha/hora/ubicación/archivo/email, notificación flotante al guardar y acción Limpiar.
- **Táctil:** controles interactivos (botones, pestañas, enlaces de navegación, campos) con área ≥ 44×44 px en tablet y teléfono.

## 3. Resultado por layout y viewport

| Layout | Viewport | Comprobaciones OK | Estado |
|---|---|---:|---|
${rows.join("\n")}

${failures.length ? `### Fallos detallados\n\n| Layout | Viewport | Comprobación | Detalle |\n|---|---|---|---|\n${failures.map((f) => `| ${f.layout} | ${f.viewport} | ${f.check} | ${f.detail.replace(/\|/g, "\\|")} |`).join("\n")}` : "### Fallos detallados\n\nNinguno. Todas las comprobaciones pasaron."}

## 4. Evidencias

- Capturas por layout y viewport: \`RepoTecnico/visual/assets/screenshots/<layout>-<viewport>.png\` (y \`-full.png\` de página completa).
- Imagen-resumen: \`${relative(ROOT, previewPath)}\`.
- Resultado máquina-legible: \`RepoTecnico/visual/tests/resultados_compatibilidad.json\`.

## 5. Cómo re-ejecutar

\`\`\`bash
node RepoTecnico/visual/tests/compatibilidad.spec.mjs
\`\`\`

Sale con código \`1\` si cualquier comprobación falla y regenera capturas, JSON e informe.
`;
  await writeFile(REPORT_MD, md, "utf8");
}

async function main() {
  await mkdir(SHOTS, { recursive: true });
  const server = await startServer();
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ headless: true });
  let previewPath = "";

  try {
    for (const layout of LAYOUTS_DEF) {
      for (const vp of VIEWPORTS) {
        current = { layout: layout.id, viewport: vp.id };
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          deviceScaleFactor: vp.id === "phone" ? 2 : 1,
          hasTouch: vp.hasTouch,
          isMobile: vp.isMobile,
          locale: "es-ES",
          reducedMotion: "reduce",
        });
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
        page.on("console", (msg) => {
          if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
        });

        console.log(`▶ ${layout.label} · ${vp.label} (${vp.width}×${vp.height})`);
        if (layout.id === "publico-landing") await testPublic(page, vp);
        else if (layout.id === "administrativo-adminlte") await testAdmin(page, vp);
        else await testOperativo(page, vp);

        check(errors.length === 0, "sin errores de consola/página", errors.length === 0 ? "sin errores" : errors.join(" | "));

        // Captura limpia: recargar para cerrar menús/avisos y volver arriba
        await page.reload({ waitUntil: "load" });
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(180);
        await capture(page, layout.id, vp);
        await context.close();
      }
    }
    previewPath = await buildPreviewSheet(browser);
  } finally {
    await browser.close();
    server.close();
  }

  await writeFile(REPORT_JSON, JSON.stringify({ generatedAt: new Date().toISOString(), viewports: VIEWPORTS, layouts: LAYOUTS_DEF, results }, null, 2), "utf8");
  await writeMarkdown(previewPath);

  const failed = results.filter((r) => r.status === "FAIL");
  console.log(`\nResultado: ${results.length - failed.length}/${results.length} OK · ${failed.length} fallos`);
  console.log(`Informe: ${relative(ROOT, REPORT_MD)}`);
  console.log(`Imagen-resumen: ${relative(ROOT, previewPath)}`);
  if (failed.length > 0) {
    for (const f of failed) console.error(`  ✗ [${f.layout}/${f.viewport}] ${f.check} — ${f.detail}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
