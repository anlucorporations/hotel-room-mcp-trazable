import { createPublicClient, createWalletClient, http, encodeFunctionData, getAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { anvilChain } from "@hotel/shared/domain";
import { hotelNightsAbi } from "@hotel/shared/abi";

const RPC_URL = "http://127.0.0.1:8545";
const CONTRACT = getAddress("0x5fbdb2315678afecb367f032d93f642f64180aa3");
const ADMIN_ADDR = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const ADMIN_PK = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const RECEPTION_ADDR = "0x90F79bf6EB2c4f870365E785982E1f101E93b906";

const admin = privateKeyToAccount(ADMIN_PK as `0x${string}`);
const publicClient = createPublicClient({ chain: anvilChain, transport: http(RPC_URL) });

async function main() {
  const wallet = createWalletClient({ account: admin, chain: anvilChain, transport: http(RPC_URL) });
  
  const grantData = encodeFunctionData({
    abi: hotelNightsAbi,
    functionName: "grantRole",
    args: [
      await publicClient.readContract({
        address: CONTRACT, abi: hotelNightsAbi, functionName: "RECEPTION_ROLE",
      }),
      RECEPTION_ADDR,
    ],
  });
  const hash = await wallet.sendTransaction({ to: CONTRACT, data: grantData });
  await publicClient.waitForTransactionReceipt({ hash: hash });
  console.log("Granted RECEPTION_ROLE to", RECEPTION_ADDR);
  
  const receptionRole = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "RECEPTION_ROLE",
  });
  const hasReception = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "hasRole", args: [receptionRole, RECEPTION_ADDR],
  });
  console.log("Account 3 has RECEPTION_ROLE:", hasReception);
}
main().catch(console.error);
