import { createPublicClient, createWalletClient, http, encodeFunctionData, getAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { anvilChain } from "@hotel/shared/domain";
import { hotelNightsAbi } from "@hotel/shared/abi";

const RPC_URL = "http://127.0.0.1:8545";
const CONTRACT = getAddress("0x5fbdb2315678afecb367f032d93f642f64180aa3");
const ADMIN_ROLE = "0x0000000000000000000000000000000000000000000000000000000000000000";
const DEPLOYER_PK = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const ADMIN_ADDR = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

const deployer = privateKeyToAccount(DEPLOYER_PK as `0x${string}`);
const publicClient = createPublicClient({ chain: anvilChain, transport: http(RPC_URL) });

async function main() {
  const wallet = createWalletClient({ account: deployer, chain: anvilChain, transport: http(RPC_URL) });
  
  const hasAdmin0 = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "hasRole", args: [ADMIN_ROLE, deployer.address],
  });
  const hasAdmin1 = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "hasRole", args: [ADMIN_ADDR],
  });
  console.log("Deployer has DEFAULT_ADMIN_ROLE:", hasAdmin0);
  console.log("Account 1 has DEFAULT_ADMIN_ROLE:", hasAdmin1);

  if (hasAdmin0 && !hasAdmin1) {
    const grantData = encodeFunctionData({
      abi: hotelNightsAbi,
      functionName: "grantRole",
      args: [ADMIN_ROLE, ADMIN_ADDR],
    });
    const hash1 = await wallet.sendTransaction({ to: CONTRACT, data: grantData });
    await publicClient.waitForTransactionReceipt({ hash: hash1 });
    console.log("Granted DEFAULT_ADMIN_ROLE to account 1");

    const renounceData = encodeFunctionData({
      abi: hotelNightsAbi,
      functionName: "renounceRole",
      args: [ADMIN_ROLE, deployer.address],
    });
    const hash2 = await wallet.sendTransaction({ to: CONTRACT, data: renounceData });
    await publicClient.waitForTransactionReceipt({ hash: hash2 });
    console.log("Renounced DEFAULT_ADMIN_ROLE from deployer");
  }

  const hasAdmin0b = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "hasRole", args: [ADMIN_ROLE, deployer.address],
  });
  const hasAdmin1b = await publicClient.readContract({
    address: CONTRACT, abi: hotelNightsAbi, functionName: "hasRole", args: [ADMIN_ADDR],
  });
  console.log("After: Deployer has DEFAULT_ADMIN_ROLE:", hasAdmin0b);
  console.log("After: Account 1 has DEFAULT_ADMIN_ROLE:", hasAdmin1b);
}
main().catch(console.error);
