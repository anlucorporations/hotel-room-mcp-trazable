import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Guardián de **nombres de imagen** de toda la plataforma (catálogo
 * `RepoTecnico/catalogo_imagenes.md`).
 *
 * La carpeta `docs/imagenes` mezclaba tres cosas —fotos de habitación, imágenes de contenido y
 * ilustraciones de manuales— y dos de las tres no seguían ningún patrón: `sencilla_hotel.jpg` no lo
 * podía servir ninguna ruta (los validadores exigen `<nº>-<tipo>-<fecha>-<n>.jpg` o
 * `hotel-<seccion>-<fecha>-<n>.jpg`) y las ilustraciones de manual no se distinguían de lo que se
 * sube desde el back-office. Aquí se convierte el catálogo en un invariante:
 *
 *   1. **Todo fichero** de `docs/imagenes/` pertenece a una de las tres familias (más el índice).
 *   2. Las fotografías que la aplicación sirve pasan por los **validadores reales** del producto
 *      (`isValidRoomImageName`), no por una copia del patrón.
 *   3. Las ilustraciones de manual declaran el prefijo `doc-`, que las separa de lo subible.
 *   4. **Toda referencia** de los manuales apunta a un fichero que existe (un enlace roto en la ayuda
 *      es una imagen que no se ve).
 */

const REPO_ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const IMAGES_DIR = join(REPO_ROOT, "docs", "imagenes");

/** Manuales literales: los 3 generales + los de caso de uso + los de suites (los mismos que `/ayuda`). */
const CU_MANUALS_ROOT = join(REPO_ROOT, "docs", "Manuales", "05-casos-de-uso");
const CU_MANUALS = existsSync(CU_MANUALS_ROOT)
  ? readdirSync(CU_MANUALS_ROOT, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) =>
        readdirSync(join(CU_MANUALS_ROOT, entry.name))
          .filter((name) => /^CU-.+\.md$/.test(name))
          .map((name) => join("docs", "Manuales", "05-casos-de-uso", entry.name, name)),
      )
      .sort()
  : [];
const SUITE_MANUALS_ROOT = join(REPO_ROOT, "docs", "Manuales", "07-suites-vnext");
const SUITE_MANUALS = existsSync(SUITE_MANUALS_ROOT)
  ? readdirSync(SUITE_MANUALS_ROOT)
      .filter((name) => /^\d{2}-.+\.md$/.test(name))
      .sort()
      .map((name) => join("docs", "Manuales", "07-suites-vnext", name))
  : [];
const MANUALS = [
  "docs/manual-cliente.md",
  "docs/manual-comprador.md",
  "docs/manual-recepcion.md",
  ...CU_MANUALS,
  ...SUITE_MANUALS,
];

const CONTENT_IMAGE = /^hotel-(hero|services|experience|activities|contact|other)-\d{4}-\d{2}-\d{2}-\d{1,2}\.jpg$/;
const DOC_ASSET = /^doc-[a-z0-9]+(-[a-z0-9]+)*\.(svg|png)$/;
/**
 * **Ilustraciones de los manuales de la wallet** (`docs/Manuales/08-wallet/`): familia quinta.
 *
 * Sus marcadores `<!-- GENERAR_IMAGEN: … -->` fijan nombres sin el prefijo `doc-`
 * (`01-faucet.svg`, `02-alta-rol.svg`, `02-respaldo.svg`, `03-direcciones.svg`,
 * `01-conexion-flujo.svg`, `08-wallet-mapa.svg`): el número va delante porque la
 * numeración remite al manual dentro de la carpeta 08-wallet. Solo SVG, nunca JPG
 * subible, así que no se confunden con lo que sube el back-office.
 */
const WALLET_ASSET = /^\d{2}-[a-z0-9]+(-[a-z0-9]+)*\.svg$/;
/**
 * **Avatares de marca** del asistente (incremento v4): `avatar_hotel_<ancho>x<alto>.webp`.
 *
 * Son una **cuarta familia**: no los sube el negocio (no son JPG de habitación ni de contenido) y no
 * son ilustraciones de manual. El tamaño va en el nombre a propósito, porque el asistente elige el
 * fichero según dónde se pinte: 40×40 en la cabecera móvil y el encabezado del panel, 80×80 en el
 * lanzador flotante de escritorio.
 */
const AVATAR = /^avatar_hotel_\d{2,3}x\d{2,3}\.webp$/;
/** Validador REAL del producto para las fotos de habitación (una sola fuente de verdad). */
async function isValidRoomImageName(name: string): Promise<boolean> {
  const roomImages = await import("./room-images");
  return roomImages.isValidRoomImageName(name);
}

/* Solo se comprueban los ficheros: `capturas/` es un subdirectorio (pantallazos de la app), no una
   imagen de la carpeta, y no entra en ninguna familia de nombres de fichero. */
const files = readdirSync(IMAGES_DIR)
  .filter((file) => statSync(join(IMAGES_DIR, file)).isFile())
  .sort();

/**
 * Portadas **históricas** que `@planta` reutiliza como origen (una por tipo) y que conservan la
 * nomenclatura del maestro anterior. No se borran porque el script las copia; quedan excluidas de la
 * comprobación de tipo, pero no de la de formato.
 */
const LEGACY_SOURCES = new Set([
  "101-Simple-2026-09-28-1.jpg",
  "116-Doble-2026-09-28-1.jpg",
  "201-Suite-2026-09-28-1.jpg",
]);

/**
 * Portadas de la planta anterior de 40 habitaciones (2026-10-05). El maestro vigente es el de
 * 50 habitaciones; estas se conservan como material histórico y referencias de fixtures, pero su
 * tipo no se compara con el maestro actual.
 */
const LEGACY_40_ROOM_BATCH = /^\d{3}-(Simple|Doble|Suite)-2026-10-05-1\.jpg$/;

/**
 * Tipo que corresponde a un número de habitación en el **maestro vigente** de 50 habitaciones
 * (`packages/shared/src/domain/room-master.ts`): 101–115 simple, 116–130 doble, 201–220 suite.
 */
function expectedPlantType(roomNumber: number): "Simple" | "Doble" | "Suite" {
  if (roomNumber >= 101 && roomNumber <= 115) return "Simple";
  if (roomNumber >= 116 && roomNumber <= 130) return "Doble";
  if (roomNumber >= 201 && roomNumber <= 220) return "Suite";
  throw new Error(`Habitación ${roomNumber} fuera del maestro vigente`);
}

describe("Imágenes · nombres canónicos por uso y posición", () => {
  it("la carpeta tiene piezas de verdad (el guardián no pasa por vacío)", () => {
    expect(files.length).toBeGreaterThan(8);
  });

  it("cada fichero pertenece a una familia del catálogo (habitación, contenido, manual o avatar)", async () => {
    const unknown: string[] = [];
    for (const file of files) {
      if (file === "README.md") continue;
      const ok =
        CONTENT_IMAGE.test(file) ||
        DOC_ASSET.test(file) ||
        WALLET_ASSET.test(file) ||
        AVATAR.test(file) ||
        (await isValidRoomImageName(file));
      if (!ok) unknown.push(file);
    }
    expect(unknown).toEqual([]);
  });

  it("los avatares del asistente declaran su tamaño en el nombre (40 y 80 px)", () => {
    const avatars = files.filter((file) => file.endsWith(".webp"));
    expect(avatars).toEqual(["avatar_hotel_40x40.webp", "avatar_hotel_80x80.webp"]);
    for (const file of avatars) expect(file, file).toMatch(AVATAR);
  });

  it("las fotos de habitación se llaman como exige el producto, con el tipo del maestro", async () => {
    // Solo JPG: las fotos de habitación son la familia de subibles; los SVG de la wallet
    // (01-conexion-flujo.svg…) también empiezan por número, pero no son fotos.
    const roomPhotos = files.filter((file) => file.endsWith(".jpg") && /^\d+-/.test(file));
    expect(roomPhotos.length).toBeGreaterThan(0);
    for (const file of roomPhotos) {
      expect(await isValidRoomImageName(file), file).toBe(true);
      // El tipo del nombre debe coincidir con el de la planta vigente: una foto etiquetada como
      // Suite en una habitación doble sería un nombre mentiroso (y la ficha enseñaría otra cosa).
      if (LEGACY_SOURCES.has(file) || LEGACY_40_ROOM_BATCH.test(file)) continue;
      const [room, type] = file.split("-");
      const expected = expectedPlantType(Number(room));
      expect(type, `${file} debe ser ${expected} según la planta vigente`).toBe(expected);
    }
  });

  it("las ilustraciones de manual llevan el prefijo `doc-` (o el número de la wallet, que no se confunden con lo subible)", () => {
    const illustrations = files.filter((file) => /\.(svg|png)$/.test(file));
    expect(illustrations.length).toBeGreaterThanOrEqual(9);
    for (const file of illustrations) {
      expect(
        DOC_ASSET.test(file) || WALLET_ASSET.test(file),
        file,
      ).toBe(true);
    }
  });

  it("ninguna referencia de los manuales apunta a un fichero inexistente", () => {
    const present = new Set(files);
    const broken: string[] = [];
    const referenced: string[] = [];
    for (const manual of MANUALS) {
      const source = readFileSync(join(REPO_ROOT, manual), "utf8");
      for (const match of source.matchAll(/!\[[^\]]*\]\(imagenes\/([^)]+)\)/g)) {
        const name = match[1]!;
        referenced.push(name);
        if (!present.has(name)) broken.push(`${manual} → ${name}`);
      }
    }
    expect(referenced.length).toBeGreaterThan(8);
    expect(broken).toEqual([]);
  });

  it("el índice de la carpeta menciona todos los ficheros (nadie queda sin documentar)", () => {
    const readme = readFileSync(join(IMAGES_DIR, "README.md"), "utf8");
    const missing = files.filter((file) => file !== "README.md" && !readme.includes(file));
    expect(missing).toEqual([]);
  });
});
