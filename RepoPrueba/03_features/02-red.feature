# FASE 2 (QA Web3, parte A) · Módulo 02: RED 31337 — CORRECTA, EQUIVOCADA, AÑADIR Y CHAINCHANGED EXTERNO
# Requisitos cubiertos: REQ-WALLET-14…18 (Bloque C) + REQ-WALLET-20 (chainChanged externo, Bloque D).
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md §6.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/lib/wallet-chain.ts:49,55-78 (ensureWalletChain: eth_chainId → wallet_switchEthereumChain →
#     4902 ⇒ wallet_addEthereumChain con chainParamsFor → wallet_switchEthereumChain de reintento; nunca lanza;
#     desenlace already|switched|added|rejected|failed; el 4001 NUNCA se confunde con 4902, :39,68)
#   - apps/web/src/components/wallet/useOnboarding.ts:67,99-118 (isWrongNetwork, switchToAppChain, fallback wagmi)
#   - apps/web/src/components/wallet/switchChainError.ts (classifySwitchChainError: chainNotAdded|rejected|failed)
#   - apps/web/src/components/wallet/WalletBar.tsx:52-74 (wrong-network + botón + switch-network-error)
#   - apps/web/src/config/chain.ts:87-106 (activeChain 31337 «Anvil Hotel Marina del Sol», RPC proxy, ETH, 18 dec)
#
# Limitaciones de plataforma declaradas:
#   - extension-chrome: modo real con MetaMask y Rabby; Trust/Phantom ⇒ simulada (limitación registrada).
#   - desktop: inyección EIP-1193 del proyecto (cartera headless) ⇒ modo real de construcción; el resto simulada.
#   - WalletConnect no expone proveedor EIP-1193 ⇒ el cambio de red va por el fallback "switchChain" de wagmi
#     (useOnboarding.ts:103-109); requiere projectId en el build; sin él, filas WC ⇒ BLOCKED por dependencia.
#   - FASE 5 requiere aprobación en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Red del proyecto 31337 en la cartera de la dApp Marina del Sol
  Como huésped u operador con cartera conectada
  quiero que la dApp detecte, avise y repare la red de la cartera hacia Anvil 31337 (0x7a69)
  para que el negocio de noches tokenizadas solo opere contra la cadena del proyecto.

Antecedentes: Entorno común Anvil 31337 y dApp del proyecto
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que la red del proyecto está registrada en la cartera como «Anvil Hotel Marina del Sol» (RPC del proxy público o Anvil local de la misma cadena)
  Y que el RPC de la cadena responde

@REQ-WALLET-14 @plataforma:todas @navegador:chromium @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Cartera en la red correcta 31337: sin avisos y con el negocio habilitado
  Dado que la cartera <wallet> está conectada con la red activa 31337 (0x7a69)
  Cuando el usuario navega a "/catalogo" y a "/mis-noches"
  Entonces no aparece el banner "wrong-network" en ninguna vista
  Y el estado "canPurchase" es verdadero: las acciones de compra, puja, listado y resguardo están habilitadas
  Y las lecturas de datos leen del RPC del proyecto (Anvil de la cadena 31337)
  Y la comparación de red se hace siempre contra el chainId 31337 (useOnboarding.ts:67), nunca contra otra cadena ni contra la URL del RPC

  Ejemplos: extension-chrome, modo real
    | wallet   |
    | metamask |
    | rabby    |
  Ejemplos: desktop con inyección del proyecto, modo real
    | wallet        |
    | proyecto-dapp |

@REQ-WALLET-15 @plataforma:todas @navegador:chromium @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Cartera conectada en una red equivocada: banner wrong-network y negocio bloqueado
  Dado que la cartera <wallet> está conectada con una red distinta de 31337 (p. ej. Sepolia 11155111)
  Cuando el usuario navega a "/catalogo" o a "/mis-noches"
  Entonces la barra de cartera muestra el aviso "wrong-network" con el botón de cambiar red (WalletBar.tsx:52-64)
  Y las transacciones de negocio (compra, puja, listado, resguardo) permanecen deshabilitadas
  Y "/mis-noches" oculta la operativa de negocio mientras la red sea incorrecta
  Y si alguna pantalla mostrara datos operables en red incorrecta, el hallazgo se registra como defecto

  Ejemplos: extension-chrome, modo real
    | wallet   |
    | metamask |
    | rabby    |
  Ejemplos: desktop con inyección del proyecto, modo real
    | wallet        |
    | proyecto-dapp |

@REQ-WALLET-16 @plataforma:todas @navegador:chromium @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Cambio de red del proyecto con alta automática según el estado de la cartera
  Dado que la cartera <wallet> está conectada en <estado-inicial>
  Cuando el usuario pulsa el botón de cambiar red del aviso "wrong-network"
  Entonces la dApp consulta "eth_chainId" y resuelve el cambio con el desenlace <desenlace> de "ensureWalletChain" sin lanzar excepción al llamante
  Y la secuencia RPC observable en el proveedor es <flujo-rpc>
  Y el aviso "wrong-network" desaparece y la cartera queda en 31337 (0x7a69)

  # Oráculo técnico de la tabla: lib/wallet-chain.ts:55-78.
  # Parámetros de alta esperados (chainParamsFor + config/chain.ts:87-106): chainId 0x7a69,
  # nombre «Anvil Hotel Marina del Sol», RPC del proxy del proyecto, símbolo ETH, 18 decimales.
  Ejemplos: estados de ensureWalletChain
    | wallet    | estado-inicial                       | desenlace | flujo-rpc                                                                                                              |
    | metamask  | la cartera ya está en 31337          | already   | solo eth_chainId; sin diálogo alguno                                                                                   |
    | metamask  | en otra red que la cartera ya conoce | switched  | wallet_switchEthereumChain directo con éxito                                                                            |
    | rabby     | en otra red que la cartera NO conoce | added     | wallet_switchEthereumChain (fallo 4902) → wallet_addEthereumChain (parámetros del proyecto) → wallet_switchEthereumChain de reintento |
    | metamask  | en otra red que la cartera NO conoce | added     | wallet_switchEthereumChain (fallo 4902) → wallet_addEthereumChain (parámetros del proyecto) → wallet_switchEthereumChain de reintento |
  Ejemplos: desktop con inyección del proyecto (cartera headless), modo real
    | wallet        | estado-inicial                       | desenlace | flujo-rpc                                                                                                              |
    | proyecto-dapp | en otra red que la cartera NO conoce | added     | wallet_switchEthereumChain (fallo 4902) → wallet_addEthereumChain (parámetros del proyecto) → wallet_switchEthereumChain de reintento |

@REQ-WALLET-17 @plataforma:todas @navegador:chromium @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Rechazo del cambio de red (4001) clasificado como rejected sin bucle de diálogos
  Dado que la cartera <wallet> está conectada en una red distinta de 31337
  Cuando el usuario pulsa el botón de cambiar red y rechaza el diálogo de la cartera (4001 en "wallet_switchEthereumChain" o en "wallet_addEthereumChain")
  Entonces el error se clasifica como "rejected" y aparece "switch-network-error" con un mensaje accionable (switchChainError.ts)
  Y el aviso "wrong-network" persiste en la barra
  Y la dApp no reabre diálogos ni reintenta el cambio en bucle
  Y el rechazo 4001 no se confunde con 4902: nunca se activa la alta de la red como consecuencia del rechazo (wallet-chain.ts:39,68)

  Ejemplos: extension-chrome, modo real
    | wallet   |
    | metamask |
    | rabby    |
  Ejemplos: desktop con inyección del proyecto, modo real
    | wallet        |
    | proyecto-dapp |

@REQ-WALLET-18 @plataforma:todas @navegador:chromium @wallet:walletconnect,metamask,proyecto-dapp @prioridad:media @modo:real|simulada
Esquema del Escenario: Clasificación de fallos de cambio de red y fallback wagmi sin proveedor EIP-1193
  Dado que la cartera <wallet> está conectada con el conector <conector>
  Cuando se produce el fallo de cambio de red <fallo>
  Entonces la barra muestra "switch-network-error" con la clave de clasificación <clave>
  Y la clasificación recorre los "cause" anidados de wagmi/viem y toma exactamente uno de los valores chainNotAdded, rejected o failed

  # La fila de WalletConnect requiere NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID en el build; sin él, esa
  # fila queda BLOCKED por dependencia (nunca FAIL).
  Ejemplos: clasificación y fallback
    | wallet        | conector      | fallo                                                                        | clave          | modo     |
    | metamask      | injected      | error técnico distinto de 4001 y 4902 en el cambio                           | failed         | real     |
    | metamask      | injected      | cadena no añadida y alta de red no posible (chainNotAdded)                   | chainNotAdded  | real     |
    | proyecto-dapp | walletconnect | conector sin proveedor EIP-1193: fallback "switchChain" de wagmi con fallo técnico | failed    | simulada |

@REQ-WALLET-20 @plataforma:todas @navegador:chromium @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Cambio de red externo (chainChanged) re-evalúa el estado sin recargar la página
  Dado que el usuario está conectado con la cartera <wallet> y la página de la dApp abierta
  Cuando el usuario cambia la red manualmente desde la cartera <cambio> y la cartera emite el evento "chainChanged"
  Entonces la dApp re-evalúa "isWrongNetwork" contra 31337 y, al cambiar la identidad dirección:cadena, invalida las consultas sin recargar la página (useOnboarding.ts:49-56,67)
  Y la UI refleja el resultado <resultado> con datos re-montados del RPC de la cadena activa
  Y si la UI conservara datos del RPC de otra cadena o el banner desactualizado, el hallazgo se registra como defecto

  Ejemplos: extension-chrome, modo real
    | wallet   | cambio         | resultado                                                         |
    | metamask | hacia 31337    | el aviso "wrong-network" desaparece y las lecturas se re-montan    |
    | metamask | hacia otra red | aparece "wrong-network" sin recargar y el negocio queda bloqueado  |
    | rabby    | hacia 31337    | el aviso "wrong-network" desaparece y las lecturas se re-montan    |
  Ejemplos: desktop con inyección del proyecto, modo real
    | wallet        | cambio         | resultado                                                        |
    | proyecto-dapp | hacia 31337    | el aviso "wrong-network" desaparece y las lecturas se re-montan   |
