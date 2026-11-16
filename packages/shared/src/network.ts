import { defineChain } from "viem";
import {
  ANVIL_RPC_URL,
  BESU_RPC_URL,
  CHAIN_ID,
  CURRENCY_DECIMALS,
  CURRENCY_SYMBOL,
  NETWORK_NAME,
} from "./constants";

/**
 * Configuración de red para viem/wagmi (ADR-17).
 *
 * La red del proyecto es el **Anvil de producción** (`vm-blockchain`, chainId **31337**). Los
 * nombres de las exportaciones conservan la historia del proyecto: `besuChain` era la red de la
 * plataforma anterior (Codecrypto Besu, 81234) y queda como referencia; `anvilChain` es la vigente.
 * El código elige la cadena por la URL del RPC (localhost ⇒ Anvil dev), no por el `chainId`.
 *
 * `baseFee = 0` en el Anvil local ⇒ los consumidores deben construir transacciones con fees
 * explícitos (`FEE_MODE`); no usar la auto-estimación EIP-1559.
 */
const nativeCurrency = {
  name: "Ether",
  symbol: CURRENCY_SYMBOL,
  decimals: CURRENCY_DECIMALS,
} as const;

/** Red histórica de la plataforma anterior (Codecrypto Besu, 81234). Referencia. */
export const besuChain = defineChain({
  id: 81234,
  name: "Codecrypto Besu",
  nativeCurrency,
  rpcUrls: {
    default: { http: [BESU_RPC_URL] },
  },
});

/** Red vigente del proyecto (Anvil, 31337). */
export const anvilChain = defineChain({
  id: CHAIN_ID,
  name: NETWORK_NAME,
  nativeCurrency,
  rpcUrls: {
    default: { http: [ANVIL_RPC_URL] },
  },
});
