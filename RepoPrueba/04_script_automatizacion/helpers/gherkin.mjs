/**
 * helpers/gherkin.mjs — parser Gherkin mínimo propio (sin dependencias) para los .feature
 * del formato de RepoPrueba/03_features (FASE 2, QA Web3).
 *
 * Soporta el dialecto del repo (español):
 *   - Líneas de tags: @REQ-WALLET-NN @plataforma:... @navegador:... @wallet:... @prioridad:... @modo:...
 *   - Característica: / Antecedentes: (background) / Esquema del Escenario: (outline) / Escenario:
 *   - Pasos: Dado / Cuando / Entonces / Y (y variantes Dada/Dados/Dadas/Dad = prefijo "Dad")
 *   - Bloques "Ejemplos:" con tablas | a | b | (múltiples tablas por outline)
 *   - Comentarios de línea completa que empiezan por # (con o sin sangría)
 *
 * Reglas de trazabilidad:
 *   - El primer tag @REQ-WALLET-NN del escenario define su requisito.
 *   - El ID_Gherkin de cada caso EXPANDIDO es  <REQ>_E<ordinal>  (ordinal por requisito dentro
 *     del fichero .feature, contando filas de Ejemplos como casos independientes).
 *
 * Exporta: parseFeatureFile(texto, ruta), loadFeatureDir(dir), tag helpers.
 */

import fs from "node:fs";
import path from "node:path";

const STEP_RE =
  /^(Dad[oa]s?|Dado|Dada|Dados|Dadas|Cuando|Entonces|Y|E|Pero)\b[:\s]?\s*(.*)$/i;

/** Extrae los tags de una línea (tokens que empiezan por @). */
export function parseTags(line) {
  return line.trim().split(/\s+/).filter((t) => t.startsWith("@"));
}

/** De tags a objeto estructurado: req, plataformas, navegador, wallets, prioridad, modo. */
export function tagSet(tags) {
  const set = {
    req: null,
    reqs: [],
    plataformas: [],
    navegador: null,
    wallets: [],
    prioridad: "media",
    modo: [], // lista de modos admitidos: "real" y/o "simulada"
    raw: tags,
  };
  for (const t of tags) {
    if (t.startsWith("@REQ-WALLET")) {
      const req = t.slice(1);
      set.reqs.push(req);
      if (!set.req) set.req = req;
    } else if (t.startsWith("@plataforma:")) {
      set.plataformas = t.slice("@plataforma:".length).split(",").map((s) => s.trim()).filter(Boolean);
    } else if (t.startsWith("@navegador:")) {
      set.navegador = t.slice("@navegador:".length).trim();
    } else if (t.startsWith("@wallet:")) {
      set.wallets = t.slice("@wallet:".length).split(",").map((s) => s.trim()).filter(Boolean);
    } else if (t.startsWith("@prioridad:")) {
      set.prioridad = t.slice("@prioridad:".length).trim();
    } else if (t.startsWith("@modo:")) {
      set.modo = t.slice("@modo:".length).split("|").map((s) => s.trim()).filter(Boolean);
    }
  }
  return set;
}

/**
 * Parsea un fichero .feature completo y devuelve:
 * { ruta, nombre, descripcion, antecedentes: {titulo, pasos[]}, escenarios: [...] }
 * Cada escenario: { titulo, tipo: 'escenario'|'esquema', tags[], tagSet, pasos[], ejemplos: [tablas] }
 * Cada paso: { tipo: 'dado'|'cuando'|'entonces'|'y', texto }
 */
export function parseFeatureFile(texto, ruta = "") {
  const lineas = texto.split(/\r?\n/);
  const out = {
    ruta,
    nombre: "",
    descripcion: [],
    antecedentes: { titulo: "", pasos: [] },
    escenarios: [],
  };

  let bloque = null; // escenario en construcción
  let enAntecedentes = false;
  let enEjemplos = false;
  let tablaActual = null;
  let tagsPendientes = [];

  const cerrarBloque = () => {
    if (bloque) {
      bloque.tagSet = tagSet(bloque.tags);
      out.escenarios.push(bloque);
      bloque = null;
    }
    tagsPendientes = [];
    enEjemplos = false;
    tablaActual = null;
  };

  for (let i = 0; i < lineas.length; i++) {
    const cruda = lineas[i];
    const linea = cruda.trim();

    // comentario de línea completa
    if (!linea || linea.startsWith("#")) continue;

    // línea de tags (puede preceder a Antecedentes/Escenario/Esquema)
    if (linea.startsWith("@")) {
      if (bloque) cerrarBloque(); // tags de un escenario nuevo tras otro
      tagsPendientes = tagsPendientes.concat(parseTags(linea));
      continue;
    }

    if (/^Característica:/i.test(linea)) {
      out.nombre = linea.replace(/^Característica:\s*/i, "").trim();
      continue;
    }

    if (/^Antecedentes:/i.test(linea)) {
      enAntecedentes = true;
      out.antecedentes.titulo = linea.replace(/^Antecedentes:\s*/i, "").trim();
      continue;
    }

    if (/^(Esquema del Escenario|Esquema del escenario):/i.test(linea)) {
      enAntecedentes = false;
      const pendientes = tagsPendientes.slice(); // capturar ANTES de cerrar (cerrarBloque las limpia)
      cerrarBloque();
      bloque = {
        tipo: "esquema",
        titulo: linea.replace(/^(Esquema del Escenario|Esquema del escenario):\s*/i, "").trim(),
        tags: pendientes,
        pasos: [],
        ejemplos: [],
        linea: i + 1,
      };
      tagsPendientes = [];
      continue;
    }

    if (/^Escenario:/i.test(linea)) {
      enAntecedentes = false;
      const pendientes = tagsPendientes.slice(); // capturar ANTES de cerrar (cerrarBloque las limpia)
      cerrarBloque();
      bloque = {
        tipo: "escenario",
        titulo: linea.replace(/^Escenario:\s*/i, "").trim(),
        tags: pendientes,
        pasos: [],
        ejemplos: [],
        linea: i + 1,
      };
      tagsPendientes = [];
      continue;
    }

    if (/^Ejemplos:/i.test(linea)) {
      enEjemplos = true;
      tablaActual = { titulo: linea.replace(/^Ejemplos:\s*/i, "").trim(), filas: [] };
      if (bloque) bloque.ejemplos.push(tablaActual);
      continue;
    }

    // fila de tabla de Ejemplos: | wallet | rdns |
    if (linea.startsWith("|")) {
      const celdas = linea
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim());
      if (enEjemplos && tablaActual) tablaActual.filas.push(celdas);
      continue;
    }

    // pasos
    const m = STEP_RE.exec(linea);
    if (m && (enAntecedentes || bloque)) {
      const paso = { tipo: normalizarTipo(m[1]), texto: m[2].trim(), linea: i + 1 };
      if (enAntecedentes) out.antecedentes.pasos.push(paso);
      else if (bloque) bloque.pasos.push(paso);
      continue;
    }

    // texto descriptivo (Como / quiero / para …) u otra línea suelta
    if (!bloque) out.descripcion.push(linea);
  }
  cerrarBloque();
  return out;
}

function normalizarTipo(palabra) {
  const p = palabra.toLowerCase();
  if (p.startsWith("dado") || p.startsWith("dad")) return "dado";
  if (p.startsWith("cuando")) return "cuando";
  if (p.startsWith("entonces")) return "entonces";
  return "y";
}

/** Sustituye placeholders <x> del paso por los valores de la fila.
 *  `mapa` es un objeto {nombreColumna: valor, índiceComoCadena: valor}. */
export function expandirPlantilla(texto, mapa) {
  if (!mapa) return texto;
  return texto.replace(/<([^<>]+)>/g, (full, clave) => {
    const k = clave.trim().toLowerCase();
    return mapa[k] ?? full; // si no hay columna, se deja el placeholder tal cual
  });
}

/**
 * Carga un directorio de .feature y devuelve un catálogo plano de CASOS EXPANDIDOS:
 * [{ id, req, feature, featureRuta, escenario, plataforma, navegador, wallets, prioridad,
 *    modo, pasos, tags }]
 * — outline: una entrada por fila de todos los bloques Ejemplos (placeholders sustituidos).
 * — escenario simple: una entrada.
 * El orden es el de los ficheros (orden natural por nombre) y el de los escenarios dentro.
 */
export function loadFeatureDir(dir) {
  const ficheros = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".feature"))
    .sort((a, b) => a.localeCompare(b, "es"));

  const casos = [];
  for (const f of ficheros) {
    const ruta = path.join(dir, f);
    const feature = parseFeatureFile(fs.readFileSync(ruta, "utf8"), ruta);
    const contadores = {}; // req -> ordinal de caso expandido dentro del fichero
    for (const esc of feature.escenarios) {
      const req = esc.tagSet.req ?? `SIN-REQ-${esc.linea}`;
      const filas = combinarEjemplos(esc);
      if (filas.length === 0) filas.push(null); // escenario simple
      for (const caso of filas) {
        contadores[req] = (contadores[req] ?? 0) + 1;
        const id = `${req}_E${contadores[req]}`;
        const fila = caso ? caso.fila : null;
        const headers = caso ? caso.headers : [];
        // mapa de sustitución: nombre de columna -> valor (más índices numéricos)
        const mapa = {};
        if (fila) {
          fila.forEach((v, i) => {
            if (headers[i]) mapa[headers[i]] = v;
            mapa[String(i)] = v;
          });
        }
        const sustituir = (t) => (fila ? expandirPlantilla(t, mapa) : t);
        // cartera de la fila: SOLO si la tabla declara una columna "wallet"
        // (tablas de otros esquemas —p. ej. projectId— no definen cartera)
        const idxWallet = headers.indexOf("wallet");
        const walletFila = idxWallet >= 0 && fila ? fila[idxWallet] ?? null : null;
        casos.push({
          id,
          req,
          feature: feature.nombre,
          featureFichero: f,
          featureRuta: ruta,
          escenario: sustituir(esc.titulo),
          tipo: esc.tipo,
          plataforma: esc.tagSet.plataformas.map(sustituir),
          navegador: esc.tagSet.navegador,
          wallets: esc.tagSet.wallets.map(sustituir),
          walletFila,
          prioridad: esc.tagSet.prioridad,
          modo: esc.tagSet.modo,
          tags: esc.tags,
          pasos: [...feature.antecedentes.pasos, ...esc.pasos].map((p) => ({
            ...p,
            texto: sustituir(p.texto),
          })),
        });
      }
    }
  }
  return casos;
}

/** Devuelve las filas de datos de todos los bloques Ejemplos del outline (sin la cabecera),
 *  cada una como { headers, fila } para poder localizar columnas por nombre. */
function combinarEjemplos(esc) {
  const filas = [];
  for (const tabla of esc.ejemplos) {
    if (tabla.filas.length === 0) continue;
    const headers = tabla.filas[0].map((h) => h.trim().toLowerCase());
    for (const f of tabla.filas.slice(1)) filas.push({ headers, fila: f });
  }
  return filas;
}

/** Orden de prioridad para la ejecución: alta > media > baja (desconocida = media). */
export function pesoPrioridad(p) {
  return { alta: 3, media: 2, baja: 1 }[String(p).toLowerCase()] ?? 2;
}
