import { createPublicClient, http, getAddress } from "viem";
import { anvilChain } from "@hotel/shared/domain";
import { hotelNightsAbi } from "@hotel/shared/abi";

const RPC_URL = "http://127.0.0.1:8545";
const CONTRACT = getAddress("0x5fbdb2315678afecb367f032d93f642f64180aa3");
const RECEPTION_ADDR = "0x90F79bf6EB2c4f870365E785982E1f101E93b906";

const publicClient = createPublicClient({ chain: anvilChain, transport: http(RPC_URL) });

async function main() {
  const receptionRole = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "RECEPTION_ROLE",
  });
  console.log("RECEPTION_ROLE:", receptionRole);
  const hasReception = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "hasRole", args: [receptionRole, RECEPTION_ADDR],
  });
  console.log("Account 3 has RECEPTION_ROLE:", hasReception);
}
main().catch(console.error);
