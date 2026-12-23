import { describe, expect, it } from "vitest";
import {
  incidentSchema,
  isPublicationTimestampFresh,
  isValidRoomNumber,
  publicationSchema,
  reservationSchema,
  roomFormSchema,
  userSchema,
  validateWith,
} from "./index";

const today = new Date();
const futureDay = (offset: number): string => {
  const date = new Date(today.getTime() + offset * 86_400_000);
  return date.toISOString().slice(0, 10);
};

describe("Esquemas de validación compartidos", () => {
  it("acepta una ficha de habitación válida y rechaza números, descripción e imágenes inválidas", () => {
    const valid = {
      roomNumber: 101,
      roomType: "DOBLE",
      capacity: 2,
      beds: 2,
      sizeM2: 24,
      descriptionEs: "Doble con vistas",
      images: [{ id: "img-1" }],
    };
    expect(validateWith(roomFormSchema, valid).ok).toBe(true);
    expect(validateWith(roomFormSchema, { ...valid, roomNumber: 999 }).ok).toBe(false);
    expect(validateWith(roomFormSchema, { ...valid, descriptionEs: "  " }).ok).toBe(false);
    expect(validateWith(roomFormSchema, { ...valid, images: [] }).ok).toBe(false);
    expect(isValidRoomNumber(130)).toBe(true);
    expect(isValidRoomNumber(220)).toBe(true);
    expect(isValidRoomNumber(131)).toBe(false);
  });

  it("reserva: fechas futuras, salida posterior y precio/importe válidos", () => {
    const base = {
      roomId: "room-1",
      checkIn: futureDay(2),
      checkOut: futureDay(4),
      channel: "web",
      price: 120,
      currency: "EUR",
    };
    expect(validateWith(reservationSchema, base).ok).toBe(true);
    expect(validateWith(reservationSchema, { ...base, checkOut: base.checkIn }).ok).toBe(false);
    expect(validateWith(reservationSchema, { ...base, checkIn: futureDay(-1), checkOut: futureDay(1) }).ok).toBe(false);
    expect(validateWith(reservationSchema, { ...base, price: -1 }).ok).toBe(false);
  });

  it("incidencia: catálogo de tipo/prioridad y descripción obligatoria", () => {
    const base = { roomId: "room-1", kind: "FONTANERIA", priority: "MEDIUM", description: "Fuga" };
    expect(validateWith(incidentSchema, base).ok).toBe(true);
    expect(validateWith(incidentSchema, { ...base, priority: "URGENT" }).ok).toBe(false);
    expect(validateWith(incidentSchema, { ...base, description: "" }).ok).toBe(false);
  });

  it("usuario: contraseña ≥ 12, email válido y rol del catálogo", () => {
    const base = {
      username: "admin@hotel.es",
      password: "una-contrasena-larga",
      role: "DEFAULT_ADMIN_ROLE",
      email: "admin@hotel.es",
    };
    expect(validateWith(userSchema, base).ok).toBe(true);
    expect(validateWith(userSchema, { ...base, password: "corta" }).ok).toBe(false);
    expect(validateWith(userSchema, { ...base, email: "no-es-email" }).ok).toBe(false);
    expect(validateWith(userSchema, { ...base, role: "SUPER_ROLE" }).ok).toBe(false);
  });

  it("publicación: hash, firma y sello de tiempo dentro de ±5 min", () => {
    const now = Date.now();
    const base = {
      roomId: "room-1",
      contentHash: `0x${"a".repeat(64)}`,
      signature: `0x${"b".repeat(130)}`,
      issuedAt: new Date(now).toISOString(),
    };
    expect(validateWith(publicationSchema, base).ok).toBe(true);
    expect(validateWith(publicationSchema, { ...base, contentHash: "0x123" }).ok).toBe(false);
    expect(validateWith(publicationSchema, { ...base, signature: "0x123" }).ok).toBe(false);
    expect(validateWith(publicationSchema, { ...base, issuedAt: new Date(now - 10 * 60_000).toISOString() }).ok).toBe(false);
    expect(isPublicationTimestampFresh(now, now)).toBe(true);
    expect(isPublicationTimestampFresh("no-es-fecha", now)).toBe(false);
  });
});
