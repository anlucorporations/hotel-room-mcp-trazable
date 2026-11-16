/**
 * Verificación on-chain: SOLO el hotel puede abrir subastas de noches.
 *
 * El contrato lo impone por dos vías:
 *   1. `NightAuction.createAuction` exige `AUCTION_ADMIN_ROLE` (solo la wallet del hotel lo tiene).
 *   2. Aunque firme el hotel, la noche debe seguir siendo inventario de la tesorería: la noche de un
 *      huésped (ya vendida) revierte `NightNotHotelInventory`.
 *
 * Usa `simulateContract` (no se envía ninguna transacción) y `cast call` para decodificar el revert.
 * Dirección del contrato desde el registro (`31337-auction.json`), chainId 31337, claves del fichero
 * de cuentas de la VM (vm-dsh-dev). Falla rápido si faltan; nunca inventa claves.
 *
 * Uso: node verify-hotel-only-auctions.mjs [tokenId] [out.json]
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createPublicClient, createWalletClient, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { AUCTION_ADDRESS, pub, chain, auctionAbi, adminWallet } from "./lib/auction.mjs";
import { RPC_URL } from "./lib/secrets.mjs";
import { ADMIN_ACCOUNT, TEST_ACCOUNTS, requireAccounts } from "./accounts.mjs";

const GUEST_TOKEN = BigInt(process.argv[2] ?? process.env.GUEST_TOKEN ?? "");
const OUT = process.argv[3] ?? "RepoTecnico/evidencias/e2e-pool-asistente/flujos/verificacion-solo-hotel-subasta.json";

if (!GUEST_TOKEN) throw new Error("verify-hotel-only-auctions.mjs: se requiere un tokenId de un huésped (ya vendido).");

const abi = parseAbi([
  "function createAuction(uint256 tokenId, uint256 reservePrice, uint64 startTime, uint64 endTime)",
  "function AUCTION_ADMIN_ROLE() view returns (bytes32)",
  "function hasRole(bytes32 role, address account) view returns (bool)",
]);

requireAccounts("verify-hotel-only-auctions.mjs");
if (!ADMIN_ACCOUNT) throw new Error("ADMIN_ACCOUNT no disponible");
const guest = TEST_ACCOUNTS[0]; // cuenta 5 del pool
if (!guest) throw new Error("TEST_ACCOUNTS[0] no disponible");

const guestWallet = createWalletClient({ account: privateKeyToAccount(guest.privateKey), chain, transport: http(RPC_URL) });
const hotelWallet = adminWallet(); // usa acct1 con AUCTION_ADMIN_ROLE

const guestAddress = guestWallet.account.address;
const hotelAddress = hotelWallet.account.address;

const block = await pub.getBlock({ blockTag: "latest" });
const start = block.timestamp + 60n;
const end = start + 3600n;

const role = await pub.readContract({ address: AUCTION_ADDRESS, abi, functionName: "AUCTION_ADMIN_ROLE" });
const guestHasRole = await pub.readContract({ address: AUCTION_ADDRESS, abi, functionName: "hasRole", args: [role, guestAddress] });
const hotelHasRole = await pub.readContract({ address: AUCTION_ADDRESS, abi, functionName: "hasRole", args: [role, hotelAddress] });

/** Motivo decodificado con `cast call` (el RPC devuelve el error custom en texto legible). */
function decodedRevertReason(from, tokenId) {
  try {
    return execFileSync(
      "cast",
      ["call", AUCTION_ADDRESS, "createAuction(uint256,uint256,uint64,uint64)", tokenId.toString(), "250000000000000000", start.toString(), end.toString(), "--from", from, "--rpc-url", RPC_URL],
      { encoding: "utf8", env: { ...process.env, PATH: `${process.env.HOME}/.foundry/bin:${process.env.PATH}` } },
    );
  } catch (error) {
    const text = `${error.stdout ?? ""}${error.stderr ?? ""}`;
    const match = text.match(/execution reverted: ([^\n]+)/i);
    return match ? match[1].trim() : text.split("\n")[0].trim();
  }
}

async function tryCreate(client, tokenId, label) {
  try {
    await pub.simulateContract({ address: AUCTION_ADDRESS, abi, functionName: "createAuction", args: [tokenId, 250000000000000000n, start, end], account: client.account });
    return { label, from: client.account.address, allowed: true, decodedRevertReason: null };
  } catch {
    return { label, from: client.account.address, allowed: false, decodedRevertReason: decodedRevertReason(client.account.address, tokenId) };
  }
}

const result = {
  capturedAt: new Date().toISOString(),
  chainId: 31337,
  auctionContract: AUCTION_ADDRESS,
  roles: { guestAddress, hotelAddress, AUCTION_ADMIN_ROLE: role, guestHasRole, hotelHasRole },
  attempts: [
    await tryCreate(guestWallet, GUEST_TOKEN, "huésped intenta abrir subasta de su propia noche"),
    await tryCreate(hotelWallet, GUEST_TOKEN, "hotel intenta subastar una noche que ya es de un huésped"),
  ],
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));