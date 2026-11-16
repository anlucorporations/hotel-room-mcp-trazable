import fs from "node:fs";
import path from "node:path";

const CONFIG_DIR = path.join(process.env.HOME ?? "/home/dsh", ".config/hotel-mcp");

/** Lee un texto del directorio privado de operación (nunca se versiona). */
export function readPrivate(name) {
  try {
    return fs.readFileSync(path.join(CONFIG_DIR, name), "utf8");
  } catch {
    return null;
  }
}

/** Extrae un campo `clave: valor` del documento privado de despliegue. */
export function readGcpDocField(field) {
  const doc = readPrivate("DESPLIEGUE-GCP.md");
  if (!doc) return null;
  const re = new RegExp(`\\|\\s*\\*\\*${field}\\*\\*[^|]*\\|\\s*([^|]+?)\\s*\\|`);
  const m = doc.match(re);
  return m ? m[1].trim() : null;
}

/**
 * URL del frontend de producción (Cloud Run, proyecto `plataforma-txbarlovento`).
 * El RPC público es el proxy de Anvil (`hotel-anvil-proxy`); la web lo expone como
 * `NEXT_PUBLIC_RPC_URL` y el pool lo consume vía `RPC_URL`.
 */
export const WEB_URL = process.env.WEB_URL ?? "https://hotel-mcp-web-173076294289.europe-west1.run.app";
export const RPC_URL = process.env.RPC_URL ?? "https://hotel-anvil-proxy-173076294289.europe-west1.run.app";
/**
 * `FAUCET_URL` (opcional): el faucet HTTP de Codecrypto solo sirve Besu; en la red vigente (Anvil 31337) el faucet es el contrato `0x25C1bdB4…b476` y no se define esta variable.
 * El entorno txbarlovento (Anvil 31337) tiene su propio faucet on-chain (`0x25C1bdB4…b476`,
 * 100 ETH, verificado); para pedir ETH nativa se usa directamente el contrato o `cast send` con
 * una clave del pool. No se puede usar este faucet HTTP en 31337.
 */
export const FAUCET_URL = process.env.FAUCET_URL ?? "https://faucet.codecrypto.academy";
export const CHAIN_ID = Number(process.env.CHAIN_ID ?? 31337);