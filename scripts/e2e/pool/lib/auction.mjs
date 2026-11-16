import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, defineChain, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { HOTEL_NIGHTS } from "./chain.mjs";
import { ADMIN_ACCOUNT, requireAccounts } from "../accounts.mjs";

/**
 * Dirección de NightAuction: única fuente el registro de despliegue (31337-auction.json), no se
 * duplica en scripts.
 */
const REG_AUCTION = new URL("../../../../packages/contracts/deployments/31337-auction.json", import.meta.url);
export const AUCTION_ADDRESS = JSON.parse(readFileSync(REG_AUCTION, "utf8")).address;

export const RPC_URL = "https://hotel-anvil-proxy-173076294289.europe-west1.run.app";

export const chain = defineChain({
  id: 31337,
  name: "Anvil vm-blockchain (pool E2E)",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
});

export const pub = createPublicClient({ chain, transport: http(RPC_URL) });

export const auctionAbi = parseAbi([
  "function createAuction(uint256 tokenId, uint256 reservePrice, uint64 startTime, uint64 endTime)",
  "function cancel(uint256 tokenId)",
  "function settle(uint256 tokenId)",
  "function bid(uint256 tokenId) payable",
  "function auctionOf(uint256 tokenId) view returns (uint256 tokenId, address seller, uint256 reservePrice, uint64 startTime, uint64 endTime, address highestBidder, uint256 highestBid, bool settled, bool cancelled)",
  "function stateOf(uint256 tokenId) view returns (uint8)",
  "function nextMinBid(uint256 tokenId) view returns (uint256)",
  "function hasRole(bytes32 role, address account) view returns (bool)",
  "function AUCTION_ADMIN_ROLE() view returns (bytes32)",
  "function pendingWithdrawals(address account) view returns (uint256)",
  "function withdraw()",
]);

/**
 * Cartera del admin del hotel (cuenta 1, `AUCTION_ADMIN_ROLE` verificado on-chain).
 * Su clave vive en ~/.config/hotel-mcp/anvil-accounts.txt (vm-dsh-dev), nunca en el repo.
 */
export function adminWallet() {
  requireAccounts("adminWallet()");
  const acct = ADMIN_ACCOUNT;
  if (!acct) throw new Error("adminWallet(): ADMIN_ACCOUNT no disponible");
  return createWalletClient({ account: privateKeyToAccount(acct.privateKey), chain, transport: http(RPC_URL) });
}

/** Comprueba que el contrato existe (bytecode) antes de usarlo. */
export async function auctionExists() {
  const code = await pub.getBytecode({ address: AUCTION_ADDRESS });
  return code !== null && code.length > 2;
}
