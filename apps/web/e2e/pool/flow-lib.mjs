import { installNavegadorWallet } from "./navegador-wallet.mjs";
import { ACCOUNTS } from "./pool-spec.mjs";
export { ACCOUNTS };
import { createPublicClient, createWalletClient, defineChain, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const WEB_URL = process.env.WEB_URL ?? "https://hotel-mcp-web-szrmcf2hja-ew.a.run.app";
export const RPC_URL = process.env.RPC_URL ?? "https://hotel-anvil-proxy-173076294289.europe-west1.run.app";
export const HOTEL_ADDRESS = "0xC28A41F67436047D26bEa3C167eEd56A9cA80866";
export const AUCTION_ADDRESS = "0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e";
export const CURRENCY = "ETH";

export const chain = defineChain({
  id: 31337,
  name: "Anvil Hotel Marina del Sol",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
});
export const pub = createPublicClient({ chain, transport: http(RPC_URL) });

export const hotelAbi = parseAbi([
  "function ownerOf(uint256 tokenId) view returns (address)",
  "function priceOf(uint256 tokenId) view returns (uint256)",
  "function listingOf(uint256 tokenId) view returns (uint256 price, bool active)",
  "function isCheckedIn(uint256 tokenId) view returns (bool)",
  "function soldOnce(uint256 tokenId) view returns (bool)",
]);
export const auctionAbi = parseAbi([
  "function auctionOf(uint256 tokenId) view returns (uint256 tokenId, address seller, uint256 reservePrice, uint64 startTime, uint64 endTime, address highestBidder, uint256 highestBid, bool settled, bool cancelled)",
  "function stateOf(uint256 tokenId) view returns (uint8)",
  "function nextMinBid(uint256 tokenId) view returns (uint256)",
  "function settle(uint256 tokenId)",
  "function bid(uint256 tokenId) payable",
]);

export const tokenIdFor = (room, isoDate) => BigInt(`${room}${isoDate.replaceAll("-", "")}`);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function accountByIndex(index) {
  const account = ACCOUNTS.find((a) => a.index === index);
  if (!account) throw new Error(`cuenta ${index} no está en el pool`);
  return account;
}

/**
 * Claves del pool: NO van en el repo (regla vigente desde la migración a 31337). Se cargan del
 * fichero de cuentas del operador (600, fuera del repo; ruta sobre-escribible con
 * `ANVIL_ACCOUNTS_FILE`), formato `etiqueta direccion privateKey` por línea (`acctN` → index N).
 * Rellena `privateKey` en el mismo objeto `ACCOUNTS` reexportado y verifica que la dirección
 * derivada coincide; si no hay fichero, avisa y las cuentas quedan sin clave (los scripts que
 * firman fallarán con un mensaje claro en vez de usar claves de otra red).
 */
export function loadAccountKeys() {
  const file = process.env.ANVIL_ACCOUNTS_FILE ?? path.join(os.homedir(), ".config/hotel-mcp/anvil-accounts.txt");
  let raw;
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch {
    console.warn(`[pool] no se pudo leer ${file}: las cuentas quedan sin privateKey`);
    return ACCOUNTS;
  }
  const byIndex = new Map();
  for (const line of raw.split("\n")) {
    const m = line.trim().match(/^(acct(\d+))\s+(0x[0-9a-fA-F]{40})\s+(0x[0-9a-fA-F]{64})$/);
    if (m) byIndex.set(Number(m[2]), { address: m[3], key: m[4] });
  }
  for (const account of ACCOUNTS) {
    const entry = byIndex.get(account.index);
    if (!entry) {
      console.warn(`[pool] acct${account.index} no está en ${file}`);
      continue;
    }
    const derived = privateKeyToAccount(entry.key).address;
    if (derived.toLowerCase() !== account.address.toLowerCase()) {
      throw new Error(
        `acct${account.index}: la clave del fichero deriva ${derived} pero pool-spec declara ${account.address} ` +
        "(actualiza pool-spec.mjs con las direcciones de la cadena 31337 vigente)",
      );
    }
    account.privateKey = entry.key;
  }
  return ACCOUNTS;
}

loadAccountKeys();

export function walletFor(account) {
  return createWalletClient({
    account: privateKeyToAccount(account.privateKey),
    chain,
    transport: http(RPC_URL),
  });
}

export async function ownerOf(tokenId) {
  try {
    return await pub.readContract({ address: HOTEL_ADDRESS, abi: hotelAbi, functionName: "ownerOf", args: [tokenId] });
  } catch {
    return null;
  }
}

export async function waitOwner(tokenId, address, timeoutMs = 180_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const owner = await ownerOf(tokenId);
    if (owner && owner.toLowerCase() === address.toLowerCase()) return true;
    await sleep(3000);
  }
  return false;
}

export async function auctionState(tokenId) {
  return pub.readContract({ address: AUCTION_ADDRESS, abi: auctionAbi, functionName: "auctionOf", args: [tokenId] });
}

/** Abre un contexto de navegador con la cartera de la cuenta conectada. */
export async function openAccountBrowser(browser, account) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, locale: "es-ES", timezoneId: "Europe/Madrid" });
  await installNavegadorWallet(context, { privateKey: account.privateKey });
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);
  return { context, page };
}

export async function walletConnected(page) {
  const menu = page.getByTestId("wallet-menu-button");
  if ((await menu.count()) === 0) return false;
  const text = (await menu.textContent().catch(() => "")) ?? "";
  return /0x[0-9a-fA-F]{4}/.test(text);
}

export async function gotoAndConnect(page, path = "/") {
  await page.goto(WEB_URL + path, { waitUntil: "domcontentloaded", timeout: 90_000 });
  for (let i = 0; i < 15; i++) {
    if (await walletConnected(page)) return true;
    await page.waitForTimeout(1000);
  }
  return false;
}

/** Espera a que un modal de transacción termine (recibo confirmado) o a que cambie el estado. */
export async function screenshot(page, outDir, name, fullPage = false) {
  const fs = await import("node:fs");
  const path = await import("node:path");
  fs.mkdirSync(path.dirname(path.join(outDir, name)), { recursive: true });
  await page.screenshot({ path: path.join(outDir, name), fullPage });
  return name;
}
