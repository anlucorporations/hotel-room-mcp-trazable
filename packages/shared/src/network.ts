import { defineChain } from "viem";
import {
  ANVIL_RPC_URL,
  CHAIN_ID,
  CURRENCY_DECIMALS,
  CURRENCY_SYMBOL,
  NETWORK_NAME,
} from "./constants";

/**
 * Configuración de red para viem/wagmi (ADR-17).
 *
 * La red del proyecto es el **Anvil global en GCP Cloud Run**
 * (https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app), chainId **31337**, servido directamente.
 * En desarrollo/CI el RPC es un Anvil local sobre la misma cadena. La red de Besu de Codecrypto (81234)
 * quedó retirada: el proyecto se despliega siempre contra el Anvil global.
 *
 * `baseFee = 0` en el Anvil local ⇒ los consumidores deben construir transacciones con fees
 * explícitos (`FEE_MODE`); no usar la auto-estimación EIP-1559.
 */
const nativeCurrency = {
  name: "Ether",
  symbol: CURRENCY_SYMBOL,
  decimals: CURRENCY_DECIMALS,
} as const;

/** Red vigente del proyecto (Anvil global en GCP Cloud Run / Anvil dev, 31337). */
export const anvilChain = defineChain({
  id: CHAIN_ID,
  name: NETWORK_NAME,
  nativeCurrency,
  rpcUrls: {
    default: { http: [ANVIL_RPC_URL] },
  },
});
