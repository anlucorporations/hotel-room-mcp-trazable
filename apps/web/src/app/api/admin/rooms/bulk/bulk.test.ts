import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { privateKeyToAccount } from "viem/accounts";
import { guardMock, resetGuardState, setGuardState } from "../../../../../../test/guard-mock";
import type * as Shared from "@hotel/shared";

vi.mock("@/lib/guard", () => guardMock);

/** Noche objetivo de los lotes: siempre futura, para que el test no caduque con el calendario. */
const TARGET_DATE = isoDate(5);

const { mockRooms, mockAuth, mockReservations, mockMintJobs } = vi.hoisted(() => ({
  mockRooms: {
    findById: vi.fn(),
    listImages: vi.fn(),
    recordPublication: vi.fn(),
    setPublicationStatus: vi.fn(),
    listReleaseableReservationIds: vi.fn(),
    listPublications: vi.fn(),
  },
  mockAuth: {
    findUser: vi.fn(),
    verifyUserTotp: vi.fn(),
  },
  mockReservations: {
    cancelReservation: vi.fn(),
  },
  mockMintJobs: {
    enqueue: vi.fn(),
  },
}));

vi.mock("@hotel/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof Shared>();
  return {
    ...actual,
    RoomsRepository: vi.fn(() => mockRooms),
    AuthService: vi.fn(() => mockAuth),
    ReservationsRepository: vi.fn(() => mockReservations),
    RoomMintJobsRepository: vi.fn(() => mockMintJobs),
  };
});

import { isoDate } from "@/lib/booking";
import { roomContentHash } from "@/lib/rooms";
import { roomPublicationMessage } from "@hotel/shared/domain";
import { POST as bulkPublishPOST } from "./publish/route";
import { POST as bulkReleasePOST } from "./release/route";
import { POST as bulkTogglePOST } from "./toggle/route";

const room = {
  id: "room-1",
  roomNumber: 101,
  roomType: "DOBLE",
  capacity: 2,
  beds: 2,
  sizeM2: null,
  descriptionEs: "Doble con vistas",
  descriptionEn: null,
  descriptionRu: null,
  baseRateWei: null,
  viewKind: null,
  hasBalcony: false,
  isAccessible: false,
  decorStyle: null,
  decorPalette: null,
  decorMaterials: null,
  decorNotesEs: null,
  decorNotesEn: null,
  decorNotesRu: null,
  publicationStatus: "DRAFT",
  operationalStatus: "CLEAN",
  archivedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const image = {
  id: "img-1",
  roomId: "room-1",
  fileName: "101-Doble.jpg",
  storagePath: "/docs/imagenes/101-Doble.jpg",
  position: 1,
  isCover: true,
  altTextEs: null,
  altTextEn: null,
  altTextRu: null,
  mimeType: "image/jpeg",
  byteSize: 1000,
  uploadedBy: "admin@hotel.es",
  uploadedAt: new Date(),
};

const publication = {
  id: "pub-1",
  roomId: "room-1",
  contentHash: "0xhash",
  txHash: null,
  onChainAnchored: false,
  signature: null,
  signerAddress: null,
  publishedBy: "admin@hotel.es",
  publishedAt: new Date(),
  unpublishedAt: null,
};

const host = "localhost:3000";

const request = (url: string, body: unknown): NextRequest =>
  new NextRequest(url, { method: "POST", body: JSON.stringify(body) });

const BASE = "http://localhost:3000/api/admin/rooms";

const account = privateKeyToAccount(`0x${"11".repeat(32)}`);

/** Firma la publicación de una habitación y devuelve los campos de firma. */
async function signRoomPublication(roomEntry: typeof room, issuedAt: number) {
  const contentHash = roomContentHash({
    roomNumber: roomEntry.roomNumber,
    roomType: roomEntry.roomType,
    capacity: roomEntry.capacity,
    beds: roomEntry.beds,
    sizeM2: roomEntry.sizeM2,
    descriptionEs: roomEntry.descriptionEs,
    descriptionEn: roomEntry.descriptionEn,
    descriptionRu: roomEntry.descriptionRu,
    baseRateWei: roomEntry.baseRateWei,
    imageFileNames: [image.fileName],
  });
  const message = roomPublicationMessage({
    roomNumber: roomEntry.roomNumber,
    roomType: roomEntry.roomType,
    contentHash,
    issuedAtSeconds: issuedAt,
    domain: host,
  });
  const signature = await account.signMessage({ message });
  return { signature, signerAddress: account.address, issuedAt };
}

beforeEach(() => {
  vi.clearAllMocks();
  resetGuardState();
  mockAuth.findUser.mockResolvedValue({ active: true, username: "admin@hotel.es" });
  mockAuth.verifyUserTotp.mockReturnValue(true);
  mockRooms.listImages.mockResolvedValue([image]);
  mockRooms.recordPublication.mockResolvedValue(publication);
  mockRooms.setPublicationStatus.mockImplementation(async (_id, status) => ({ ...room, publicationStatus: status }));
  mockRooms.listPublications.mockResolvedValue([]);
  mockReservations.cancelReservation.mockResolvedValue({ id: "res-1", status: "CANCELLED" });
  mockMintJobs.enqueue.mockResolvedValue({ id: "job-1", status: "PENDING" });
});

describe("POST /api/admin/rooms/bulk/publish (2026-10-04, tablero Admin)", () => {
  it("rechaza un lote vacío (400)", async () => {
    const issuedAt = Math.floor(Date.now() / 1000);
    const { signature, signerAddress } = await signRoomPublication(room, issuedAt);
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, { roomIds: [], signature, signerAddress, issuedAt }),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("INVALID_BODY");
  });

  it("exige firma de wallet (400 sin firma)", async () => {
    const res = await bulkPublishPOST(request(`${BASE}/bulk/publish`, { roomIds: ["room-1"] }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("WALLET_SIGNATURE_REQUIRED");
  });

  it("rechaza una firma inválida por habitación (400)", async () => {
    const issuedAt = Math.floor(Date.now() / 1000);
    const badSig = await account.signMessage({ message: "0xotrahuella" });
    mockRooms.findById.mockResolvedValue(room);
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, {
        roomIds: ["room-1"],
        signature: badSig,
        signerAddress: account.address,
        issuedAt,
      }),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).results[0].error).toBe("INVALID_SIGNATURE");
  });

  it("devuelve 401 sin sesión", async () => {
    const issuedAt = Math.floor(Date.now() / 1000);
    const { signature, signerAddress } = await signRoomPublication(room, issuedAt);
    setGuardState("unauthorized");
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, { roomIds: ["room-1"], signature, signerAddress, issuedAt }),
    );
    expect(res.status).toBe(401);
  });

  it("publica el lote con una firma de wallet y detalla los fallos por habitación", async () => {
    const issuedAt = Math.floor(Date.now() / 1000);
    const { signature, signerAddress } = await signRoomPublication(room, issuedAt);
    mockRooms.findById.mockImplementation(async (id: string) =>
      id === "room-1" ? room : { ...room, id: "room-2", roomNumber: 102, publicationStatus: "PUBLISHED" },
    );
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, { roomIds: ["room-1", "room-2"], signature, signerAddress, issuedAt }),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.published).toBe(1);
    expect(data.results).toHaveLength(2);
    expect(data.results[0]).toMatchObject({ roomId: "room-1", ok: true, onChainAnchored: false });
    expect(data.results[1]).toMatchObject({ roomId: "room-2", ok: false, error: "ALREADY_PUBLISHED" });
    expect(mockRooms.setPublicationStatus).toHaveBeenCalledTimes(1);
  });

  it("admite txHashes por habitación (anclaje best-effort, D-18)", async () => {
    const issuedAt = Math.floor(Date.now() / 1000);
    const { signature, signerAddress } = await signRoomPublication(room, issuedAt);
    mockRooms.findById.mockResolvedValue(room);
    mockRooms.recordPublication.mockResolvedValue({ ...publication, txHash: "0x" + "a".repeat(64), onChainAnchored: true });
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, {
        roomIds: ["room-1"],
        signature,
        signerAddress,
        issuedAt,
        txHashes: { "room-1": "0x" + "a".repeat(64) },
      }),
    );
    expect(res.status).toBe(200);
    expect(mockRooms.recordPublication).toHaveBeenCalledWith(
      expect.objectContaining({ roomId: "room-1", txHash: "0x" + "a".repeat(64) }),
    );
    expect(((await res.json()).results[0]).onChainAnchored).toBe(true);
  });

  it("devuelve 400 si ninguna habitación se publica", async () => {
    const issuedAt = Math.floor(Date.now() / 1000);
    const { signature, signerAddress } = await signRoomPublication(room, issuedAt);
    mockRooms.findById.mockResolvedValue(null);
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, { roomIds: ["room-x"], signature, signerAddress, issuedAt }),
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.published).toBe(0);
    expect(data.results).toHaveLength(1);
    expect(data.results[0]).toMatchObject({ roomId: "room-x", ok: false, error: "ROOM_NOT_FOUND" });
    // El 400 no es mudo: lleva el motivo agregado para que la interfaz lo muestre.
    expect(data.message).toContain("No se pudo publicar ninguna habitación");
    expect(data.message).toContain("inexistentes");
  });

  it("publica con firmas por habitación (`signatures`) sin firma global (lo que envía el panel)", async () => {
    const issuedAt = Math.floor(Date.now() / 1000);
    const signed = await signRoomPublication(room, issuedAt);
    mockRooms.findById.mockImplementation(async (id: string) =>
      id === "room-1" ? room : { ...room, id: "room-2", roomNumber: 102, publicationStatus: "PUBLISHED" },
    );
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, {
        roomIds: ["room-1", "room-2"],
        signatures: { "room-1": signed, "room-2": signed },
      }),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.published).toBe(1);
    expect(data.results[0]).toMatchObject({ roomId: "room-1", ok: true });
    expect(data.results[1]).toMatchObject({ roomId: "room-2", ok: false, error: "ALREADY_PUBLISHED" });
  });

  it("con firmas por habitación y MINT_ON_PUBLISH_ENABLED encola cada habitación", async () => {
    vi.stubEnv("MINT_ON_PUBLISH_ENABLED", "true");
    const issuedAt = Math.floor(Date.now() / 1000);
    const signed = await signRoomPublication(room, issuedAt);
    mockRooms.findById.mockResolvedValue(room);
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, {
        roomIds: ["room-1"],
        signatures: { "room-1": signed },
        date: TARGET_DATE,
      }),
    );
    expect(res.status).toBe(202);
    expect((await res.json()).queued).toBe(1);
    expect(mockMintJobs.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({ roomId: "room-1", targetDate: TARGET_DATE, signature: signed.signature }),
    );
    vi.unstubAllEnvs();
  });

  it("con MINT_ON_PUBLISH_ENABLED encola TODO el lote y no publica off-chain (D-82)", async () => {
    vi.stubEnv("MINT_ON_PUBLISH_ENABLED", "true");
    const issuedAt = Math.floor(Date.now() / 1000);
    const { signature, signerAddress } = await signRoomPublication(room, issuedAt);
    mockRooms.findById.mockResolvedValue(room);
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, { roomIds: ["room-1", "room-2"], signature, signerAddress, issuedAt }),
    );
    expect(res.status).toBe(202);
    const data = await res.json();
    expect(data).toMatchObject({ queued: 2, published: 0 });
    expect(data.results).toHaveLength(2);
    expect(data.results[0]).toMatchObject({ roomId: "room-1", ok: true, queued: true, jobId: "job-1" });
    expect(mockMintJobs.enqueue).toHaveBeenCalledTimes(2);
    // Nada se publica en la base: lo hará el worker tras el minteo de cada primera noche.
    expect(mockRooms.recordPublication).not.toHaveBeenCalled();
    expect(mockRooms.setPublicationStatus).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });

  it("con fecha seleccionada encola SOLO esa noche y admite habitaciones ya publicadas (D-86)", async () => {
    vi.stubEnv("MINT_ON_PUBLISH_ENABLED", "true");
    const issuedAt = Math.floor(Date.now() / 1000);
    const { signature, signerAddress } = await signRoomPublication(room, issuedAt);
    mockRooms.findById.mockImplementation(async (id: string) =>
      id === "room-1" ? { ...room, publicationStatus: "PUBLISHED" } : room,
    );
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, {
        roomIds: ["room-1", "room-2"],
        signature,
        signerAddress,
        issuedAt,
        date: TARGET_DATE,
      }),
    );
    expect(res.status).toBe(202);
    const data = await res.json();
    expect(data).toMatchObject({ queued: 2, published: 0, date: TARGET_DATE });
    expect(mockMintJobs.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({ roomId: "room-1", targetDate: TARGET_DATE }),
    );
    vi.unstubAllEnvs();
  });

  it("rechaza una fecha inválida o pasada (400)", async () => {
    vi.stubEnv("MINT_ON_PUBLISH_ENABLED", "true");
    const issuedAt = Math.floor(Date.now() / 1000);
    const { signature, signerAddress } = await signRoomPublication(room, issuedAt);
    const bad = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, { roomIds: ["room-1"], signature, signerAddress, issuedAt, date: "2026-13-40" }),
    );
    expect(bad.status).toBe(400);
    expect((await bad.json()).error).toBe("INVALID_DATE");
    const past = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, { roomIds: ["room-1"], signature, signerAddress, issuedAt, date: "2020-01-01" }),
    );
    expect(past.status).toBe(400);
    expect((await past.json()).error).toBe("DATE_IN_PAST");
    vi.unstubAllEnvs();
  });

  it("en modo encolado, un lote sin habitaciones válidas sigue devolviendo 400 con motivo", async () => {
    vi.stubEnv("MINT_ON_PUBLISH_ENABLED", "true");
    const issuedAt = Math.floor(Date.now() / 1000);
    const { signature, signerAddress } = await signRoomPublication(room, issuedAt);
    mockRooms.findById.mockResolvedValue({ ...room, publicationStatus: "PUBLISHED" });
    const res = await bulkPublishPOST(
      request(`${BASE}/bulk/publish`, { roomIds: ["room-1"], signature, signerAddress, issuedAt }),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).results[0].error).toBe("ALREADY_PUBLISHED");
    vi.unstubAllEnvs();
  });
});
describe("POST /api/admin/rooms/bulk/release (2026-10-04, acción «Liberar»)", () => {
  it("rechaza un lote vacío (400)", async () => {
    const res = await bulkReleasePOST(request(`${BASE}/bulk/release`, { roomIds: [] }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("INVALID_BODY");
  });

  it("devuelve 401 sin sesión", async () => {
    setGuardState("unauthorized");
    const res = await bulkReleasePOST(request(`${BASE}/bulk/release`, { roomIds: ["room-1"] }));
    expect(res.status).toBe(401);
  });

  it("cancela las reservas activas de la ventana y lo detalla por habitación", async () => {
    mockRooms.findById.mockResolvedValue(room);
    mockRooms.listReleaseableReservationIds.mockResolvedValue(["res-1", "res-2"]);
    const res = await bulkReleasePOST(request(`${BASE}/bulk/release`, { roomIds: ["room-1"] }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.released).toBe(2);
    expect(data.results[0]).toMatchObject({ roomId: "room-1", roomNumber: 101, released: 2 });
    expect(mockReservations.cancelReservation).toHaveBeenCalledTimes(2);
    expect(mockReservations.cancelReservation).toHaveBeenCalledWith(
      "res-1",
      "admin@hotel.es",
      expect.stringMatching(/Liberación masiva/),
    );
  });

  it("libera solo el día indicado cuando llega `date` (tablero de disponibilidad)", async () => {
    mockRooms.findById.mockResolvedValue(room);
    mockRooms.listReleaseableReservationIds.mockResolvedValue(["res-1"]);
    const res = await bulkReleasePOST(request(`${BASE}/bulk/release`, { roomIds: ["room-1"], date: TARGET_DATE }));
    expect(res.status).toBe(200);
    expect(mockRooms.listReleaseableReservationIds).toHaveBeenCalledWith("room-1", TARGET_DATE, TARGET_DATE);
  });

  it("devuelve released=0 si la habitación solo tiene noches vendidas (sin reservas)", async () => {
    mockRooms.findById.mockResolvedValue(room);
    mockRooms.listReleaseableReservationIds.mockResolvedValue([]);
    const res = await bulkReleasePOST(request(`${BASE}/bulk/release`, { roomIds: ["room-1"] }));
    expect(res.status).toBe(200);
    expect((await res.json()).released).toBe(0);
    expect(mockReservations.cancelReservation).not.toHaveBeenCalled();
  });
});

describe("POST /api/admin/rooms/bulk/toggle (2026-10-04, acción «Activar/Desactivar»)", () => {
  it("conmuta PUBLISHED → PAUSED (desactivar)", async () => {
    mockRooms.findById.mockResolvedValue({ ...room, publicationStatus: "PUBLISHED" });
    const res = await bulkTogglePOST(request(`${BASE}/bulk/toggle`, { roomIds: ["room-1"] }));
    expect(res.status).toBe(200);
    expect(mockRooms.setPublicationStatus).toHaveBeenCalledWith("room-1", "PAUSED", "admin@hotel.es", expect.stringMatching(/Desactivada masivamente/));
    expect(((await res.json()).results[0]).toStatus).toBe("PAUSED");
  });

  it("conmuta PAUSED → PUBLISHED (reanudar sin TOTP, 2026-10-04)", async () => {
    mockRooms.findById.mockResolvedValue({ ...room, publicationStatus: "PAUSED" });
    const res = await bulkTogglePOST(request(`${BASE}/bulk/toggle`, { roomIds: ["room-1"] }));
    expect(res.status).toBe(200);
    expect(mockRooms.setPublicationStatus).toHaveBeenCalledWith("room-1", "PUBLISHED", "admin@hotel.es", expect.stringMatching(/Reanudada masivamente/));
    expect(((await res.json()).results[0]).toStatus).toBe("PUBLISHED");
  });

  it("no conmuta desde DRAFT (NOT_TOGGLEABLE) y devuelve 400 si ninguna se conmuta", async () => {
    mockRooms.findById.mockResolvedValue({ ...room, publicationStatus: "MAINTENANCE" });
    const res = await bulkTogglePOST(request(`${BASE}/bulk/toggle`, { roomIds: ["room-1"] }));
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.toggled).toBe(0);
    expect(data.results[0]).toMatchObject({ roomId: "room-1", ok: false, error: "NOT_TOGGLEABLE" });
    expect(mockRooms.setPublicationStatus).not.toHaveBeenCalled();
  });

  it("rechaza un lote vacío (400)", async () => {
    const res = await bulkTogglePOST(request(`${BASE}/bulk/toggle`, { roomIds: [] }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("INVALID_BODY");
  });
});
