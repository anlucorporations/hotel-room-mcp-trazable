import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as NodemailerModule from "nodemailer";
import { NodemailerMailer, createSmtpTransporter } from "./mailer";
import type { SaleNotification } from "./types";

const h = vi.hoisted(() => {
  const sendMail = vi.fn(async (_options: unknown): Promise<{ messageId: string }> => ({
    messageId: "stub",
  }));
  const createTransport = vi.fn((_options: unknown) => ({ sendMail }));
  return { sendMail, createTransport };
});

vi.mock("nodemailer", async (importOriginal) => {
  const actual = await importOriginal<typeof NodemailerModule>();
  return { ...actual, createTransport: h.createTransport };
});

const BASE = {
  host: "smtp.example.test",
  port: 587,
  user: "worker@example.test",
  pass: "worker-pass",
  from: "avisos@example.test",
  to: "admin@example.test",
};

const NOTIFICATION: SaleNotification = {
  tokenId: 116_20261110n,
  room: 116,
  dateYYYYMMDD: 20261110,
  roomType: "Doble",
  priceWei: 100_000_000_000_000_000n,
  saleType: "PRIMARY",
  buyer: "0x0000000000000000000000000000000000000001",
  txHash: "0x0000000000000000000000000000000000000000000000000000000000000002",
};

beforeEach(() => {
  vi.clearAllMocks();
  h.sendMail.mockResolvedValue({ messageId: "stub" });
});

describe("mailer del worker", () => {
  it("construye el transporte con host, puerto y credenciales", () => {
    new NodemailerMailer(BASE);

    expect(h.createTransport).toHaveBeenCalledWith({
      host: "smtp.example.test",
      port: 587,
      secure: false,
      auth: { user: "worker@example.test", pass: "worker-pass" },
    });
  });

  it("activa TLS implícito solo en el puerto 465", () => {
    createSmtpTransporter({ ...BASE, port: 465 });
    expect(h.createTransport).toHaveBeenCalledWith(expect.objectContaining({ port: 465, secure: true }));
  });

  it("omite AUTH cuando no hay contraseña", () => {
    createSmtpTransporter({ ...BASE, pass: "" });
    expect(h.createTransport).toHaveBeenCalledWith(expect.objectContaining({ auth: undefined }));
  });

  it("envía el aviso de venta con el remitente y destinatario configurados", async () => {
    const mailer = new NodemailerMailer(BASE);

    await mailer.sendSaleEmail(NOTIFICATION);

    expect(h.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "avisos@example.test",
        to: "admin@example.test",
        subject: "Venta primaria: habitación 116 · 2026-11-10",
      }),
    );
  });
});
