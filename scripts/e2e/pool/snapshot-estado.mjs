import fs from "node:fs";
import path from "node:path";
import { client, hotelAbi, HOTEL_NIGHTS, chainBalance } from "./lib/chain.mjs";
import { TEST_ACCOUNTS, requireAccounts } from "./accounts.mjs";

const OUT = process.argv[2] ?? "RepoTecnico/evidencias/e2e-pool-asistente/flujos/estado-cadena.json";

/**
 * Tokens de inventario del pool (lista histórica del plan Besu, 81234). En la cadena nueva
 * (Anvil 31337, post-reinicio 2026-11-15) el inventario está vacío: cada token aparecerá como
 * `null`, documentando la divergencia índice↔cadena.
 */
const tokens = [
  "11620261110","11720261112","20120261114","20220261116","11620261124","11720261127","20120261129","20220261201",
  "11620261208","11720261210","20120261212","20220261214","11620261220","11720261222","20120261223",
  "20320261119","20420261122","20520261125","20620261130","20720261203","20820261206","20920261209","21020261211","21120261216","21220261219",
];

requireAccounts("snapshot-estado.mjs");
const accounts = TEST_ACCOUNTS; // cuentas #5-#9 de la VM, ETH real

const out = { capturedAt: new Date().toISOString(), chainId: 31337, contract: HOTEL_NIGHTS, auction: "ver 31337-auction.json", accounts: {}, tokens: {} };

for (const { label, address } of accounts) {
  const balance = await chainBalance(address);
  const owned = [];
  for (const id of tokens) {
    try {
      const owner = await client.readContract({ address: HOTEL_NIGHTS, abi: hotelAbi, functionName: "ownerOf", args: [BigInt(id)] });
      if (owner.toLowerCase() === address.toLowerCase()) owned.push(id);
    } catch { /* token inexistente */ }
  }
  out.accounts[label] = { address, balanceWei: balance.toString(), balanceETH: (Number(balance) / 1e18).toFixed(4), owned };
}

for (const id of tokens) {
  const t = BigInt(id);
  try {
    const owner = await client.readContract({ address: HOTEL_NIGHTS, abi: hotelAbi, functionName: "ownerOf", args: [t] });
    const sold = await client.readContract({ address: HOTEL_NIGHTS, abi: hotelAbi, functionName: "soldOnce", args: [t] });
    const checked = await client.readContract({ address: HOTEL_NIGHTS, abi: hotelAbi, functionName: "isCheckedIn", args: [t] });
    const listing = await client.readContract({ address: HOTEL_NIGHTS, abi: hotelAbi, functionName: "listingOf", args: [t] });
    out.tokens[id] = { owner, soldOnce: sold, checkedIn: checked, listed: listing[1], listingPriceWei: listing[0].toString() };
  } catch { out.tokens[id] = null; }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log("ESTADO", OUT);
console.log(JSON.stringify(out.accounts, null, 1));