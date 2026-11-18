# FASE 2 (QA Web3, parte A) · Módulo 03: WALLETCONNECT v2, MÓVIL Y ESCRITORIO
# Requisitos cubiertos: REQ-WALLET-10, 11, 12, 13 (Bloque B).
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md §6, §7.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/lib/wallet-connectors.ts:29-33 (walletConnectProjectId: vacío o en blanco ⇒ sin conector)
#   - apps/web/src/lib/wallet-connectors.ts:65-70 (walletPlan: ["injected","coinbase"] + "walletconnect" solo si hay projectId)
#   - apps/web/src/lib/wallet-connectors.ts:77-81 (walletConnect con showQrModal: true y metadata del proyecto)
#   - apps/web/src/lib/wallet-connectors.ts:56-63 (walletConnectMetadata: name "Marina del Sol", url de NEXT_PUBLIC_SITE_URL)
#   - apps/web/src/lib/wallet-connectors.ts:36 (WALLETCONNECT_DEFAULT_URL = host de producción si falta la variable)
#
# Limitaciones y dependencias declaradas:
#   - El conector WalletConnect existe SOLO si el build inyecta NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID
#     (builds GCP lo llevan por defecto, infra/gcp/gcp-env.sh:57; en local no hay .env con valor).
#     Sin projectId: TODOS los escenarios WC de este fichero ⇒ BLOCKED por dependencia, nunca FAIL.
#   - NO hay deep-links por cartera en apps/web/src (no existe "metamask://", "trust://", "cbwallet://"
#     ni "phantom://"; FASE 0 §9.3): el deep-link móvil lo emite el modal/protocolo de WalletConnect,
#     nunca la dApp. La batería no presupondrá deep-links artesanales.
#   - android: Chrome móvil no soporta extensiones; se prueba con Appium + AVD si hay emulador (modo real
#     con app instalable) o con par WC simulado (modo simulada). Trust/Phantom móvil no son automatizables
#     desde tienda oficial ⇒ simulada; sin app instalable ⇒ BLOCKED.
#   - desktop: no hay build de cartera de escritorio descargable del mercado en este proyecto ⇒ inyección
#     EIP-1193 simulada o cartera headless (REQ-WALLET-13). Trust/Phantom no tienen build de escritorio
#     aplicable ⇒ N/A (su cobertura vive en extension-chrome, módulo 01, y aquí vía WC).
#   - FASE 5 requiere aprobación en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: WalletConnect v2, operación móvil y cartera de escritorio en la dApp Marina del Sol
  Como huésped desde móvil o escritorio
  quiero emparejar mi cartera del mercado con la dApp del proyecto mediante WalletConnect v2
  para operar noches tokenizadas en Anvil 31337 desde cualquier dispositivo.

Antecedentes: Entorno común Anvil 31337 y dApp con WalletConnect disponible
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que el build de la dApp inyecta un projectId de WalletConnect no vacío (NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID)
  Y que el menú de cartera está disponible en la vista actual

@REQ-WALLET-10 @plataforma:todas @navegador:chromium @wallet:walletconnect @prioridad:alta @modo:real
Esquema del Escenario: El conector WalletConnect existe solo cuando el build inyecta projectId
  Dado que la dApp se construye con la configuración <configuracion>
  Cuando se abre el menú de cartera con "wallet-menu-button"
  Entonces el selector "wallet-chooser" <resultado>
  Y si existiera una opción WC que falle al usarse o un projectId de ejemplo inventado, el hallazgo se registra como defecto

  Ejemplos: condicionado a la variable de entorno (wallet-connectors.ts:29-33,65-70)
    | configuracion                                                                  | resultado                                                                            |
    | NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID definido y no vacío (build del proxy GCP)  | incluye la opción "wallet-option-walletConnect" y el conector está registrado en wagmi |
    | NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ausente, vacío o solo espacios             | no incluye ninguna opción de WalletConnect ni conector registrado (no se inventa projectId) |

@REQ-WALLET-11 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:walletconnect,rabby-movil,trust-movil,phantom-movil @prioridad:alta @modo:real|simulada
Esquema del Escenario: Emparejamiento WalletConnect v2 con URI/QR y aprobación en la app móvil
  Dado que el usuario está en el menú de cartera en <plataforma> sin conexión previa
  Cuando el usuario elige "wallet-option-walletConnect"
  Entonces se abre el modal oficial de WalletConnect con la URI de emparejamiento "wc:" escaneable en escritorio (QR) y copiable en móvil
  Y al escanear o abrir el enlace, la app móvil <app-movil> muestra los metadatos «Marina del Sol — Reserva de noches del hotel» al emparejar (wallet-connectors.ts:56-63)
  Cuando la app móvil <app-movil> aprueba el emparejamiento
  Entonces la dApp muestra "wallet-connected" con la dirección de la cuenta del móvil
  Y los eventos "accountsChanged" y "chainChanged" originados en el móvil se reflejan en la dApp sin recargar
  Y si el emparejamiento se rechaza o caduca en el móvil, la dApp vuelve al estado desconectado sin congelar el modal ni la UI

  # Con móvil real o AVD con la app instalable ⇒ modo real; con par cliente WC simulado ⇒ modo simulada.
  # La app móvil del mercado que no sea automatizable desde tienda oficial se registra como limitación.
  Ejemplos: apps móviles del mercado vía conector genérico WalletConnect
    | plataforma | app-movil     | modo simulada/real segun entorno                            |
    | desktop    | trust-movil   | simulada (sin móvil real) o real con AVD + app instalable    |
    | desktop    | phantom-movil | simulada (sin móvil real); sin app instalable ⇒ BLOCKED      |
    | desktop    | rabby-movil   | simulada (sin móvil real) o real con AVD + app instalable    |

@REQ-WALLET-12 @plataforma:android @navegador:chrome-movil @wallet:walletconnect,trust-movil,phantom-movil,rabby-movil,metamask-movil @prioridad:alta @modo:simulada
Esquema del Escenario: Operación completa desde Android con deep-link del flujo WalletConnect hacia la app de cartera
  Dado que el dispositivo Android (Appium + AVD, si hay emulador disponible; si no, entorno simulado) abre la dApp del proyecto en Chrome móvil
  Y que la app móvil <app-movil> está instalada en el dispositivo o el emparejamiento se simula sin ella
  Cuando el usuario pulsa conectar y elige WalletConnect en la dApp
  Entonces el flujo del modal/protocolo de WalletConnect lanza hacia <app-movil> el deep-link o universal-link del propio emparejamiento (p. ej. "metamask://" para MetaMask móvil)
  Y la dApp NO construye deep-links artesanales por cartera: no existen "metamask://", "trust://", "cbwallet://" ni "phantom://" en apps/web/src (verificado, FASE 0 §9.3)
  Y el mensaje de ayuda de conexión guía la operación con "auction-connect-hint" en "/subastas" o el equivalente en las demás vistas
  Cuando el usuario completa la compra de una noche en "/catalogo" (o la puja en "/subastas") y firma en la app móvil
  Entonces la dApp muestra en pantalla cada fase de la firma igual que en escritorio: petición de firma, espera y "tx-confirmed" con el recibo minado en 31337
  Y si la app móvil del mercado no fuera automatizable desde tienda oficial, el escenario corre @modo:simulada y, sin app instalable, se marca BLOCKED por dependencia — nunca FAIL

  Ejemplos: apps móviles vía WalletConnect (la dApp no discrimina: conector genérico)
    | app-movil      |
    | trust-movil    |
    | phantom-movil  |
    | rabby-movil    |
    | metamask-movil |

@REQ-WALLET-13 @plataforma:desktop @navegador:chromium @wallet:escritorio-o-headless,proyecto-dapp,metamask @prioridad:media @modo:real|simulada
Esquema del Escenario: Cartera de escritorio por inyección EIP-1193: ciclo completo en la dApp
  Dado que el entorno de escritorio inyecta en la página de la dApp el proveedor EIP-1193 <proveedor>
  Cuando el usuario conecta la cartera, cambia a la red 31337, firma una transacción de compra y firma el resguardo EIP-712
  Entonces la dApp la trata como cartera completa e indistinguible del caso extensión: "wallet-connected", cambio de red efectivo, "tx-confirmed" y resguardo emitido
  Y si el proveedor no expusiera "eth_chainId" o rechazara los parámetros EIP-1559, la dApp muestra su error propio ("switch-network-error", "tx-reverted") en lugar de quedar en silencio

  # Limitación declarada: el proyecto NO tiene cartera propia ni build de escritorio del mercado
  # descargable para la batería ⇒ la vía de escritorio es la inyección EIP-1193 (simulada o la
  # cartera headless del proyecto, que es real por construcción). Trust y Phantom no ofrecen build
  # de escritorio aplicable ⇒ N/A aquí (cubiertos en extension-chrome, módulo 01, y vía WC en REQ-11/12).
  Ejemplos: proveedores de escritorio del entorno de pruebas
    | proveedor                                                        | modo     |
    | cartera headless del proyecto (apps/web/scripts/e2e-wallet-buy.mjs)| real    |
    | MetaMask de escritorio lanzada con apps/web/scripts/launch-metamask.mjs | real |
    | inyección EIP-1193 simulada genérica del catálogo del mercado      | simulada |
