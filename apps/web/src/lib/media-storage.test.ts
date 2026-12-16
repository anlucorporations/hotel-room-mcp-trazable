import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { fileMock, bucketMock, storageConstructor } = vi.hoisted(() => {
  const fileMock = {
    save: vi.fn().mockResolvedValue(undefined),
    download: vi.fn(),
    delete: vi.fn().mockResolvedValue(undefined),
  };
  const bucketMock = { file: vi.fn(() => fileMock) };
  const storageConstructor = vi.fn(function StorageMock() {
    return { bucket: vi.fn(() => bucketMock) };
  });
  return { fileMock, bucketMock, storageConstructor };
});

vi.mock("@google-cloud/storage", () => ({ Storage: storageConstructor }));

import { deleteMedia, readMedia, saveMedia } from "./media-storage";

const ROOM_FILE = "101-Doble-2026-09-26-1.jpg";
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("ROOM_IMAGES_DIR", "/no/existe/media-test");
  vi.stubEnv("HOTEL_MEDIA_BUCKET", "hotel-media-test");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("media-storage", () => {
  it("guarda en GCS con el prefijo images/ y metadatos de caché", async () => {
    await saveMedia(ROOM_FILE, JPEG);

    expect(bucketMock.file).toHaveBeenCalledWith(`images/${ROOM_FILE}`);
    expect(fileMock.save).toHaveBeenCalledWith(
      Buffer.from(JPEG),
      expect.objectContaining({
        resumable: false,
        contentType: "image/jpeg",
        metadata: expect.objectContaining({ cacheControl: expect.stringContaining("immutable") }),
      }),
    );
  });

  it("lee desde GCS cuando no existe el fichero local", async () => {
    fileMock.download.mockResolvedValueOnce([Buffer.from(JPEG)]);

    const bytes = await readMedia(ROOM_FILE);

    expect(bytes).not.toBeNull();
    expect(new Uint8Array(bytes as ArrayBuffer)).toEqual(JPEG);
    expect(bucketMock.file).toHaveBeenCalledWith(`images/${ROOM_FILE}`);
  });

  it("devuelve null si no está ni en local ni en GCS", async () => {
    fileMock.download.mockRejectedValueOnce(new Error("not found"));
    await expect(readMedia(ROOM_FILE)).resolves.toBeNull();
  });

  it("borra en GCS ignorando la ausencia del objeto", async () => {
    await deleteMedia(ROOM_FILE);
    expect(fileMock.delete).toHaveBeenCalledWith({ ignoreNotFound: true });
  });

  it("sin bucket usa disco local (solo desarrollo)", async () => {
    const dir = await mkdtemp(join(tmpdir(), "hotel-media-"));
    try {
      vi.stubEnv("HOTEL_MEDIA_BUCKET", "");
      vi.stubEnv("ROOM_IMAGES_DIR", dir);

      await saveMedia(ROOM_FILE, JPEG);
      const saved = await readFile(join(dir, ROOM_FILE));
      expect(new Uint8Array(saved)).toEqual(JPEG);
      await expect(readMedia(ROOM_FILE)).resolves.not.toBeNull();

      await deleteMedia(ROOM_FILE);
      await expect(readFile(join(dir, ROOM_FILE))).rejects.toThrow();
      expect(bucketMock.file).not.toHaveBeenCalled();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
