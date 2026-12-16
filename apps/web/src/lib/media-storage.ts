import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { Storage } from "@google-cloud/storage";
import { resolveRoomImagePath } from "./room-images";
import { resolveContentImagePath } from "./hotel-images";

/**
 * Almacén de imágenes subidas por el back-office.
 *
 * En la plataforma Anlu ES los objetos viven en Cloud Storage (`HOTEL_MEDIA_BUCKET`), con el
 * prefijo `images/`; el servicio se autentica con la service account de runtime (ADC). Sin la
 * variable configurada se mantiene el comportamiento local de desarrollo (`docs/imagenes`).
 *
 * Las imágenes de semilla incluidas en la imagen del contenedor siguen sirviéndose desde disco:
 * `readMedia` intenta primero el fichero local y, si no existe, cae a GCS.
 */

const GCS_PREFIX = "images/";

let storageClient: Storage | null = null;

function bucketName(): string | null {
  const value = process.env.HOTEL_MEDIA_BUCKET?.trim();
  return value && value.length > 0 ? value : null;
}

function bucket() {
  storageClient ??= new Storage();
  return storageClient.bucket(bucketName() as string);
}

/** Ruta local solo para nombres válidos de imagen de habitación o de contenido. */
function localPath(fileName: string): string | null {
  return resolveRoomImagePath(fileName) ?? resolveContentImagePath(fileName);
}

/** Guarda una imagen. En producción escribe en GCS; en desarrollo local, en `docs/imagenes`. */
export async function saveMedia(fileName: string, bytes: Uint8Array): Promise<void> {
  if (bucketName()) {
    await bucket()
      .file(`${GCS_PREFIX}${fileName}`)
      .save(Buffer.from(bytes), {
        resumable: false,
        contentType: "image/jpeg",
        metadata: { cacheControl: "public, max-age=31536000, immutable" },
      });
    return;
  }

  const path = localPath(fileName);
  if (!path) throw new Error(`Nombre de imagen no válido: ${fileName}`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
}

/** Lee una imagen: primero el fichero local (semilla/desarrollo) y después GCS. */
export async function readMedia(fileName: string): Promise<ArrayBuffer | null> {
  const path = localPath(fileName);
  if (path) {
    try {
      const bytes = await readFile(path);
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    } catch {
      // No está local; si hay bucket se intenta en GCS.
    }
  }

  if (!bucketName()) return null;
  try {
    const [download] = await bucket().file(`${GCS_PREFIX}${fileName}`).download();
    return download.buffer.slice(
      download.byteOffset,
      download.byteOffset + download.byteLength,
    ) as ArrayBuffer;
  } catch {
    return null;
  }
}

/** Borra una imagen de los dos almacenes; la ausencia de uno no es un error. */
export async function deleteMedia(fileName: string): Promise<void> {
  const path = localPath(fileName);
  if (path) await unlink(path).catch(() => undefined);

  if (bucketName()) {
    await bucket()
      .file(`${GCS_PREFIX}${fileName}`)
      .delete({ ignoreNotFound: true })
      .catch(() => undefined);
  }
}
