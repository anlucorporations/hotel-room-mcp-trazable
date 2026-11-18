/**
 * helpers/captura.mjs — captura PNG OBLIGATORIA por escenario.
 *
 * Destino: RepoPrueba/capturas/<ID_Gherkin>_<wallet>_<plataforma>_<YYYY-MM-DD>_<HHMMSS>.png
 * (hora local de la VM de ejecución; el TZ se documenta en el NDJSON del resumen).
 *
 * Dos modos:
 *   - capturarPagina(page, meta): screenshot real de la página Playwright (fullPage, con
 *     degradación a viewport si el render falla).
 *   - capturarMarcador(meta): PNG de marcador generado sin navegador (sólido, sin texto) para los
 *     casos que NO abren navegador (N/A, BLOCKED por dependencia antes de lanzar). El detalle del
 *     NDJSON explica por qué no hay captura real; el fichero garantiza la regla "1 PNG por escenario".
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

export const DIR_CAPTURAS = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../capturas"
);

function selloTiempo(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  const fecha = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const hora = `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  return { fecha, hora };
}

/** Nombre de fichero estándar de captura. */
export function nombreCaptura(idGherkin, wallet, plataforma) {
  const { fecha, hora } = selloTiempo();
  const seguro = (s) => String(s ?? "desconocido").replace(/[^A-Za-z0-9._-]+/g, "-");
  return `${seguro(idGherkin)}_${seguro(wallet)}_${seguro(plataforma)}_${fecha}_${hora}.png`;
}

/** Garantiza el directorio de capturas. */
export function asegurarDirectorio(dir = DIR_CAPTURAS) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * Captura la página de Playwright. Devuelve la ruta absoluta del PNG o null si falla
 * (el fallo queda registrado por el llamante en `detalle`).
 */
export async function capturarPagina(page, idGherkin, wallet, plataforma, dir = DIR_CAPTURAS) {
  asegurarDirectorio(dir);
  const fichero = path.join(dir, nombreCaptura(idGherkin, wallet, plataforma));
  try {
    await page.screenshot({ path: fichero, fullPage: true, timeout: 15_000 });
  } catch {
    try {
      await page.screenshot({ path: fichero, timeout: 10_000 });
    } catch (e2) {
      console.error(`[captura] no se pudo capturar ${fichero}: ${e2.message}`);
      return null;
    }
  }
  return fichero;
}

/* ── PNG de marcador sin navegador (mínimo, con CRC real) ─────────────────── */

const CRC_TABLA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLA[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunkPNG(tipo, datos) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(datos.length, 0);
  const tipoYdatos = Buffer.concat([Buffer.from(tipo, "ascii"), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(tipoYdatos), 0);
  return Buffer.concat([len, tipoYdatos, crc]);
}

/** PNG RGBA 320×96 sólido (fondo azul oscuro) sin texto; marca "no hubo navegador". */
function pngMarcador() {
  const ancho = 320, alto = 96;
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ancho, 0);
  cabecera.writeUInt32BE(alto, 4);
  cabecera[8] = 8; // bits por canal
  cabecera[9] = 6; // colorType RGBA
  cabecera[10] = 0; cabecera[11] = 0; cabecera[12] = 0;
  const fila = Buffer.alloc(1 + ancho * 4);
  for (let x = 0; x < ancho; x++) {
    fila[1 + x * 4] = 23; fila[2 + x * 4] = 52; fila[3 + x * 4] = 82; fila[4 + x * 4] = 255;
  }
  const crudo = Buffer.concat(Array.from({ length: alto }, () => fila));
  const idat = zlib.deflateSync(crudo, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunkPNG("IHDR", cabecera),
    chunkPNG("IDAT", idat),
    chunkPNG("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * Escribe el PNG de marcador para un caso que no abrió navegador.
 * Devuelve la ruta absoluta del PNG.
 */
export function capturarMarcador(idGherkin, wallet, plataforma, dir = DIR_CAPTURAS) {
  asegurarDirectorio(dir);
  const fichero = path.join(dir, nombreCaptura(idGherkin, wallet, plataforma));
  fs.writeFileSync(fichero, pngMarcador());
  return fichero;
}
