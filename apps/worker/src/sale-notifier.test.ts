import { afterEach, describe, expect, it, vi } from "vitest";
import type { Logger } from "pino";
import { closeDbPool, type WebPushService } from "@hotel/shared";
import { SaleMailerWithPush, createPushServiceIfConfigured } from "./sale-notifier";
import type { Mailer, SaleNotification } from "./types";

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

const makeLogger = () =>
  ({ info: vi.fn(), warn: vi.fn() }) as unknown as Logger & {
    info: ReturnType<typeof vi.fn>;
    warn: ReturnType<typeof vi.fn>;
  };

const savedVapid = {
  publicKey: process.env.VAPID_PUBLIC_KEY,
  privateKey: process.env.VAPID_PRIVATE_KEY,
  subject: process.env.VAPID_SUBJECT,
  databaseUrl: process.env.DATABASE_URL,
};

afterEach(() => {
  for (const [key, value] of [
    ["VAPID_PUBLIC_KEY", savedVapid.publicKey],
    ["VAPID_PRIVATE_KEY", savedVapid.privateKey],
    ["VAPID_SUBJECT", savedVapid.subject],
    ["DATABASE_URL", savedVapid.databaseUrl],
  ] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("SaleMailerWithPush", () => {
  it("solo encola el correo cuando no hay servicio de push", async () => {
    const email: Mailer = { sendSaleEmail: vi.fn().mockResolvedValue(undefined) };
    const logger = makeLogger();

    await new SaleMailerWithPush(email, null, logger).sendSaleEmail(NOTIFICATION);

    expect(email.sendSaleEmail).toHaveBeenCalledWith(NOTIFICATION);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it("difunde el push y registra el resumen", async () => {
    const email: Mailer = { sendSaleEmail: vi.fn().mockResolvedValue(undefined) };
    const broadcastNotification = vi
      .fn()
      .mockResolvedValue({ sent: 2, failed: 0, pruned: 0, total: 2 });
    const push = { broadcastNotification } as unknown as WebPushService;
    const logger = makeLogger();

    await new SaleMailerWithPush(email, push, logger).sendSaleEmail(NOTIFICATION);

    expect(broadcastNotification).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Noche vendida", url: "/historico" }),
    );
    expect(logger.info).toHaveBeenCalledWith(
      { sent: 2, failed: 0, pruned: 0, total: 2 },
      "push de venta difundido",
    );
  });

  it("un fallo de push no tumba la venta", async () => {
    const email: Mailer = { sendSaleEmail: vi.fn().mockResolvedValue(undefined) };
    const push = {
      broadcastNotification: vi.fn().mockRejectedValue(new Error("push caído")),
    } as unknown as WebPushService;
    const logger = makeLogger();

    await expect(
      new SaleMailerWithPush(email, push, logger).sendSaleEmail(NOTIFICATION),
    ).resolves.toBeUndefined();
    expect(logger.warn).toHaveBeenCalledWith(
      { error: "push caído" },
      "el push de la venta falló (no bloquea la venta)",
    );
  });

  it("registra también un fallo de push que no es un Error", async () => {
    const email: Mailer = { sendSaleEmail: vi.fn().mockResolvedValue(undefined) };
    const push = {
      broadcastNotification: vi.fn().mockRejectedValue("fallo de texto"),
    } as unknown as WebPushService;
    const logger = makeLogger();

    await expect(
      new SaleMailerWithPush(email, push, logger).sendSaleEmail(NOTIFICATION),
    ).resolves.toBeUndefined();
    expect(logger.warn).toHaveBeenCalledWith(
      { error: "fallo de texto" },
      "el push de la venta falló (no bloquea la venta)",
    );
  });
});

describe("createPushServiceIfConfigured", () => {
  it("desactiva el push si faltan claves VAPID", () => {
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    delete process.env.VAPID_SUBJECT;
    const logger = makeLogger();

    expect(createPushServiceIfConfigured(logger)).toBeNull();
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ missing: ["VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"] }),
      expect.any(String),
    );
  });

  it("crea el servicio cuando las tres claves VAPID están presentes", async () => {
    process.env.VAPID_PUBLIC_KEY = "clave-publica-de-prueba";
    process.env.VAPID_PRIVATE_KEY = "clave-privada-de-prueba";
    process.env.VAPID_SUBJECT = "mailto:equipo@example.test";
    process.env.DATABASE_URL = "postgresql://user:pass@127.0.0.1:5432/hotel_test";

    expect(createPushServiceIfConfigured(makeLogger())).not.toBeNull();
    await closeDbPool();
  });
});
