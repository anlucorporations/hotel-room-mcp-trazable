import { coinbaseWallet, injected, walletConnect } from "wagmi/connectors";
import type { CreateConnectorFn } from "wagmi";

/**
 * Conectores de billetera del proyecto (Fase 3, 2026-10-05).
 *
 * Objetivo: que funcione **cualquier billetera**, no solo la que ocupe `window.ethereum`.
 *
 *   - **inyectadas** — con `multiInjectedProviderDiscovery` (EIP-6963) wagmi descubre TODAS las
 *     billeteras instaladas (MetaMask, Rabby, Brave, Coinbase extensión, Zerion…) y cada una aparece
 *     como conector con el nombre y el icono que anuncia. Se registra además un `injected()` de
 *     respaldo para navegadores que no anuncian por EIP-6963.
 *   - **Coinbase Wallet** — conector oficial de wagmi; funciona **sin claves de CDP**.
 *   - **WalletConnect v2** — **desactivado por defecto**: solo se registra si existe
 *     `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`. Sin esa variable no hay conector y la UI no lo ofrece
 *     (no se inventa ni se pone un valor de ejemplo). Para activarlo: define la variable con el
 *     projectId de tu proyecto de WalletConnect Cloud y vuelve a construir.
 *
 * El **plan** se calcula con una función pura para poder probarlo sin navegador.
 */
export type WalletKind = "injected" | "coinbase" | "walletconnect";

export interface WalletEnv {
  readonly walletConnectProjectId?: string | undefined;
  /** URL pública del sitio para los metadatos de WalletConnect (`NEXT_PUBLIC_SITE_URL`). */
  readonly siteUrl?: string | undefined;
}

/** `projectId` de WalletConnect, saneado: vacío o solo espacios ⇒ `undefined` (conector desactivado). */
export function walletConnectProjectId(raw: string | undefined = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID): string | undefined {
  const value = raw?.trim();
  return value ? value : undefined;
}

/** URL pública del sitio con la que se anuncian los metadatos de WalletConnect (sin `/` final). */
export const WALLETCONNECT_DEFAULT_URL = "https://hotel-mcp-web-d6jlzeq5yq-ew.a.run.app";

/** `NEXT_PUBLIC_SITE_URL` saneada; si falta, el host de producción. */
export function walletConnectSiteUrl(raw: string | undefined): string {
  const value = raw?.trim();
  return value ? value.replace(/\/+$/, "") : WALLETCONNECT_DEFAULT_URL;
}

export interface WalletConnectMetadata {
  readonly name: string;
  readonly description: string;
  readonly url: string;
  readonly icons: string[];
}

/**
 * Metadatos que WalletConnect muestra en la app del móvil al emparejar. El `url` sale de
 * `NEXT_PUBLIC_SITE_URL` (antes estaba fijado al host de producción, de modo que un preview o un
 * dominio nuevo anunciaban una URL equivocada).
 */
export function walletConnectMetadata(siteUrl: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): WalletConnectMetadata {
  return {
    name: "Marina del Sol",
    description: "Reserva de noches del hotel",
    url: walletConnectSiteUrl(siteUrl),
    icons: [],
  };
}

/** Plan de conectores: inyectadas (EIP-6963) + Coinbase, y WalletConnect solo si hay `projectId`. */
export function walletPlan(env: WalletEnv = {}): readonly WalletKind[] {
  const plan: WalletKind[] = ["injected", "coinbase"];
  if (walletConnectProjectId(env.walletConnectProjectId)) plan.push("walletconnect");
  return plan;
}

/** Conectores de wagmi según el plan. */
export function buildWalletConnectors(env: WalletEnv = {}): CreateConnectorFn[] {
  return walletPlan(env).map((kind) => {
    if (kind === "injected") return injected({ shimDisconnect: true });
    if (kind === "coinbase") return coinbaseWallet({ appName: "Marina del Sol", preference: "all" });
    return walletConnect({
      projectId: walletConnectProjectId(env.walletConnectProjectId) as string,
      showQrModal: true,
      metadata: walletConnectMetadata(env.siteUrl),
    });
  });
}

// ---------------------------------------------------------------------------
// Selección de conector (lógica pura, probable sin navegador)
// ---------------------------------------------------------------------------

/** Lo mínimo que necesitamos de un conector de wagmi para elegirlo o listarlo. */
export interface WalletConnectorLike {
  readonly id: string;
  readonly name?: string;
  readonly rdns?: string | readonly string[];
}

/** RDNS canónico de MetaMask (EIP-6963). */
export const METAMASK_RDNS = "io.metamask";

/** Ids de los conectores que **declara** el proyecto (no provienen del descubrimiento EIP-6963). */
const DECLARED_IDS: readonly string[] = ["injected", "coinbaseWalletSDK", "walletConnect"];

/** ¿El conector es MetaMask? Se mira por id, por `rdns` y, como último recurso, por nombre. */
export function isMetaMaskConnector(connector: WalletConnectorLike): boolean {
  if (connector.id === METAMASK_RDNS || connector.id === "metaMask") return true;
  const rdns = connector.rdns;
  if (rdns === METAMASK_RDNS) return true;
  if (Array.isArray(rdns) && rdns.includes(METAMASK_RDNS)) return true;
  return /metamask/i.test(connector.name ?? "");
}

/**
 * Conector que se usa al pulsar «Conectar» sin elegir cartera.
 *
 * Antes se buscaba `id === "metaMask"`, un id que **no existe** cuando la cartera llega por EIP-6963
 * (su id es el RDNS, `io.metamask`), así que la búsqueda siempre fallaba y se acababa conectando el
 * primer conector de la lista. Ahora se prefiere MetaMask de verdad y, si no está, el `injected` de
 * respaldo y, en último término, el primero disponible.
 */
export function pickPreferredConnector<T extends WalletConnectorLike>(
  connectors: readonly T[],
): T | undefined {
  return (
    connectors.find(isMetaMaskConnector) ??
    connectors.find((connector) => connector.id === "injected") ??
    connectors[0]
  );
}

/**
 * Conectores que se ofrecen en el selector.
 *
 * Cuando el descubrimiento EIP-6963 ha encontrado carteras reales, el `injected()` declarado es
 * un **duplicado** de la que ocupa `window.ethereum` y solo confunde: se oculta.
 * Si no se descubrió ninguna cartera externa por EIP-6963, se mantiene `injected` como único
 * respaldo (la cartera headless del proyecto se inyecta directamente en `window.ethereum` sin
 * anunciarse por EIP-6963, así que debe seguir siendo visible).
 *
 * Una cartera descubierta por EIP-6963 se identifica por su **id**, que es el RDNS anunciado
 * (`io.metamask`, `io.rabby`…). El conector que crea wagmi para ella no expone `rdns` en runtime,
 * así que mirar esa propiedad dejaba el selector con el único `injected` genérico. Los conectores
 * declarados del proyecto (`injected`, `coinbaseWalletSDK`, `walletConnect`) no cuentan como
 * descubiertos.
 */
export function visibleWalletConnectors<T extends WalletConnectorLike>(
  connectors: readonly T[],
): readonly T[] {
  const hasDiscovered = connectors.some(
    (connector) => !DECLARED_IDS.includes(connector.id),
  );
  if (!hasDiscovered) {
    // Sin carteras EIP-6963 descubiertas: solo `injected` (cartera headless del proyecto)
    // se ofrece; Coinbase y WalletConnect son innecesarias sin descubiertas.
    return connectors.filter((connector) => connector.id === "injected");
  }
  return connectors.filter((connector) => connector.id !== "injected");
}
