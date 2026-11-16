/**
 * Compra una noche de prueba (cuenta #5 del pool) para disparar el aviso de venta del worker
 * y comprobar que el correo de venta se entrega (health.emailDegraded vuelve a false).
 *
 * Usa el contrato del registro (HotelNights del chainId 31337) y claves del fichero de cuentas
 * de la VM (vm-dsh-dev). Falla rápido sin claves; nunca inventa una.
 *
 * Uso: node test-sale-email.mjs <tokenId>
 */
import { createWalletClient, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { HOTEL_NIGHTS, hotelAbi, client as pub, chain } from "./lib/chain.mjs";
import { RPC_URL } from "./lib/secrets.mjs";
import { TEST_ACCOUNTS, requireAccounts } from "./accounts.mjs";

const TOKEN = BigInt(process.argv[2] ?? process.env.TOKEN_ID ?? "");

if (!TOKEN) throw new Error("test-sale-email.mjs: se requiere un tokenId (el pool de la cadena nueva está vacía).");

const abi = parseAbi([
  "function buy(uint256 tokenId) payable",
  "function priceOf(uint256 tokenId) view returns (uint256)",
  "function soldOnce(uint256 tokenId) view returns (bool)",
  "function ownerOf(uint256 tokenId) view returns (address)",
]);

requireAccounts("test-sale-email.mjs");
const buyer = TEST_ACCOUNTS[0]; // cuenta 5 del pool (invitado)
if (!buyer) throw new Error("test-sale-email.mjs: TEST_ACCOUNTS no disponible");

const wallet = createWalletClient({ account: privateKeyToAccount(buyer.privateKey), chain, transport: http(RPC_URL) });

async function main() {
  const sold = await pub.readContract({ address: HOTEL_NIGHTS, abi, functionName: "soldOnce", args: [TOKEN] });
  if (sold) { console.log("La noche ya está vendida, no se dispara venta."); process.exit(0); }
  const price = await pub.readContract({ address: HOTEL_NIGHTS, abi, functionName: "priceOf", args: [TOKEN] });
  console.log("compra", TOKEN.toString(), "precio", price.toString());
  const hash = await wallet.writeContract({ address: HOTEL_NIGHTS, abi, functionName: "buy", args: [TOKEN], value: price });
  const receipt = await pub.waitForTransactionReceipt({ hash });
  const owner = await pub.readContract({ address: HOTEL_NIGHTS, abi, functionName: "ownerOf", args: [TOKEN] });
  console.log("tx", hash, "status", receipt.status, "owner", owner);
}

main().catch((error) => { console.error(error); process.exit(1); });
