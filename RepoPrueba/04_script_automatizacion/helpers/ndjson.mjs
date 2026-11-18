/**
 * helpers/ndjson.mjs — registro de resultados en NDJSON (un objeto JSON por línea).
 *
 * Destino: RepoPrueba/05_resultados/resultados.ndjson (acumulativo entre ejecuciones).
 * Esquema OBLIGATORIO de cada línea:
 *   { id, feature, escenario, wallet, plataforma, modo,
 *     estado: PASS|FAIL|BLOCKED|N/A|NOT_RUN,
 *     duracion_ms, captura, detalle }
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DIR_RESULTADOS = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../05_resultados"
);

export const FICHERO_NDJSON = path.join(DIR_RESULTADOS, "resultados.ndjson");

export const ESTADOS = ["PASS", "FAIL", "BLOCKED", "N/A", "NOT_RUN"];

/** Crea 05_resultados/ si falta y devuelve el fichero activo. */
export function asegurarDirectorio(dir = DIR_RESULTADOS) {
  fs.mkdirSync(dir, { recursive: true });
  return FICHERO_NDJSON;
}

/** Normaliza y serializa un resultado (orden de campos estable) y lo AÑADE al NDJSON. */
export function registrar(resultado, fichero = FICHERO_NDJSON) {
  asegurarDirectorio(path.dirname(fichero));
  const linea = {
    id: resultado.id ?? "SIN_ID",
    feature: resultado.feature ?? "",
    escenario: resultado.escenario ?? "",
    wallet: resultado.wallet ?? "",
    plataforma: resultado.plataforma ?? "",
    modo: resultado.modo ?? "",
    estado: ESTADOS.includes(resultado.estado) ? resultado.estado : "NOT_RUN",
    duracion_ms: Number.isFinite(resultado.duracion_ms) ? Math.round(resultado.duracion_ms) : 0,
    captura: resultado.captura ?? null,
    detalle: resultado.detalle ?? "",
  };
  fs.appendFileSync(fichero, JSON.stringify(linea) + "\n", "utf8");
  return linea;
}

/** Lee todas las líneas válidas del NDJSON (para resúmenes). */
export function leer(fichero = FICHERO_NDJSON) {
  if (!fs.existsSync(fichero)) return [];
  return fs
    .readFileSync(fichero, "utf8")
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

/** Resumen de conteos por estado (útil para el cierre del runner). */
export function resumen(fichero = FICHERO_NDJSON) {
  const filas = leer(fichero);
  const conteo = { PASS: 0, FAIL: 0, BLOCKED: 0, "N/A": 0, NOT_RUN: 0 };
  for (const f of filas) if (f.estado in conteo) conteo[f.estado] += 1;
  return { fichero, total: filas.length, conteo };
}
