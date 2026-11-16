import { readFileSync } from "node:fs";
import { createPublicClient, http, defineChain } from "viem";
import { RPC_URL, CHAIN_ID } from "./secrets.mjs";

/**
 * Dirección de los contratos del entorno: se lee del registro de despliegue para NO tener una
 * segunda copia que pueda quedarse caduca (el 2026-11-15 el Anvil se reinició y se redesplegó).
 *   · HotelNights  → packages/contracts/deployments/31337.json
 *   · NightAuction → packages/contracts/deployments/31337-auction.json
 */
const REG = new URL("../../../../packages/contracts/deployments/31337.json", import.meta.url);
const REG_AUCTION = new URL("../../../../packages/contracts/deployments/31337-auction.json", import.meta.url);
export const HOTEL_NIGHTS = JSON.parse(readFileSync(REG, "utf8")).address;
export const AUCTION = JSON.parse(readFileSync(REG_AUCTION, "utf8")).address;

export const chain = defineChain({
  id: CHAIN_ID,
  name: "Anvil vm-blockchain (pool E2E)",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
});
export const client = createPublicClient({ chain, transport: http(RPC_URL) });

export const hotelAbi = [
  { type: "function", name: "ownerOf", stateMutability: "view", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ type: "address" }] },
  { type: "function", name: "priceOf", stateMutability: "view", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "roomTypeOf", stateMutability: "view", inputs: [{ name: "room", type: "uint256" }], outputs: [{ type: "string" }] },
  { type: "function", name: "isCheckedIn", stateMutability: "view", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "soldOnce", stateMutability: "view", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "listingOf", stateMutability: "view", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ name: "price", type: "uint256" }, { name: "active", type: "bool" }] },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "owner", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "tokenOfOwnerByIndex", stateMutability: "view", inputs: [{ name: "owner", type: "address" }, { name: "index", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { type: "event", name: "Mint", inputs: [
    { name: "tokenId", type: "uint256", indexed: true },
    { name: "room", type: "uint256", indexed: true },
    { name: "dateYYYYMMDD", type: "uint256", indexed: false },
    { name: "roomType", type: "string", indexed: false },
    { name: "price", type: "uint256", indexed: false },
  ] },
];

export function tokenIdFor(roomNumber, isoDate) {
  return BigInt(`${roomNumber}${isoDate.replaceAll("-", "")}`);
}

export async function tokenExists(tokenId) {
  try {
    await client.readContract({ address: HOTEL_NIGHTS, abi: hotelAbi, functionName: "ownerOf", args: [tokenId] });
    return true;
  } catch {
    return false;
  }
}

export async function chainBalance(address) {
  return client.getBalance({ address });
}
