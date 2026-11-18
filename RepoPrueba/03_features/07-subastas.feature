# FASE 2 (QA Web3, parte B) · Módulo 07: SUBASTAS — PUJA, SUPERACIÓN (OUTBID) Y CIERRE/LIQUIDACIÓN
# Requisitos cubiertos: REQ-WALLET-29 (puja), REQ-WALLET-30 (retirada del pujador superado) — Bloque E —
# y REQ-WALLET-42 (NUEVO, apéndice «REQ-WALLET parte B» de 02_requisitos_ears.md: cierre y liquidación
# «settle» de la subasta; no existía requisito de negocio en FASE 1 para el settlement).
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md UC-07, §3.3.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/components/auctions/AuctionCard.tsx:80-110 (auction-card con data-phase; countdown en vivo
#     via livePhase/liveTimeLeft de lib/auction-view), :135-138 (auction-connect-hint si no hay cartera en fase OPEN),
#     :141-185 (auction-bid-input, auction-bid-invalid cuando bidValue < minNextBid, auction-bid-submit
#     deshabilitado si !bidValid o sin configuración), :186-196 (auction-withdraw cuando pendingWithdrawals > 0),
#     :198-222 (modal: auction-bid-review / auction-withdraw-review + auction-confirm-action; TxModal global
#     tx-review/tx-pending/tx-confirmed/tx-reverted; al confirmar hace router.refresh para releer on-chain)
#   - apps/web/src/components/auctions/useAuctionWrite.ts:15,45,70 (bid/settle/withdraw/createAuction/cancel;
#     settle EXISTE en el hook pero NO tiene llamador en la UI del huésped — verificado por grep)
#   - packages/contracts/src/NightAuction.sol:134-163 (bid: ≥ nextMinBid la 1ª, luego mejor puja +
#     max(5 %, 0,001 ETH); anti-sniping puja en últimos 5 min ⇒ endTime += 5 min; emit BidPlaced :162),
#     :166-185 (settle: sin rol explícito — cualquiera tras endTime; NothingToSettle/AuctionNotEnded/AuctionClosed;
#     acreditación _pending al vendedor; hotel.settleAuction; emit AuctionSettled :184), :188-211 (withdraw de
#     pendingWithdrawals, disponible incluso en pausa), :237 (pendingWithdrawals view)
#   - packages/contracts/src/HotelNights.sol:230 (settleAuction ⇒ emit Sale(..., SaleType.PRIMARY))
#   - scripts/e2e/pool/lib/auction.mjs:12-26 (liquidación de cierre del entorno E2E con la cartera admin;
#     NO existe botón de settle en /subastas ni en /admin/subastas — verificado)
#
# Limitaciones y N/A declarados:
#   - Liquidar (settle) desde la UI del HUÉSPED: N/A — la acción no existe en la interfaz; se ejecuta por
#     el operador/script (REQ-WALLET-42). No se presupondrá un botón inexistente.
#   - Pujar fuera de horario desde la UI: N/A — el formulario de puja solo se renderiza en fase OPEN
#     (AuctionCard.tsx:141); el caso se verifica a nivel contrato con @modo:simulada.
#   - android: la puja en móvil va por WalletConnect (REQ-WALLET-12, 03-walletconnect.feature);
#     variantes android+extensión ⇒ N/A.
#   - FASE 5 requiere aprobación en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Subastas inglesas de noches tokenizadas en la dApp Marina del Sol
  Como huésped pujador
  quiero pujar ETH por una noche subastada, ser avisado cuando me superen y retirar mi puja
  para ganar noches por el máximo precio que estoy dispuesto a pagar en Anvil 31337.

Antecedentes: Entorno común Anvil 31337 y subasta abierta
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que NightAuction vigente es 0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e (bloque 112785, packages/contracts/deployments/31337-auction.json)
  Y que "/subastas" lista la subasta abierta del token <tokenId> en "auctions-live" con "auction-card" y "auction-status"/"auction-phase" en fase OPEN

@REQ-WALLET-29 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,trust,phantom,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Puja válida con revisión previa y firma con valor ETH adjunto
  Dado que el pujador conectado con la cartera <wallet> ve la tarjeta de la subasta <tokenId> con "auction-min-bid" y "auction-current-bid"
  Cuando el pujador introduce una cantidad ≥ "auction-min-bid" en "auction-bid-input" y pulsa "auction-bid-submit"
  Entonces la revisión "auction-bid-review" muestra el importe exacto a firmar (ADR-11) y "auction-confirm-action" lo habilita
  Y al confirmar, la cartera recibe la petición de "bid(tokenId)" adjuntando ese valor ETH exacto
  Y la transacción se mina y el contrato emite "BidPlaced(tokenId, pujador, valor, endTime)" (NightAuction.sol:162)
  Y tras el "router.refresh" la tarjeta actualiza "auction-current-bid" con la nueva puja y "auction-min-bid" recalculado (mejor puja + max(5 %, 0,001 ETH))
  Y el saldo ETH adjunto queda escrowed en NightAuction (disminuye el balance de la cartera)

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
  # android+extension: N/A — la puja en móvil va por WalletConnect y está cubierta por REQ-WALLET-12.

@REQ-WALLET-29 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Puja inferior al mínimo se marca inválida en el cliente sin consumir ETH
  Dado que el pujador conectado ve la subasta <tokenId> en fase OPEN con "auction-min-bid" vigente
  Cuando el pujador introduce en "auction-bid-input" una cantidad menor que el mínimo vigente
  Entonces la tarjeta muestra "auction-bid-invalid" con el importe mínimo exigido (AuctionCard.tsx:168-174)
  Y "auction-bid-submit" queda deshabilitado y no se abre ninguna petición de firma
  Y ningún ETH se mueve y no se mina ninguna transacción
  # N/A a nivel UI por el guard del cliente; a nivel contrato, el revert equivalente se cubre con la
  # variante simulada del mismo requisito si la batería lo exige.

@REQ-WALLET-29 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:simulada
Escenario: Puja fuera de horario revierte con motivo legible (no alcanzable desde la UI)
  Dado que la subasta <tokenId> está en fase SCHEDULED (aún no empezada) o CLOSED (ya finalizada)
  Cuando una cartera simulada firma "bid(tokenId)" directamente contra NightAuction
  Entonces el contrato revierte con "AuctionNotStarted" o "AuctionEnded" según la fase
  Y la lista de pujas de la subasta queda íntegra y ningún saldo cambia
  # N/A desde la UI: el formulario de puja solo se renderiza en fase OPEN (AuctionCard.tsx:141);
  # este escenario verifica la regla del contrato por vía RPC/simulada.

@REQ-WALLET-29 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Anti-sniping — puja en los últimos 5 minutos desplaza el cierre visible en la cuenta atrás
  Dado que la subasta <tokenId> está en fase OPEN a menos de 5 minutos del cierre ("auction-countdown" en curso)
  Cuando el pujador conectado puja con éxito conforme al escenario de puja válida
  Entonces el contrato desplaza el cierre: endTime = momento de la puja + 5 minutos (NightAuction.sol:157-160)
  Y la cuenta atrás "auction-countdown" de la tarjeta refleja el nuevo cierre tras el refresco on-chain
  Y el desplazamiento es exactamente de 5 minutos y solo se aplica a pujas dentro de la ventana anti-sniping

@REQ-WALLET-30 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp @prioridad:media @modo:real
Esquema del Escenario: Pujador superado (outbid) retira su ETH de "pendingWithdrawals"
  Dado que la subasta <tokenId> tiene la puja vigente de la cuenta B (pujador ganador provisional)
  Y que la cuenta A del pujador superado conecta la cartera <wallet>
  Cuando la cuenta A pujó antes con un importe <importe> y fue superada por la cuenta B
  Entonces la tarjeta muestra para la cuenta A el botón "auction-withdraw" con su importe pendiente (AuctionCard.tsx:186-196, leído de "pendingWithdrawals")
  Y la revisión "auction-withdraw-review" muestra el importe exacto a recuperar
  Cuando la cuenta A confirma con "auction-confirm-action" y firma "withdraw()" en la cartera
  Entonces la transacción se mina y el importe <importe> íntegro vuelve al balance de la cuenta A (delta observable en la cartera)
  Y "pendingWithdrawals(cuenta A)" pasa a 0 y "auction-withdraw" desaparece tras el refresco
  Y la retirada sigue disponible aunque el contrato estuviera en pausa (withdraw no lleva whenNotPaused, NightAuction.sol:188)

  Ejemplos: extension-chrome, modo real
    | wallet   |
    | metamask |
    | rabby    |
  Ejemplos: desktop con inyección EIP-1193 del proyecto, modo real
    | wallet        |
    | proyecto-dapp |
  # trust/phantom: la variante del pujador superado es la misma mecánica de firma; por economía de la
  # batería se ejercita con las carteras automatizables; combinaciones trust/phantom quedan cubiertas
  # por la variante de puja (modo simulada) y no se repiten aquí (N/A por no añadir cobertura nueva).

@REQ-WALLET-42 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:proyecto-dapp,relayer-admin @prioridad:media @modo:real
Escenario: Cierre temporal y liquidación «settle»: sin acción del huésped y con NFT al ganador
  Dado que la subasta <tokenId> alcanza su endTime sin cancelación
  Cuando la fase visual se relee on-chain en "/subastas"
  Entonces "auction-status"/"auction-phase" muestran la fase CLOSED y la tarjeta ya no ofrece el formulario de puja
  Y NINGÚN botón de liquidar («settle») existe en la UI del huésped: la liquidación no se presupone y se marca N/A en la interfaz de huésped (AuctionCard.tsx no la ofrece)
  Cuando el operador del hotel (o el script del entorno) ejecuta "settle(tokenId)" con la cartera admin — cualquier cuenta puede liquidar tras el endTime, NightAuction.sol:166-185
  Entonces el contrato emite "AuctionSettled(tokenId, ganador, importe)" y llama a "HotelNights.settleAuction" que emite "Sale(tokenId, seller, ganador, importe, PRIMARY)" (HotelNights.sol:230)
  Y "ownerOf(<tokenId>)" pasa a ser la dirección del ganador y "/mis-noches" del ganador muestra "my-night-<tokenId>"
  Y el importe final queda acreditado como pendiente del vendedor (hotel) para su retirada (pull)
  Y un segundo intento de liquidación revierte con "AuctionClosed"; liquidar antes del endTime revierte con "AuctionNotEnded"; liquidar sin pujas revierte con "NothingToSettle"
  # trust/phantom/coinbase: la liquidación es una acción del operador/script, no una interacción de
  # huésped con la dApp — variantes por cartera N/A por diseño.
