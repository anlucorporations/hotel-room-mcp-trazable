/**
 * helpers/eip1193.mjs — cartera EIP-1193 SIMULADA para Chromium (inyección Playwright).
 *
 * Qué hace:
 *   - Deriva cuentas del mnemonic determinista de Anvil (HD m/44'/60'/0'/0/i) con viem/accounts
 *     (dependencia ya presente en el repo: apps/web/package.json → "viem": "^2.21.55";
 *     resuelta desde node_modules raíz del monorepo, pnpm).
 *   - Inyecta un proveedor window.ethereum EIP-1193 que reenvía TODAS las llamadas JSON-RPC a Node
 *     (puente page.exposeBinding) para evitar CORS; en Node firma localmente con viem y difunde con
 *     eth_sendRawTransaction contra el RPC real (E2E_RPC_URL) — el mismo flujo que usa la
 *     "headless wallet" del proyecto apps/web/scripts/e2e-wallet-buy.mjs.
 *   - Soporta: eth_accounts/eth_requestAccounts (con rechazo 4001 configurable), eth_chainId,
 *     personal_sign, eth_signTypedData_v4, eth_sendTransaction, wallet_switchEthereumChain,
 *     wallet_addEthereumChain, eventos accountsChanged/chainChanged y anuncio EIP-6963 opcional
 *     (para simular carteras rdns concretas).
 *
 * Mnemonic por defecto: el determinista de Anvil (público y documentado):
 *   "test test test test test test test test test test test junk"  [VERIFICADO 2026-11-18 con
 *   cast 1.9.0 y viem: índice 0 → 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 / PK 0xac0974…, el
 *   DEPLOYER de .env.example; índice 8 → 0x23618e81E3f5cdF7f54C3d65f7FBc0aBf5B21E8f, la cuenta
 *   BUYER de apps/web/scripts/e2e-wallet-buy.mjs:76]. NOTA: "test test … test" (12×"test") NO es
 *   un mnemonic BIP39 válido (cast: "the phrase … is invalid"); el válido termina en "junk".
 *
 * Referencias del proyecto verificadas:
 *   - apps/web/scripts/e2e-wallet-buy.mjs (inyección window.ethereum + firma cliente con viem)
 *   - apps/web/package.json (viem ^2.21.55, @playwright/test ^1.49.1 — sin ethers en el repo)
 */

import path from "node:path";
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

/** Raíz del monorepo (04_script_automatizacion/helpers → raíz). */
export const REPO_ROOT = path.resolve(fileURLToPath(import.meta.url), "../../../..");

/** Cadena del proyecto: Anvil 31337 (0x7a69). */
export const CHAIN_ID = 31337;
export const CHAIN_ID_HEX = "0x7a69";

/** RPC por defecto: Anvil global de vm-blockchain (el navegador usa el proxy público). */
export const RPC_DEFECTO = "http://100.85.239.67:8545";

/** Mnemonic determinista de Anvil (público, solo desarrollo). */
export const MNEMONIC_ANVIL_DEFECTO =
  "test test test test test test test test test test test junk";

/** Número de cuentas HD a derivar (las 10 de Anvil). */
export const NUM_CUENTAS = 10;

/** Resuelve un módulo probando la resolución estándar de Node y, como respaldo,
 *  apps/web/node_modules (donde pnpm deja @playwright/test). */
export async function importarModulo(nombre, respaldo = null) {
  try {
    return await import(nombre);
  } catch (e1) {
    const destino = respaldo ?? path.join(REPO_ROOT, "apps/web/node_modules", nombre);
    try {
      return await import(pathToFileURL(destino).href);
    } catch (e2) {
      const err = new Error(
        `No se pudo importar "${nombre}" (ni desde ${destino}): ${e1.message} / ${e2.message}`
      );
      err.causa = { e1: String(e1), e2: String(e2) };
      throw err;
    }
  }
}

/** Carga viem/accounts (node_modules raíz) y devuelve { mnemonicToAccount, toHex, hexToBigInt, … }. */
export async function cargarViem() {
  const viem = await importarModulo("viem");
  const viemAccounts = await importarModulo("viem/accounts");
  return { viem, viemAccounts };
}

/** Mnemonic efectivo: E2E_TEST_SEED_PHRASE o el determinista de Anvil. */
export function mnemonicEfectivo() {
  const seed = process.env.E2E_TEST_SEED_PHRASE?.trim();
  if (seed) return seed;
  return MNEMONIC_ANVIL_DEFECTO;
}

/**
 * Deriva las cuentas del mnemonic (HD m/44'/60'/0'/0/i) — mismas que Anvil.
 * @returns {Promise<{seedUsada:string, cuentas:{indice:number, address:string, privateKey:string}[]}>}
 */
export async function derivarCuentas(mnemonic = mnemonicEfectivo(), n = NUM_CUENTAS) {
  const { viemAccounts } = await cargarViem();
  const cuentas = [];
  for (let i = 0; i < n; i++) {
    // m/44'/60'/0'/0/i  ==  accountIndex 0, addressIndex i  (verificado contra cast/anvil)
    const hd = viemAccounts.mnemonicToAccount(mnemonic, { accountIndex: 0, addressIndex: i });
    const pk = Buffer.from(hd.getHdKey().privateKey).toString("hex");
    cuentas.push({ indice: i, address: hd.address, privateKey: `0x${pk}` });
  }
  return { seedUsada: mnemonic, cuentas };
}

/**
 * Cuentas OPERATIVAS de la plataforma: si existe el documento de cuentas del entorno
 * (`~/.config/hotel-mcp/anvil-accounts.txt`, fuera del repo; formato `etiqueta direccion clave`
 * una por línea), usa esas 10 — son las que tienen fondos y roles en el Anvil global
 * (hallazgo de la primera corrida del 2026-11-18: el mnemonic clásico «test…junk» NO es el
 * de producción; sus cuentas quedaron a 0 ETH en la cadena vigente).
 * @returns {Promise<{fuente:string, cuentas:{indice:number, address:string, privateKey:string}[]}>}
 */
export async function cuentasOperativas() {
  const ruta = process.env.E2E_ACCOUNTS_FILE?.trim()
    || path.join(process.env.HOME ?? "/home/dsh", ".config/hotel-mcp/anvil-accounts.txt");
  try {
    const texto = fs.readFileSync(ruta, "utf8");
    const lineas = texto.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    const cuentas = [];
    for (const linea of lineas) {
      const partes = linea.split(/\s+/);
      if (partes.length < 3) continue;
      const [etiqueta, address, clave] = partes;
      if (!/^0x[0-9a-fA-F]{40}$/.test(address) || !/^0x[0-9a-fA-F]{64}$/.test(clave)) continue;
      cuentas.push({ indice: cuentas.length, address, privateKey: clave.toLowerCase(), etiqueta });
    }
    if (cuentas.length >= 1) return { fuente: ruta, cuentas };
  } catch { /* sin fichero: cae al mnemonic */ }
  const { cuentas } = await derivarCuentas();
  return { fuente: `mnemonic (${mnemonicEfectivo().split(" ").slice(0, 3).join(" ")}…), sin fichero de cuentas`, cuentas };
}

/**
 * Guion que se INYECTA en el navegador. Playwright serializa esta función (addInitScript(fn, arg))
 * y la ejecuta antes de que cargue la app; `cfg` llega como argumento serializado. Todo el trabajo
 * de firma se delega al puente Node `window.__hotelE2ePuente(method, params)`.
 *
 * @param {{cuentas: string[], rdns?: string, nombre?: string, icono?: string,
 *           rechazarConexion?: boolean, cadenaHex?: string}} cfg
 */
export function guionInyeccionCartera(cfg) {
  {
    const CADENA = cfg.cadenaHex ?? "0x7a69";
    const CUENTAS = cfg.cuentas.slice(); // direcciones hex
    const puente = (method, params) =>
      window.__hotelE2ePuente(method, params ?? []);

    class Emisor {
      constructor() { this._m = new Map(); }
      on(evt, fn) { (this._m.get(evt) ?? this._m.set(evt, new Set()).get(evt)).add(fn); return this; }
      removeListener(evt, fn) { this._m.get(evt)?.delete(fn); return this; }
      emitir(evt, ...args) { this._m.get(evt)?.forEach((fn) => { try { fn(...args); } catch {} }); }
    }

    const estado = {
      conectado: false,
      cuentas: [],
      cadena: CADENA,
      rechazarConexion: Boolean(cfg.rechazarConexion),
    };

    const proveedor = {
      isHotelE2eWallet: true, // bandera propia (NUNCA fingimos ser MetaMask real)
      isMetaMask: false,
      _emisor: new Emisor(),
      on(evt, fn) { return proveedor._emisor.on(evt, fn); },
      once(evt, fn) { const w = (...a) => { proveedor.removeListener(evt, w); fn(...a); }; return proveedor.on(evt, w); },
      removeListener(evt, fn) { return proveedor._emisor.removeListener(evt, fn); },
      /** EIP-1193 moderno. */
      async request({ method, params }) {
        switch (method) {
          case "eth_accounts":
            return estado.cuentas;
          case "eth_requestAccounts": {
            if (estado.rechazarConexion) {
              const e = new Error("El usuario rechazó la conexión (simulada)");
              e.code = 4001; throw e;
            }
            const r = await puente("e2e_conectar");
            estado.conectado = true; estado.cuentas = r.cuentas;
            proveedor._emisor.emitir("connect", { chainId: estado.cadena });
            proveedor._emisor.emitir("accountsChanged", estado.cuentas);
            return estado.cuentas;
          }
          case "eth_chainId":
            return estado.cadena;
          case "wallet_switchEthereumChain": {
            const objetivo = params?.[0]?.chainId;
            if (objetivo === CADENA) {
              if (estado.cadena !== objetivo) {
                estado.cadena = objetivo;
                proveedor._emisor.emitir("chainChanged", objetivo);
              }
              return null;
            }
            const e = new Error(`Cadena ${objetivo} no reconocida por la cartera simulada (solo ${CADENA})`);
            e.code = 4902; throw e;
          }
          case "wallet_addEthereumChain": {
            const objetivo = params?.[0]?.chainId;
            if (objetivo && objetivo !== CADENA) {
              const e = new Error(`La cartera simulada solo opera la cadena ${CADENA}`);
              e.code = -32602; throw e;
            }
            estado.cadena = CADENA;
            proveedor._emisor.emitir("chainChanged", CADENA);
            return null;
          }
          case "personal_sign":
          case "eth_signTypedData_v4":
          case "eth_sendTransaction":
          case "wallet_watchAsset":
          case "eth_sign": {
            // delegado al puente Node (firma local con viem / eventos controlados)
            return puente(method, params);
          }
          case "e2e_cambiarCuenta": {
            // simula el cambio de cuenta EXTERNO dentro de la cartera (REQ-WALLET-19):
            // el evento accountsChanged lo emite la propia cartera, no el puente.
            const idx = Number(params?.[0] ?? 0);
            const dir = CUENTAS[Math.min(Math.max(idx, 0), CUENTAS.length - 1)];
            estado.cuentas = [dir];
            proveedor._emisor.emitir("accountsChanged", estado.cuentas);
            return dir;
          }
          default:
            // resto de métodos JSON-RPC → reenvío al RPC real desde Node (sin CORS)
            return puente("rpc", [method, params]);
        }
      },
      /** Compatibilidad con la API legacy send()/sendAsync(). */
      send(methodOrPayload, paramsOrCb) {
        if (typeof methodOrPayload === "string") {
          return proveedor.request({ method: methodOrPayload, params: paramsOrCb ?? [] });
        }
        return proveedor
          .request(methodOrPayload)
          .then((r) => paramsOrCb?.(null, { jsonrpc: "2.0", id: methodOrPayload.id, result: r }))
          .catch((e) => paramsOrCb?.(e, null));
      },
      sendAsync(p, cb) { return proveedor.send(p, cb); },
    };

    // Exposición: si hay rdns → cartera «descubierta» por EIP-6963; si no → window.ethereum clásico
    if (cfg.rdns) {
      window.dispatchEvent(
        new CustomEvent("eip6963:announceProvider", {
          detail: Object.freeze({
            info: {
              uuid: crypto.randomUUID(),
              name: cfg.nombre ?? "Cartera simulada",
              icon: cfg.icono ?? "",
              rdns: cfg.rdns,
            },
            provider: proveedor,
          }),
        })
      );
      window.addEventListener("eip6963:requestProvider", () => {
        window.dispatchEvent(
          new CustomEvent("eip6963:announceProvider", {
            detail: Object.freeze({
              info: { uuid: crypto.randomUUID(), name: cfg.nombre ?? "Cartera simulada", icon: cfg.icono ?? "", rdns: cfg.rdns },
              provider: proveedor,
            }),
          })
        );
      });
      // la dApp también exige window.ethereum para el conector declarado «injected»:
      Object.defineProperty(window, "ethereum", { value: proveedor, configurable: true });
    } else {
      Object.defineProperty(window, "ethereum", { value: proveedor, configurable: true });
    }
  };
}

/**
 * Configura el puente Node↔navegador de la cartera simulada en una página/contexto Playwright.
 * @param {import('@playwright/test').Page} page
 * @param {{cuentas:{indice:number,address:string,privateKey:string}[], rpcUrl:string,
 *          chainId?:number, rechazarConexion?:boolean, rdns?:string, nombre?:string,
 *          cuentaActiva?:number}} opts
 */
export async function instalarCarteraSimulada(page, opts) {
  const { viem, viemAccounts } = await cargarViem();
  const { cuentas, rpcUrl } = opts;
  const chainId = opts.chainId ?? CHAIN_ID;
  const activa = Math.min(opts.cuentaActiva ?? 0, cuentas.length - 1);
  const cuenta = viemAccounts.privateKeyToAccount(cuentas[activa].privateKey);

  const cadena = viem.defineChain({
    id: chainId,
    name: "Anvil",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [rpcUrl] } },
  });

  const publico = viem.createPublicClient({ chain: cadena, transport: viem.http(rpcUrl) });

  const rpc = async (method, params) => {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params: params ?? [] }),
    });
    const j = await res.json();
    if (j.error) throw new Error(`RPC ${method}: ${j.error.code} ${j.error.message}`);
    return j.result;
  };

  const hexABig = (h) => (h == null ? undefined : BigInt(h));

  /** Último hash de transacción difundido por el puente (para aserción FASE 4). */
  let ultimoHashTx = null;

  const manejar = async (method, params) => {
    switch (method) {
      case "e2e_conectar":
        return { cuentas: cuentas.map((c) => c.address) };
      case "e2e_ultimoHashTx":
        return ultimoHashTx;
      case "personal_sign": {
        const [mensaje] = params;
        const firma = await cuenta.signMessage({
          message: typeof mensaje === "string" && mensaje.startsWith("0x")
            ? { raw: mensaje }
            : { raw: viem.toHex(mensaje ?? "") },
        });
        return firma;
      }
      case "eth_signTypedData_v4": {
        const [, json] = params;
        const td = typeof json === "string" ? JSON.parse(json) : json;
        // viem espera {domain, types (sin EIP712Domain), primaryType, message}
        return await cuenta.signTypedData(td);
      }
      case "eth_sendTransaction": {
        const tx = params?.[0] ?? {};
        const from = (tx.from ?? cuenta.address).toLowerCase();
        const cuentaTx = from === cuenta.address.toLowerCase()
          ? cuenta
          : viemAccounts.privateKeyToAccount(cuentas.find((c) => c.address.toLowerCase() === from)?.privateKey ?? cuenta.privateKey);
        const gasPrice = hexABig(await rpc("eth_gasPrice"));
        const nonce = hexABig(await rpc("eth_getTransactionCount", [cuentaTx.address, "pending"]));
        let gas = hexABig(tx.gas);
        if (gas == null) {
          try {
            gas = await publico.estimateGas({
              to: tx.to,
              value: hexABig(tx.value) ?? 0n,
              data: tx.data,
              account: cuentaTx,
            });
          } catch {
            gas = 21000n;
          }
        }
        const sinFirmar = {
          chainId,
          nonce,
          gasPrice, // Anvil del proyecto: baseFee 0 → gasPrice legacy válido (11-saldo-y-gas.feature)
          gas,
          to: tx.to,
          value: hexABig(tx.value) ?? 0n,
          data: tx.data,
        };
        const firmada = await cuentaTx.signTransaction(sinFirmar);
        const hash = await rpc("eth_sendRawTransaction", [firmada]);
        ultimoHashTx = hash;
        return hash;
      }
      case "e2e_cambiarCuenta":
        // el evento accountsChanged se emite en el navegador (véase guionInyeccionCartera);
        // aquí solo confirmamos la dirección objetivo para el registro del runner.
        return cuentas[Math.min(Number(params?.[0] ?? 0), cuentas.length - 1)].address;
      case "wallet_watchAsset":
        return true;
      case "eth_sign": {
        const [, hash] = params;
        return await cuenta.signMessage({ message: { raw: hash } });
      }
      case "rpc": {
        const [m, p] = params;
        return await rpc(m, p);
      }
      default:
        throw new Error(`Puente E2E: método no soportado "${method}"`);
    }
  };

  await page.exposeBinding("__hotelE2ePuente", async (source, method, params) => {
    return await manejar(method, params);
  });

  const cuentasDir = cuentas.map((c) => c.address);
  await page.addInitScript(guionInyeccionCartera, {
    cuentas: cuentasDir,
    rdns: opts.rdns,
    nombre: opts.nombre,
    rechazarConexion: Boolean(opts.rechazarConexion),
    cadenaHex: `0x${chainId.toString(16)}`,
  });

  return { cuentaActiva: cuenta, cuentas };
}
