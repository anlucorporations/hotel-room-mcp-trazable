import { createPublicClient, createWalletClient, http, encodeFunctionData, getAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { anvilChain } from "@hotel/shared/domain";
import { hotelNightsAbi } from "@hotel/shared/abi";
import { hotelOperationsAbi } from "@hotel/shared/abi";

const RPC_URL = "http://127.0.0.1:8545";
const HOTEL_NIGHTS = getAddress("0x5fbdb2315678afecb367f032d93f642f64180aa3");
const HOTEL_OPERATIONS = getAddress("0xa513e6e4b8f2a923d98304ec87f64353c4d5c853");
const ADMIN_ROLE = "0x0000000000000000000000000000000000000000000000000000000000000000";

// Account keys (Anvil default mnemonic)
const DEPLOYER_PK = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // account 0
const ADMIN_PK = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";     // account 1
const HEAD_MAINTENANCE_PK = "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a"; // account 2
const RECEPTION_PK = "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6"; // account 3

const deployer = privateKeyToAccount(DEPLOYER_PK);
const admin = privateKeyToAccount(ADMIN_PK);
const headMaintenance = privateKeyToAccount(HEAD_MAINTENANCE_PK);
const reception = privateKeyToAccount(RECEPTION_PK);

const publicClient = createPublicClient({ chain: anvilChain, transport: http(RPC_URL) });

async function main() {
  console.log("=== Fixing roles on HotelNights ===");
  
  const wallet = createWalletClient({ account: deployer, chain: anvilChain, transport: http(RPC_URL) });
  
  // Grant DEFAULT_ADMIN_ROLE to account 1 (admin)
  const grantData = encodeFunctionData({
    abi: hotelNightsAbi,
    functionName: "grantRole",
    args: [ADMIN_ROLE, admin.address],
  });
  const hash1 = await wallet.sendTransaction({ to: HOTEL_NIGHTS, data: grantData });
  await publicClient.waitForTransactionReceipt({ hash: hash1 });
  console.log("Granted DEFAULT_ADMIN_ROLE to account 1:", admin.address);

  // Renounce DEFAULT_ADMIN_ROLE from deployer (account 0)
  const renounceData = encodeFunctionData({
    abi: hotelNightsAbi,
    functionName: "renounceRole",
    args: [ADMIN_ROLE, deployer.address],
  });
  const hash2 = await wallet.sendTransaction({ to: HOTEL_NIGHTS, data: renounceData });
  await publicClient.waitForTransactionReceipt({ hash: hash2 });
  console.log("Renounced DEFAULT_ADMIN_ROLE from deployer:", deployer.address);

  // Verify
  const hasAdmin1 = await publicClient.readContract({
    address: HOTEL_NIGHTS, abi: hotelNightsAbi, functionName: "hasRole", args: [ADMIN_ROLE, admin.address],
  });
  const hasAdmin0 = await publicClient.readContract({
    address: HOTEL_NIGHTS, abi: hotelNightsAbi, functionName: "hasRole", args: [ADMIN_ROLE, deployer.address],
  });
  console.log("Account 1 has DEFAULT_ADMIN_ROLE:", hasAdmin1);
  console.log("Deployer has DEFAULT_ADMIN_ROLE:", hasAdmin0);

  console.log("\n=== Fixing roles on HotelOperations ===");
  
  const opsWallet = createWalletClient({ account: deployer, chain: anvilChain, transport: http(RPC_URL) });
  
  // Get HEAD_MAINTENANCE_ROLE from contract
  const headMaintenanceRole = await publicClient.readContract({
    address: HOTEL_OPERATIONS, abi: hotelOperationsAbi, functionName: "HEAD_MAINTENANCE_ROLE",
  });
  console.log("HEAD_MAINTENANCE_ROLE:", headMaintenanceRole);

  // Grant HEAD_MAINTENANCE_ROLE to account 2
  const grantOpsData = encodeFunctionData({
    abi: hotelOperationsAbi,
    functionName: "grantRole",
    args: [headMaintenanceRole, headMaintenance.address],
  });
  const hash3 = await opsWallet.sendTransaction({ to: HOTEL_OPERATIONS, data: grantOpsData });
  await publicClient.waitForTransactionReceipt({ hash: hash3 });
  console.log("Granted HEAD_MAINTENANCE_ROLE to account 2:", headMaintenance.address);

  // Verify
  const hasHM = await publicClient.readContract({
    address: HOTEL_OPERATIONS, abi: hotelOperationsAbi, functionName: "hasRole", args: [headMaintenanceRole, headMaintenance.address],
  });
  console.log("Account 2 has HEAD_MAINTENANCE_ROLE:", hasHM);
}

main().catch(console.error);
