/**
 * Cuentas deterministas del Anvil de `vm-blockchain` (chainId 31337).
 *
 * El Anvil se reinició el 2026-11-13 con un mnemónico propio (`ANVIL_MNEMONIC` de
 * `/etc/secure/anvil.env` de `vm-blockchain`, fuera del repo), así que las claves públicas de
 * Anvil ("test test … junk") NO controlan fondos aquí. Las claves reales se derivan de ese
 * mnemónico (path `m/44'/60'/0'/0/N`) y viven en `~/.config/hotel-mcp/anvil-accounts.txt` de
 * `vm-dsh-dev` (formato `acctN 0x<dirección> 0x<clave>`, permisos 600, fuera del repo),
 * regeneradas con el paso documentado en
 * `RepoTecnico/Manuales/04-Despliegue/09-entorno-txbarlovento.md` §1.6.
 *
 * Nunca se inventa ni se versiona una clave: si el fichero no está, las exportaciones valen
 * `null` y los guiones fallan con instrucciones explícitas.
 */
import fs from "node:fs";
import path from "node:path";

const DEFAULT_FILE = path.join(process.env.HOME ?? "/home/lucci", ".config/hotel-mcp/anvil-accounts.txt");
const FILE = process.env.ANVIL_ACCOUNTS_FILE ?? DEFAULT_FILE;

function loadAccounts() {
  let text;
  try {
    text = fs.readFileSync(FILE, "utf8");
  } catch {
    return null;
  }
  const accounts = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const [label, address, privateKey] = trimmed.split(/\s+/);
    if (!/^acct\d+$/.test(label) || !/^0x[0-9a-fA-F]{40}$/.test(address) || !/^0x[0-9a-fA-F]{64}$/.test(privateKey)) {
      throw new Error(`Línea mal formada en ${FILE}: se espera "acctN 0x<dirección> 0x<clave>"`);
    }
    accounts.push({ label, address, privateKey, index: Number(label.slice(4)) });
  }
  return accounts.length ? accounts : null;
}

/** Todas las cuentas del fichero, o `null` si no está (no inventamos claves). */
export const accounts = loadAccounts();

/** Tesorería/desplegadora (cuenta 0): dueña de los fondos; DEFAULT_ADMIN_REVOCADO tras el deploy. */
export const HOTEL_ACCOUNT = accounts?.find((a) => a.index === 0) ?? null;

/** Administración (cuenta 1): DEFAULT_ADMIN + AUCTION_ADMIN + PAUSER + MINTER (verificado on-chain). */
export const ADMIN_ACCOUNT = accounts?.find((a) => a.index === 1) ?? null;

/** Las 5 cuentas de huésped del pool = cuentas #5–#9 del Anvil, con ETH real de la VM. */
export const TEST_ACCOUNTS = accounts?.filter((a) => a.index >= 5 && a.index <= 9) ?? null;

/** Falla rápido con instrucciones cuando falta el fichero de cuentas. */
export function requireAccounts(what) {
  if (!accounts) {
    throw new Error(
      `Faltan las cuentas del pool (${what}). Regenera ${FILE} en vm-dsh-dev siguiendo ` +
        "RepoTecnico/Manuales/04-Despliegue/09-entorno-txbarlovento.md §1.6 " +
        "(el mnemónico vive en /etc/secure/anvil.env de vm-blockchain; nunca se copia al repo).",
    );
  }
  return accounts;
}
