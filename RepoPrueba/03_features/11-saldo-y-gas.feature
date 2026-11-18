# FASE 2 (QA Web3, parte B) · Módulo 11: SALDO INSUFICIENTE, RECHAZO DE TX POR FONDOS Y GAS EN ANVIL (baseFee 0)
# Requisitos cubiertos: REQ-WALLET-23 (saldo insuficiente antes de firmar), REQ-WALLET-40 (Bloque I,
# fees EIP-1559 válidos sobre Anvil baseFee 0) + REQ-WALLET-41 (rechazo de firma, apéndice «REQ-WALLET
# parte B»: variante en que LA PROPIA CARTERA bloquea la firma por estimación de fondos/fee).
# El faucet se trazó en FASE 1 (REQ-WALLET-37/38) y aquí solo se usa como vía de RECUPERACIÓN
# [OPT] del REQ-WALLET-23 — no se duplican sus escenarios.
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md UC-04, §6, §3.2.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/components/buy/BuyButton.tsx:141-162 (insufficient-balance con detalle faltante/hay/necesita
#     y FaucetButton embebido cuando hay faucet configurado; buy-button deshabilitado si insufficientBalance)
#   - apps/web/src/components/buy/useBuyNight.ts + verifiedTxRequest.ts (fees: el wagmi/viem construye EIP-1559;
#     packages/shared/src/constants.ts:19-23 — baseFee 0 en Anvil exige fees explícitos o gasPrice ≥ 1000 wei)
#   - apps/web/src/components/buy/buyOutcome.ts:73-81 (buyErrorMessage: rechazo ⇒ buyError.rejected)
#   - apps/web/src/components/tx/txError.ts:12-28 (UserRejectedRequestError / code 4001 ⇒ «rejected»)
#   - apps/web/src/components/wallet/FaucetButton.tsx + packages/contracts/src/Faucet.sol:45-70 (dispense()
#     30 ETH, cooldown 86 400 s, umbral 150 ETH; testids faucet/faucet-dispense/faucet-status)
#   - Cuentas de prueba: mnemonic determinista Anvil (10 cuentas, ~10.000 ETH tras el reset 2026-11-17,
#     cuentas_anvil.md); saldo insuficiente se PREPARA drenando una cuenta huésped (4-9) — nunca se
#     presupone una cuenta sin fondos.
#   - anvil_setBalance como herramienta de preparación/restauración del entorno (nunca sobre mainnet).
#
# Variantes por cartera y plataforma: idénticas a la parte A. La variante «cartera del mercado bloquea
# la firma por fondos» solo es reproducible con proveedor simulado (inyección EIP-1193) o con las
# carteras reales que estiman saldo antes de abrir el diálogo (MetaMask lo hace) ⇒ mixto real|simulada.
# FASE 5 requiere aprobación en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Saldos y parámetros de gas en la dApp Marina del Sol sobre Anvil baseFee 0
  Como huésped con cartera EVM
  quiero que la dApp me avise antes de firmar una compra sin saldo y que mis transacciones se minen siempre
  para no perder intentos de firma ni quedarme con reservas a medias en Anvil 31337.

Antecedentes: Entorno común Anvil 31337 con baseFee 0
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69) con "baseFeePerGas" = 0
  Y que la cartera está conectada en la red correcta 31337
  Y que el precio de la noche <tokenId> es <precio> y el balance de la cuenta conectada es <saldo>
  Y que el saldo del entorno se prepara con transferencias reales de las cuentas del mnemonic determinista (o "anvil_setBalance" como herramienta de restauración)

@REQ-WALLET-23 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real
Esquema del Escenario: Saldo insuficiente se avisa antes de pedir la firma y no difunde ninguna transacción
  Dado que la cuenta conectada con la cartera <wallet> tiene un balance < saldo de la noche (cuenta drenada para la prueba)
  Cuando el usuario visita la ficha de la noche <tokenId> en "/catalogo" o en "/reventa"
  Entonces el bloque "insufficient-balance" es visible con el detalle del faltante (missing/have/need, BuyButton.tsx:141-162)
  Y "buy-button-<tokenId>" está deshabilitado (disabled + aria-disabled) y no abre el modal de revisión
  Y NINGUNA petición de firma de transacción llega a la cartera y ningún ETH se mueve
  Y si el aviso se mostrara con saldo suficiente (falso positivo por saldo desactualizado), el hallazgo se registra como defecto

  Ejemplos: cuentas drenadas por cartera
    | wallet        | saldo      | precio      |
    | metamask      | 0.001 ETH  | 0.05 ETH    |
    | rabby         | 0.001 ETH  | 0.05 ETH    |
    | proyecto-dapp | 0.001 ETH  | 0.05 ETH    |
  # trust/phantom: el aviso es UI de la dApp (no depende de la cartera); la variante ya está cubierta
  # por las carteras automatizables — N/A para trust/phantom por no añadir cobertura nueva.

@REQ-WALLET-23 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Recuperación del saldo con el faucet embebido y reintento de la compra en la misma sesión
  Dado que el build inyecta "NEXT_PUBLIC_FAUCET_ADDRESS" (0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476)
  Y que la cuenta conectada tiene saldo insuficiente y el aviso "insufficient-balance" visible
  Cuando el usuario usa el "FaucetButton" embebido en el aviso (faucet-dispense) y firma "dispense()" en la cartera
  Entonces la dirección recibe 30 ETH del contrato Faucet (delta de balance observable) y "faucet-status" lo refleja
  Y al recargarse el saldo, "buy-button-<tokenId>" se habilita y la compra se completa conforme al módulo 05 (REQ-WALLET-22)
  Y si la dirección tuviera el cooldown activo (< 86 400 s), el revert "FaucetCooldownActive" aparece en "faucet-status" y la compra queda esperando otra vía de fondeo
  # N/A si el build objetivo no inyecta la dirección del faucet (REQ-WALLET-38): el botón no existe y
  # la recuperación de saldo queda por "anvil_setBalance" del entorno de pruebas.

@REQ-WALLET-41 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: La propia cartera bloquea la firma por fondos o fee insuficientes y la dApp no queda colgada
  Dado que el usuario fuerza el camino sin aviso previo (p. ej. el saldo cambia entre la revisión y la firma, o una cartera simulada <wallet> rechaza la firma por "insufficient funds")
  Cuando la cartera bloquea o rechaza la firma de la compra (sin difundir transacción)
  Entonces la dApp clasifica el rechazo y muestra "buy-tx-error" en la fase de revisión con la clave «rejected» (txError.ts:12-28; BuyButton.tsx:239-245)
  Y el estado queda reintenable tras reponer el saldo, sin recargar y sin datos corruptos en la UI
  Y si la dApp quedara atrapada en «Minando» o presentara el bloqueo de la cartera como un revert del contrato, el hallazgo se registra como defecto de clasificación

  Ejemplos:
    | wallet        | modo      |
    | metamask      | real      |
    | proyecto-dapp | simulada  |
  # MetaMask estima fondos antes de abrir el diálogo (real); el resto de carteras se ejercita con
  # proveedor simulado EIP-1193 (simulada). La misma clasificación aplica a puja/listado/mint
  # (classifyAdminTxError «rejected», adminTxError.ts:33-44) — trazados en sus módulos 07/06/10.

@REQ-WALLET-40 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp @prioridad:media @modo:real
Esquema del Escenario: Transacciones de negocio firmadas y minadas con fees EIP-1559 sobre baseFee 0
  Dado que la cartera <wallet> está conectada en 31337 con baseFeePerGas = 0
  Cuando el usuario firma cualquier transacción de negocio: <operacion> (compra, reventa, puja, listado, claim, mint admin)
  Entonces la tx difunde con parámetros de fee compatibles con Anvil: "maxFeePerGas"/"maxPriorityFeePerGas" explícitos o "gasPrice" ≥ 1000 wei (packages/shared/src/constants.ts:19-23)
  Y la transacción se mina en el bloque siguiente y el recibo acredita "status = 1" con el evento esperado de la operación
  Y NINGÚN flujo de usuario falla por fee inválida ni queda la tx no minable en la cola
  Y si una cartera rechazara los parámetros de fee, la batería registra la incompatibilidad como LIMITACIÓN de esa cartera (no como fallo del negocio) con el estado de error de la operación como oráculo

  Ejemplos: operaciones con firma de cartera
    | wallet        | operacion                        | evento esperado   |
    | metamask      | compra primaria (buy)            | Sale(PRIMARY)     |
    | metamask      | listado de reventa (list)        | Listed            |
    | rabby         | puja (bid con valor)             | BidPlaced         |
    | rabby         | cobro pendiente (claim)          | — (saldo)         |
    | proyecto-dapp | compra secundaria (buyResale)    | Sale(SECONDARY) + RoyaltyPaid |
    | proyecto-dapp | mint admin (mint con MINTER)     | Mint              |

@REQ-WALLET-40 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:baja @modo:simulada
Escenario: Cartera simulada con rechazo de EIP-1559 degrada con su error propio (limitación registrada)
  Dado que la batería inyecta un proveedor EIP-1193 simulado que rechaza peticiones con maxFeePerGas/maxPriorityFeePerGas (solo legado)
  Cuando el usuario intenta la compra de la noche <tokenId>
  Entonces el error de la operación se muestra en su estado propio ("buy-tx-error"/"tx-reverted", según el punto de fallo) sin quedar la UI en silencio ni en estado intermedio permanente
  Y la batería marca la limitación de la cartera con la petición RPC rechazada como evidencia y no la imputa al negocio
  # Este escenario es la contraparte [NOD] del REQ-WALLET-13 (escritorio, parte A) aplicada al negocio.

@REQ-WALLET-23 @plataforma:android @navegador:chrome-movil @wallet:walletconnect @prioridad:media @modo:simulada
Escenario: Compra en Android con saldo insuficiente vía WalletConnect — subsumida, sin variante de extensión
  Dado que la cartera móvil se empareja con la dApp por WalletConnect (projectId inyectado en el build; REQ-WALLET-10/12)
  Y que la cuenta emparejada tiene balance menor que el precio de la noche <tokenId>
  Cuando el usuario intenta comprar en "/catalogo" desde Android
  Entonces la dApp muestra el mismo aviso "insufficient-balance" con el faltante y no pide firma por WC
  Y la señalización de las fases de firma/tx (si se llegara a firmar tras reponer saldo) es idéntica a la de escritorio conforme a REQ-WALLET-12
  Y si el build no inyecta el projectId de WalletConnect, el escenario queda BLOCKED por dependencia — nunca FAIL
  # N/A android+extension (metamask/rabby/trust/phantom como extensión): Chrome móvil no soporta
  # extensiones — la interacción móvil va SIEMPRE por WalletConnect/deep-link del proveedor del
  # conector (no hay deep-links artesanales en apps/web, FASE 0 §9.3).
