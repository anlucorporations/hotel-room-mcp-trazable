# FASE 2 (QA Web3, parte B) · Módulo 05: COMPRA PRIMARIA DE NOCHES TOKENIZADAS
# Requisitos cubiertos: REQ-WALLET-22, REQ-WALLET-24, REQ-WALLET-25 (Bloque E) + REQ-WALLET-41 (NUEVO,
# apéndice «REQ-WALLET parte B» de 02_requisitos_ears.md: rechazo del usuario en la firma de una
# transacción de negocio). El saldo insuficiente y los fees viven en 11-saldo-y-gas.feature
# (REQ-WALLET-23 y REQ-WALLET-40): NO se duplican aquí.
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md UC-04, §5, §6.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/components/buy/BuyButton.tsx:118-130 (buy-button-<tokenId> deshabilitado sin cartera /
#     saldo insuficiente / ocupado), :141-162 (insufficient-balance + FaucetButton embebido)
#   - apps/web/src/components/buy/BuyButton.tsx:196-211 (review-verifying, review-verify-failed,
#     review-night-sold, review-pick-another, review-verify-retry, review-reverify-error),
#     :239-245 (buy-tx-error con reviewErrorKey: rechazo 4001 ⇒ «buyError.rejected»), :274-280 (buy-failure-reason)
#   - apps/web/src/components/buy/PurchaseReviewDetails.tsx:20,29,34,39,42 (review-room, review-date,
#     review-amount, review-token, review-contract con el destino canónico)
#   - apps/web/src/components/buy/useBuyNight.ts:52-58 (envío byte a byte del calldata pre-verificado;
#     destino fijado DENTRO del firmante a contractAddress — D-07), :60-77 (classifyBuyOutcome + retryReceipt D5)
#   - apps/web/src/components/buy/buyOutcome.ts:44-60 (reverts reconocidos: NightNotAvailable, NightExpired,
#     IncorrectPayment, EnforcedPause, EthTransferFailed), :73-81 (buyErrorMessage: «rejected» ⇒ buyError.rejected),
#     :84-101 (classifyReceiptError: «reverted» vs «unverifiable»)
#   - apps/web/src/components/buy/TxModal.tsx:63-71,257 (tx-review, tx-pending, tx-confirmed, tx-reverted,
#     tx-unverifiable, tx-pending-receipt; pendingNote conserva la reserva al cerrar el modal)
#   - apps/web/src/components/tx/txError.ts:12-28 (classifyTxError: UserRejectedRequestError / code 4001 ⇒ «rejected»)
#   - packages/contracts/src/HotelNights.sol:174-204 (buy: guards + emit Sale(SaleType.PRIMARY) :193), :570-572 (tokenId = room·1e8 + AAAAMMDD)
#   - apps/web/src/config/chain.ts (contractAddress 0xC28A41F67436047D26bEa3C167eEd56A9cA80866; sin explorador ⇒ recibo degradado a hash, :108-112)
#
# Variantes por cartera (regla de la batería):
#   - extension-chrome: @modo:real SOLO MetaMask y Rabby (automatizables desde tienda oficial);
#     Trust y Phantom ⇒ @modo:simulada con registro de limitación.
#   - desktop: el proyecto NO tiene cartera propia de escritorio ⇒ la «cartera del proyecto» es la dApp
#     con la inyección EIP-1193 headless (apps/web/scripts/e2e-wallet-buy.mjs) ⇒ @modo:real de construcción.
#   - android: Chrome móvil no soporta extensiones ⇒ la compra en móvil va por WalletConnect y está
#     SUBSUMIDA en REQ-WALLET-12 (03-walletconnect.feature). Las variantes android+extensión son N/A.
#   - FASE 5 (ejecución) requiere aprobación explícita en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Compra primaria de noches tokenizadas en la dApp Marina del Sol
  Como huésped con cartera EVM
  quiero comprar una noche DISPONIBLE en venta primaria revisando y firmando una transacción verificada
  para recibir mi NFT HotelNights en Anvil 31337 sin firmar contra ningún contrato distinto del canónico.

Antecedentes: Entorno común Anvil 31337 y dApp del proyecto
  Dado que la dApp del proyecto (apps/web) está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que la cartera está conectada en la red correcta 31337 (sin el aviso "wrong-network")
  Y que el contrato HotelNights vigente es 0xC28A41F67436047D26bEa3C167eEd56A9cA80866 (bloque 112677, packages/shared/deployments/31337.json)
  Y que el catálogo "/catalogo" lista noches DISPONIBLE dentro de la ventana de 90 días (CATALOG_WINDOW_DAYS, packages/shared/src/constants.ts:49)

@REQ-WALLET-22 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,trust,phantom,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Compra primaria completa con calldata pre-verificado y destino canónico (D-07)
  Dado que el usuario conectado con la cartera <wallet> en <plataforma> ve la noche <tokenId> en "/catalogo" con "night-card-<tokenId>"
  Cuando el usuario pulsa "buy-button-<tokenId>"
  Entonces el modal de revisión muestra "review-room", "review-date", "review-amount", "review-token" y "review-contract"
  Y "review-verifying" contrasta el calldata decodificado contra el precio on-chain antes de habilitar la firma
  Y mientras la verificación falla se ofrece "review-verify-retry" sin pedir ninguna firma
  Cuando el usuario pulsa "confirm-sign" y aprueba la transacción en la cartera
  Entonces la dApp firma EXACTAMENTE el calldata pre-verificado con destino el contrato canónico 0xC28A41F67436047D26bEa3C167eEd56A9cA80866 (D-07; useBuyNight.ts:52-58)
  Y el modal muestra "tx-pending" durante la minería y "tx-confirmed" con el recibo cuando el receipt acredita el evento "Transfer" del <tokenId> hacia la dirección conectada
  Y el evento "Sale" se emite con "SaleType.PRIMARY" y vendedor = treasury (HotelNights.sol:193)
  Y el atajo "receipt-my-nights" lleva a "/mis-noches" donde aparece "my-night-<tokenId>" (titularidad leída on-chain con "ownerOf")
  Y la noche desaparece del catálogo primario "/catalogo" tras la venta
  Y si el destino firmado difiriera del contrato canónico (marketplace legacy), el hallazgo se registra como violación de D-07 con el "to" del eth_sendTransaction capturado como evidencia

  Ejemplos: extension-chrome, modo real
    | wallet   | plataforma      | tokenId   |
    | metamask | extension-chrome| generada  |
    | rabby    | extension-chrome| generada  |
  Ejemplos: extension-chrome, modo simulada (limitación de automatización registrada) [SUPUESTO rdns]
    | wallet   | plataforma      | tokenId   |
    | trust    | extension-chrome| generada  |
    | phantom  | extension-chrome| generada  |
  Ejemplos: desktop con inyección EIP-1193 del proyecto (objetivo primario), modo real
    | wallet        | plataforma | tokenId   |
    | proyecto-dapp | desktop    | generada  |
  # android+extension: N/A — Chrome móvil no soporta extensiones; la compra en Android va por
  # WalletConnect y está cubierta por REQ-WALLET-12 (03-walletconnect.feature), nunca duplicada aquí.

@REQ-WALLET-22 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Cierre del modal durante «Minando» no pierde la reserva de la compra
  Dado que la compra se firmó y el modal muestra "tx-pending" con la nota de reserva ("pendingNote", TxModal.tsx:55-61)
  Cuando el usuario cierra el modal con "tx-close" mientras la transacción se mina
  Y la transacción se confirma en la cadena
  Entonces la reserva no se pierde: al revisar "/mis-noches" la noche aparece como propia del comprador ("ownerOf")
  Y la dApp no vuelve a pedir la firma de la misma compra

@REQ-WALLET-22 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:baja @modo:real
Escenario: Recibo sin explorador configurado degrada a hash acortado con copia
  Dado que el build no define "NEXT_PUBLIC_BLOCK_EXPLORER_URL" (config/chain.ts:74-77,108-112)
  Cuando la compra llega a "tx-confirmed"
  Entonces el recibo muestra el hash de la transacción acortado con la acción de copiar "receipt-copy" y "receipt-hash"
  Y no se ofrece un enlace de explorador roto ni un 404
  # DONDE haya explorador configurado, el recibo enlaza con "receipt-explorer" — variante N/A en el
  # entorno de Anvil sin explorador.

@REQ-WALLET-24 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,proyecto-dapp @prioridad:alta @modo:real
Esquema del Escenario: Revert del contrato en la compra se muestra con su motivo legible y estado reintenable
  Dado que el usuario conectado con la cartera <wallet> inició la compra de la noche <tokenId> en la situación <situacion>
  Cuando la transacción se mina y el contrato revierte con el error <revert>
  Entonces el modal muestra "tx-reverted" con "buy-failure-reason" conteniendo el motivo <revert> (buyOutcome.ts:44-60)
  Y el estado pre-transacción se mantiene para reintentar la compra sin recargar la página
  Y ningún estado de la UI presenta el revert como éxito ni como error genérico sin motivo; si lo hiciera, el hallazgo se registra como defecto de "classifyBuyOutcome"

  Ejemplos: causas de revert observables en HotelNights.sol:174-204
    | situacion                                      | revert                                    | tokenId   |
    | noche ya vendida por otro comprador            | NightNotAvailable                         | generada  |
    | contrato en pausa (PAUSER activa la pausa)     | Pausable: EnforcedPause                   | generada  |
  # IncorrectPayment(price, sent): NO es alcanzable desde la UI (la dApp envía el importe exacto
  # pre-verificado, useBuyNight.ts:52-58); se ejercita a nivel contrato con @modo:simulada en
  # 11-saldo-y-gas/06-reventa según aplique. Ver variante de reventa en 06-reventa.feature.

@REQ-WALLET-24 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,proyecto-dapp @prioridad:alta @modo:real
Esquema del Escenario: Noche vendida a otro entre la revisión y la firma se detecta sin llegar a firmar
  Dado que el usuario conectado con la cartera <wallet> abrió la revisión de la compra de la noche <tokenId>
  Y que otro comprador compra la misma noche on-chain antes de que se firme
  Cuando la dApp re-verifica el estado "soldOnce" de la noche
  Entonces el modal muestra "review-night-sold" con el aviso de noche ya vendida (BuyButton.tsx:229-238)
  Y se ofrece "review-pick-another" hacia "/catalogo" y NINGÚN diálogo de firma de la cartera
  Y si la dApp pidiera la firma de una compra que el contrato rechazaría, el hallazgo se registra como defecto

  Ejemplos:
    | wallet        |
    | metamask      |
    | proyecto-dapp |

@REQ-WALLET-25 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Recibo ilegible (D5) — relectura del mismo hash sin volver a firmar
  Dado que una compra se difundió y puede estar minada, pero la lectura del recibo falla (corte del RPC)
  Cuando la dApp clasifica el fallo de lectura (classifyReceiptError, buyOutcome.ts:84-101)
  Entonces el modal muestra el estado propio "tx-unverifiable" y NO lo presenta como "tx-reverted"
  Y ofrece la acción "receipt-recheck" (y "tx-retry") que re-lee el recibo de la MISMA transacción (mismo hash) sin pedir una segunda firma
  Y tras la relectura el estado resuelve a "tx-confirmed" o a "tx-reverted" según el receipt real
  Y si el «reintento» produjera una NUEVA transacción en lugar de re-leer el recibo, el hallazgo se registra como defecto grave (doble gasto potencial)

@REQ-WALLET-41 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,trust,phantom,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Rechazo del usuario en la firma de la compra (4001) se clasifica «rejected» y es reintenable
  Dado que el usuario conectado con la cartera <wallet> está en la fase de revisión de la compra de la noche <tokenId> con "confirm-sign" habilitado
  Cuando el usuario rechaza la petición de firma de transacción en la cartera (código EIP-1193 4001)
  Entonces ninguna transacción se difunde a la red y ningún ETH se mueve
  Y el modal vuelve a la fase de revisión mostrando "buy-tx-error" con la clave «rejected» (txError.ts:12-28; BuyButton.tsx:239-245) y la nota «nada se cobra hasta firmar»
  Y la dApp distingue «conexión/firma no aprobada por el usuario» de «fallo técnico» y de «revert del contrato»
  Y el usuario puede reintentar la firma inmediatamente sin recargar la página
  Y si el rechazo se presentara como éxito, como revert del contrato o como fallo técnico genérico, el hallazgo se registra como defecto de clasificación

  Ejemplos: extension-chrome, modo real
    | wallet   | tokenId   |
    | metamask | generada  |
    | rabby    | generada  |
  Ejemplos: extension-chrome, modo simulada (limitación registrada)
    | wallet   | tokenId   |
    | trust    | generada  |
    | phantom  | generada  |
  Ejemplos: desktop con inyección EIP-1193 del proyecto, modo real
    | wallet        | tokenId   |
    | proyecto-dapp | generada  |
