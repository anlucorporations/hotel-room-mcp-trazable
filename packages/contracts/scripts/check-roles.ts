import { createPublicClient, http, getAddress } from "viem";
import { anvilChain } from "@hotel/shared/domain";
import { hotelNightsAbi } from "@hotel/shared/abi";

const RPC_URL = "http://127.0.0.1:8545";
const CONTRACT = getAddress("0x5fbdb2315678afecb367f032d93f642f64180aa3");
const ADMIN_ROLE = "0x0000000000000000000000000000000000000000000000000000000000000000";
const DEPLOYER_ADDR = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const ADMIN_ADDR = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

const publicClient = createPublicClient({ chain: anvilChain, transport: http(RPC_URL) });

async function main() {
  const hasAdmin0 = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "hasRole", args: [ADMIN_ROLE, DEPLOYER_ADDR],
  });
  const hasAdmin1 = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "hasRole", args: [ADMIN_ROLE, ADMIN_ADDR],
  });
  console.log("Deployer (account 0) has DEFAULT_ADMIN_ROLE:", hasAdmin0);
  console.log("Account 1 has DEFAULT_ADMIN_ROLE:", hasAdmin1);
  
  const minterRole = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "MINTER_ROLE",
  });
  console.log("MINTER_ROLE:", minterRole);
  const hasMinter0 = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "hasRole", args: [minterRole, DEPLOYER_ADDR],
  });
  console.log("Deployer has MINTER_ROLE:", hasMinter0);
}
main().catch(console.error);
