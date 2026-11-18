# FASE 2 (QA Web3, parte A) · Módulo 01: CONEXIÓN, DESCONEXIÓN Y CAMBIO DE CUENTA DE CARTERA
# Requisitos cubiertos: REQ-WALLET-01…09 (Bloque A) + REQ-WALLET-19, REQ-WALLET-21 (Bloque D).
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/lib/wallet-connectors.ts:75 (injected con shimDisconnect + descubrimiento EIP-6963)
#   - apps/web/src/lib/wallet-connectors.ts:97,103-109,119-127 (METAMASK_RDNS, isMetaMaskConnector, pickPreferredConnector)
#   - apps/web/src/lib/wallet-connectors.ts:100,136-141 (DECLARED_IDS, visibleWalletConnectors: oculta "injected" si hay descubiertas)
#   - apps/web/src/components/wallet/WalletChooser.tsx:27-46 (wallet-chooser, wallet-option-<connector.id>, icono/nombre anunciados)
#   - apps/web/src/components/wallet/useOnboarding.ts:49-56 (invalidación de consultas por identidad dirección:cadena)
#   - apps/web/src/components/wallet/useOnboarding.ts:58-67 (mounted: el SERVIDOR siempre renderiza «desconectado»)
#   - apps/web/src/components/wallet/useOnboarding.ts:86-95,119 (connect por conector elegido, disconnect)
#   - apps/web/src/components/wallet/WalletBar.tsx:28-49 (no-wallet, conectar), :76-84 (wallet-connected abreviada)
#
# Limitaciones de plataforma declaradas:
#   - extension-chrome: @modo:real SOLO con MetaMask y Rabby (automatizables desde tienda oficial).
#     Trust y Phantom tienen extensión Chromium, pero su automatización desde tienda no está garantizada
#     ⇒ @modo:simulada con registro de limitación.
#   - desktop: el proyecto NO tiene app/extensión de cartera propia y no hay build de escritorio del
#     mercado descargable para la batería ⇒ inyección EIP-1193 simulada / cartera headless de E2E
#     (apps/web/scripts/e2e-wallet-buy.mjs) ⇒ @modo:simulada salvo la headless (real por construcción).
#   - android: Chrome móvil no soporta extensiones ⇒ vía WalletConnect (módulo 03-walletconnect.feature).
#   - Los rdns de Rabby (io.rabby), Trust y Phantom son los canónicos del mercado [SUPUESTO: no constan
#     en el código; el código solo fija io.metamask en wallet-connectors.ts:97].
#   - FASE 5 (ejecución en navegadores/emuladores) requiere aprobación explícita en
#     RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Conexión, desconexión y cambio de cuenta de cartera en la dApp Marina del Sol
  Como huésped con cartera EVM
  quiero conectar, desconectar y cambiar de cuenta dentro de la dApp del proyecto (objetivo primario)
  para operar mis noches tokenizadas en Anvil (chainId 31337) sin mezclar datos entre carteras.

Antecedentes: Entorno común Anvil 31337 y dApp del proyecto
  Dado que la dApp del proyecto (apps/web) está desplegada en el entorno de pruebas contra la cadena Anvil 31337 (0x7a69)
  Y que la página de inicio ha terminado de cargar con la hidratación estabilizada
  Y que el RPC de la cadena responde (Anvil global vía proxy público o Anvil local de la misma cadena 31337)

@REQ-WALLET-01 @plataforma:extension-chrome @navegador:chrome @wallet:metamask,rabby,trust,phantom @prioridad:alta @modo:real|simulada
Esquema del Escenario: Descubrimiento EIP-6963: cada cartera anunciada aparece como opción independiente
  Dado que el navegador Chrome tiene instalada la cartera <wallet>, que se anuncia por EIP-6963 con rdns <rdns>
  Y que hay al menos otra cartera anunciada para comprobar el listado plural
  Cuando el usuario abre el menú de cartera con "wallet-menu-button"
  Entonces el selector "wallet-chooser" lista la opción "wallet-option-<rdns>" con el nombre y el icono que anuncia la propia cartera
  Y ninguna otra opción del selector representa a <wallet> (sin entradas repetidas)
  Y ambas carteras anunciadas aparecen como opciones distintas

  Ejemplos: carteras automatizables desde tienda oficial — modo real
    | wallet   | rdns        |
    | metamask | io.metamask |
    | rabby    | io.rabby    |

  # trust y phantom se integran por el mecanismo genérico EIP-6963 (no hay código específico por
  # cartera en apps/web; FASE 0 §7). Su automatización no está garantizada ⇒ modo simulada + limitación.
  Ejemplos: carteras Chromium sin automatización garantizada — modo simulada
    | wallet   | rdns                |
    | trust    | com.trustwallet.app |
    | phantom  | app.phantom         |

@REQ-WALLET-02 @plataforma:extension-chrome @navegador:chrome @wallet:metamask,rabby @prioridad:media @modo:real
Escenario: El conector "injected" declarado se oculta cuando hay carteras descubiertas por EIP-6963
  Dado que Chrome tiene MetaMask y Rabby anunciadas por EIP-6963
  Cuando el usuario abre el menú de cartera con "wallet-menu-button"
  Entonces el selector "wallet-chooser" NO contiene ninguna opción con id "wallet-option-injected"
  Y sí contiene "wallet-option-io.metamask" y la opción de Rabby descubierta
  Y si el selector mostrara dos entradas para la misma cartera (una por EIP-6963 y otra "injected"), el hallazgo se registra como defecto con evidencia del "wallet-chooser"

@REQ-WALLET-03 @plataforma:todas @navegador:chromium @wallet:proyecto-dapp,injected-headless @prioridad:alta @modo:real
Escenario: Respaldo "injected" (EIP-1193 clásico) con la cartera headless del proyecto
  Dado que el navegador Chromium no anuncia ninguna cartera por EIP-6963
  Y que "window.ethereum" está presente por la inyección EIP-1193 del entorno de pruebas (cartera headless de apps/web/scripts/e2e-wallet-buy.mjs)
  Cuando el usuario abre el menú de cartera con "wallet-menu-button"
  Entonces el selector "wallet-chooser" muestra la opción "wallet-option-injected" como única
  Cuando el usuario elige "wallet-option-injected"
  Entonces la barra de cartera muestra "wallet-connected" con la dirección abreviada de la cuenta headless
  Y mientras la conexión esté en curso, la UI refleja el estado "isConnecting" y no admite un segundo "connect()" simultáneo

@REQ-WALLET-04 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,trust,phantom,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Conexión explícita con la cartera elegida muestra la dirección abreviada
  Dado que el entorno <plataforma> ofrece la cartera <wallet> al selector de la dApp
  Y que el usuario aún no está conectado (estado "no-wallet" o botón conectar visible)
  Cuando el usuario abre "wallet-menu-button", elige "wallet-option-<id>" y aprueba el diálogo de conexión de la cartera
  Entonces la barra de cartera muestra "wallet-connected" con la dirección abreviada de la cuenta conectada
  Y el estado previo "no-wallet" desaparece
  Y mientras el diálogo de permiso esté abierto sin respuesta, la UI se mantiene en estado «conectando» sin declarar la conexión
  Y si el usuario cerrara el diálogo sin aprobar, la dApp permanece desconectada sin artefactos de estado parcial y permite reintentar de inmediato

  Ejemplos: desktop con inyección EIP-1193 del proyecto (objetivo primario, modo real)
    | plataforma | wallet        | id       |
    | desktop    | proyecto-dapp | injected |
  Ejemplos: extension-chrome, modo real
    | plataforma      | wallet   | id          |
    | extension-chrome| metamask | io.metamask |
    | extension-chrome| rabby    | io.rabby    |
  Ejemplos: extension-chrome, modo simulada (limitación de automatización registrada) [SUPUESTO rdns]
    | plataforma      | wallet   | id                  |
    | extension-chrome| trust    | com.trustwallet.app |
    | extension-chrome| phantom  | app.phantom         |

@REQ-WALLET-05 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp @prioridad:media @modo:real|simulada
Esquema del Escenario: Botón «Conectar» sin elegir cartera usa el conector preferido (MetaMask primero)
  Dado que el entorno <entorno> presenta el conjunto de conectores <entorno>
  Cuando el usuario pulsa el botón conectar de la barra de cartera sin abrir el selector
  Entonces la dApp conecta con el conector preferido y el diálogo abierto es el de la cartera <wallet-abierta>
  Y no se abre el diálogo de ninguna otra cartera
  Y si el conector abierto no fuera el preferido del orden MetaMask → "injected" → primero de la lista, el hallazgo se registra como defecto de "pickPreferredConnector" (wallet-connectors.ts:119-127)

  Ejemplos: orden de preferencia verificado en wallet-connectors.ts:122-126
    | entorno                                             | wallet-abierta |
    | MetaMask y Rabby instaladas (extension-chrome)      | metamask       |
    | solo inyección EIP-1193 headless (desktop)          | proyecto-dapp  |

@REQ-WALLET-06 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Rechazo de la conexión (4001) deja la dApp desconectada y reintenable
  Dado que el usuario inició la conexión con la cartera <wallet> en <plataforma>
  Y que el diálogo de permiso de la cartera está abierto
  Cuando el usuario rechaza el diálogo de conexión (código EIP-1193 4001)
  Entonces la dApp permanece desconectada mostrando "no-wallet" o el botón conectar
  Y la UI no queda atrapada en «conectando» de forma permanente ni conserva datos de otra cartera
  Y el usuario puede reintentar la conexión inmediatamente sin recargar la página
  Y el estado visible distingue «conexión no aprobada por el usuario» de «fallo técnico»

  Ejemplos: extension-chrome, modo real
    | plataforma      | wallet   |
    | extension-chrome| metamask |
    | extension-chrome| rabby    |
  Ejemplos: desktop con inyección del proyecto, modo real
    | plataforma | wallet        |
    | desktop    | proyecto-dapp |

@REQ-WALLET-07 @plataforma:todas @navegador:chromium @wallet:ninguna @prioridad:alta @modo:real
Escenario: Navegador sin cartera: estado no-wallet y acciones de negocio deshabilitadas
  Dado que el navegador no tiene extensiones de cartera, ni "window.ethereum", ni carteras anunciadas por EIP-6963
  Y que la dApp está abierta en "/catalogo"
  Cuando la página termina de hidratarse
  Entonces la barra de cartera muestra "no-wallet" con la guía de instalación
  Y las acciones que exigen cartera (comprar noche, pujar, emitir resguardo) están deshabilitadas, o su clic termina en el aviso «Conecta tu cartera…» y nunca en un error en blanco
  Y la única acción ofrecida por la barra de cartera es conectar
  Y si alguna acción de escritura se mostrara activa sin cartera, el hallazgo se registra como defecto
  # android sin app de cartera: el camino es WalletConnect (03-walletconnect.feature); si el build no
  # inyecta projectId, el escenario androide queda BLOCKED por dependencia, nunca FAIL.

@REQ-WALLET-08 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Desconexión desde la dApp y no reconexión automática al recargar
  Dado que el usuario está conectado en <plataforma> con la cartera <wallet>
  Y que "/mis-noches" muestra los datos de la dirección conectada
  Cuando el usuario pulsa «Desconectar» en el menú de cartera
  Entonces la dApp ejecuta "disconnect()" y muestra el estado desconectado "wallet-disconnected"
  Y las pantallas de negocio (compra, reventa, subastas, resguardo) dejan de mostrar los datos de la cartera anterior
  Cuando el usuario recarga la página
  Entonces la dApp vuelve al estado desconectado sin reconectar sola (shimDisconnect, wallet-connectors.ts:75)
  Y si tras recargar la dApp volviera a mostrarse conectada sin aprobación del usuario, el hallazgo se registra como defecto del "shimDisconnect"

  Ejemplos: extension-chrome, modo real
    | plataforma      | wallet   |
    | extension-chrome| metamask |
    | extension-chrome| rabby    |
  Ejemplos: desktop con inyección del proyecto, modo real
    | plataforma | wallet        |
    | desktop    | proyecto-dapp |

@REQ-WALLET-09 @plataforma:todas @navegador:chromium @wallet:metamask,proyecto-dapp @prioridad:media @modo:real|simulada
Esquema del Escenario: Hidratación SSR sin parpadeos ni falsa conexión
  Dado que el usuario tiene la cartera <wallet> ya conectada de una sesión previa
  Cuando se solicita la página al servidor y se inspecciona el HTML inicial (view-source)
  Entonces el HTML del servidor muestra siempre el estado «desconectado»
  Y el primer render del cliente coincide con ese HTML sin error de hidratación en la consola
  Y tras montar el cliente aparece el estado real de la cartera
  Y si la consola registrara errores de hidratación al cargar con cartera ya conectada, el hallazgo se registra como defecto RNF con el volcado de consola como oráculo

  Ejemplos: extension-chrome, modo real
    | plataforma      | wallet   |
    | extension-chrome| metamask |
  Ejemplos: desktop con inyección del proyecto, modo real
    | plataforma | wallet        |
    | desktop    | proyecto-dapp |

@REQ-WALLET-19 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Cambio de cuenta externo (accountsChanged) actualiza identidad e invalida consultas
  Dado que el usuario está conectado en "/mis-noches" con la cuenta A de la cartera <wallet>
  Y que la cuenta A posee una noche propia y la cuenta B tiene inventario distinto
  Cuando el usuario cambia de cuenta dentro de la cartera y esta emite el evento "accountsChanged" con la cuenta B
  Entonces la cabecera muestra la nueva dirección abreviada de la cuenta B sin recargar la página
  Y las consultas de datos (saldo, noches, catálogo) se invalidan y se re-leen bajo la nueva identidad dirección:cadena (useOnboarding.ts:49-56)
  Y "/mis-noches" muestra exactamente las noches cuyo "ownerOf" es la cuenta B, sin datos de la cuenta A
  Y si tras el cambio se mostrara una noche de la cuenta anterior (propietario distinto en "ownerOf"), el hallazgo se registra como defecto grave de higiene de estado
  Y si la cartera emitiera "accountsChanged" con lista vacía (bloqueo/desconexión), la dApp pasa a estado desconectado sin datos residuales

  Ejemplos: extension-chrome, modo real
    | plataforma      | wallet   |
    | extension-chrome| metamask |
    | extension-chrome| rabby    |
  Ejemplos: desktop con inyección del proyecto, modo real
    | plataforma | wallet        |
    | desktop    | proyecto-dapp |

@REQ-WALLET-21 @plataforma:todas @navegador:chromium @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Los datos de /mis-noches y /reventa son siempre del titular conectado
  Dado que la cuenta A posee la noche <tokenId-a> y la cuenta B no posee noches
  Cuando el usuario conecta la cartera <wallet> con la cuenta A
  Entonces "/mis-noches" lista exactamente "my-night-<tokenId-a>" con titularidad derivada de la lectura on-chain "ownerOf"
  Cuando el usuario cambia a la cuenta B
  Entonces "/mis-noches" muestra el estado vacío "empty-mis-noches" con la CTA "explore-nights"
  Y "/reventa" no muestra ningún listado de la cuenta A
  Y si una respuesta llegara correspondiente a la cuenta anterior tras el cambio, el dato cruzado se registra FAIL (la invalidación del REQ-WALLET-19 debe descartarla)

  Ejemplos: extension-chrome, modo real
    | wallet   |
    | metamask |
    | rabby    |
  Ejemplos: desktop con inyección del proyecto, modo real
    | wallet        |
    | proyecto-dapp |
