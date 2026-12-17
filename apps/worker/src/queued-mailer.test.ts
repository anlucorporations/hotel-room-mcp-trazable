import { describe, expect, it, vi } from "vitest";
import type { Pool } from "pg";
import { QueuedMailer, SmtpEmailSender } from "./queued-mailer";
import type { SaleNotification } from "./types";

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

describe("correo de ventas encolado", () => {
  it("encola NFT_SOLD con el payload de la venta", async () => {
    const enqueueNotification = vi.fn().mockResolvedValue("notification-1");
    const mailer = new QueuedMailer("admin@example.test", {} as Pool);
    (
      mailer as unknown as {
        queue: { enqueueNotification: typeof enqueueNotification };
      }
    ).queue = { enqueueNotification };

    await mailer.sendSaleEmail(NOTIFICATION);

    expect(enqueueNotification).toHaveBeenCalledWith(
      "NFT_SOLD",
      "admin@example.test",
      expect.objectContaining({
        tokenId: "11620261110",
        room: 116,
        roomType: "Doble",
        date: "2026-11-10",
        saleType: "PRIMARY",
        priceWei: "100000000000000000",
        buyer: NOTIFICATION.buyer,
        txHash: NOTIFICATION.txHash,
      }),
    );
  });

  it("SmtpEmailSender traduce el aviso al contrato del transporte", async () => {
    const sendMail = vi.fn().mockResolvedValue({ messageId: "stub" });
    const sender = new SmtpEmailSender({ sendMail }, "avisos@example.test");

    await sender.sendEmail({ to: "admin@example.test", subject: "Asunto", text: "Cuerpo" });

    expect(sendMail).toHaveBeenCalledWith({
      from: "avisos@example.test",
      to: "admin@example.test",
      subject: "Asunto",
      text: "Cuerpo",
    });
  });
});
