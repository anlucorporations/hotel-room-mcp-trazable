# FASE 2 (QA Web3, parte B) · Módulo 06: REVENTA — PUBLICAR EN MERCADO SECUNDARIO Y COMPRA CON ROYALTY
# Requisitos cubiertos: REQ-WALLET-26 (listar en reventa), REQ-WALLET-27 (compra secundaria con
# royalty ERC-2981), REQ-WALLET-28 (cobro pull payment «claim» — Bloque E). Sin requisitos nuevos:
# el royalty y el pull payment ya están en FASE 1.
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md UC-05, UC-06, §3.2.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/components/my-nights/MyNightCard.tsx (my-night-<id>, list-price-<id>, list-<id>,
#     unlist-<id>, relist-<id>, cancel-relist-<id>, list-error-<id>, list-tx-error-<id> — testids dinámicos verificados por grep)
#   - apps/web/src/components/my-nights/MyResales.tsx:156 (claim-panel cuando pendingWei ≠ 0), :26-27 (query bajo isConnected && !isWrongNetwork)
#   - apps/web/src/components/my-nights/ClaimPanel.tsx:31,42 (claim-panel, claim con importe pendiente formateado)
#   - apps/web/src/components/resale/ResaleMarketClient.tsx:21-27,92-101 (resale-grid, resale-count, resale-empty,
#     resale-back-catalog; reutiliza NightCard/BuyButton — MISMO punto de verdad de revisión y firma que primaria,
#     el calldata cambia a buyResale)
#   - packages/contracts/src/HotelNights.sol:264-291 (list: owner == msg.sender, soldOnce, sin check-in,
#     precio ≥ minListingPrice 0,01 ETH, no caducada; emit Listed :278), :291-317 (buyResale: listado activo,
#     importe exacto, royalty por royaltyInfo ERC-2981, _credit a vendedor y a receptor, emit Sale(SECONDARY) :311
#     y emit RoyaltyPaid :312), :518-526,581-585 (royaltyInfo: 500 bps simple/doble, 1000 bps suite)
#   - apps/web/src/components/my-nights/resaleErrorMessage.ts (motivos legibles NotListed / IncorrectPayment / NightNotResellable / NightExpired)
#
# Regla de royalty para la batería: el 10 % (1000 bps) corresponde a SUITE; simple/doble son 5 % (500 bps)
# (constants.ts:36-42). La venta secundaria reparte ≈90 %/10 % al vendedor vía pull payment; la venta
# PRIMARIA nunca paga royalty (100 % a tesorería, HotelNights.sol:174-204).
#
# Variantes por cartera y plataforma: idénticas a la parte A (extension-chrome real MetaMask/Rabby,
# simulada Trust/Phantom; desktop con inyección EIP-1193 del proyecto ⇒ modo real de construcción;
# android vía WalletConnect subsumido en REQ-WALLET-12). FASE 5 requiere aprobación en
# RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Reventa de noches tokenizadas en la dApp Marina del Sol
  Como titular de una noche comprada y como comprador del mercado secundario
  quiero publicar mi noche en reventa y comprar noches de otros titulares
  para circular noches entre huéspedes con el royalty del hotel repartido por el contrato (ERC-2981).

Antecedentes: Entorno común Anvil 31337 y noche en poder del cliente
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que la cartera está conectada en la red correcta 31337
  Y que la dirección conectada es titular on-chain ("ownerOf") de una noche <tokenId> con "soldOnce" = true en estado EN_PODER_CLIENTE
  Y que el suelo de reventa vigente es "minListingPrice" (0,01 ETH inicial, HotelNights.sol:70-72)

@REQ-WALLET-26 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,trust,phantom,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Publicar mi noche en reventa con precio sobre el suelo
  Dado que el titular conectado con la cartera <wallet> ve "my-night-<tokenId>" en "/mis-noches"
  Cuando el titular introduce un precio ≥ 0,01 ETH en "list-price-<tokenId>" y pulsa "list-<tokenId>"
  Y aprueba la firma de "list(tokenId, price)" en la cartera
  Entonces la transacción se mina y el contrato emite "Listed(tokenId, seller, price)" (HotelNights.sol:278)
  Y tras la confirmación la noche aparece en "/reventa" dentro de "resale-grid" con "resale-count" incrementado
  Y "/mis-noches/mis-reventas" la lista como publicada ("resales-published")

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

@REQ-WALLET-26 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Cancelar, relistar y cancelar el relistado del mismo listado
  Dado que la noche <tokenId> de la cartera conectada tiene un listado activo en "/reventa"
  Cuando el titular pulsa "unlist-<tokenId>" y firma "unlist(tokenId)" en la cartera
  Entonces el contrato emite "Unlisted(tokenId)" (HotelNights.sol:287) y la noche desaparece de "resale-grid"
  Cuando el titular pulsa "relist-<tokenId>" (o "cancel-relist-<tokenId>" para anular el relistado pendiente) y firma
  Entonces el listado vuelve a estar activo con el mismo precio y la noche reaparece en "resale-grid"
  Y solo la cartera dueña ("ownerOf") puede ejecutar estas acciones

@REQ-WALLET-26 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:alta @modo:real
Esquema del Escenario: Intento de listado inválido muestra el motivo del revert en la tarjeta
  Dado que el titular conectado intenta listar la noche <tokenId> en la situación <situacion>
  Cuando la transacción revierte con el error <revert>
  Entonces el motivo legible aparece en "list-error-<tokenId>" o en "list-tx-error-<tokenId>" (resaleErrorMessage.ts)
  Y la noche NO aparece en "resale-grid" ni queda listada on-chain
  Y si el error se presentara como listado exitoso, el hallazgo se registra como defecto

  Ejemplos: causas verificables en HotelNights.sol:264-291
    | situacion                                                     | revert                      | tokenId   |
    | precio 0,005 ETH por debajo del suelo de reventa              | PriceBelowMinimum           | generada  |
    | noche nunca vendida (soldOnce = false, inventario del hotel)  | NightNotResellable          | generada  |
    | noche con check-in anclado (isCheckedIn = true)               | NightNotResellable          | generada  |
    | noche con fecha anterior a hoy (caducada)                     | NightExpired                | generada  |
  # NotOwner: no alcanzable desde la UI (solo la cartera dueña ve "list-<tokenId>" en /mis-noches);
  # se verifica a nivel contrato con @modo:simulada si la batería lo necesita.

@REQ-WALLET-27 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,trust,phantom,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Compra secundaria con royalty ERC-2981 y acreditación pull al vendedor
  Dado que la noche <tokenId> de tipo <tipo-habitacion> tiene un listado activo con precio <precio> en "/reventa" ("resale-grid")
  Y que la cartera conectada del COMPRADOR es <wallet>
  Cuando el comprador pulsa "buy-button-<tokenId>" en "/reventa"
  Y la revisión ("review-amount") muestra el importe exacto del listado y "confirm-sign" se habilita tras "review-verifying"
  Y el comprador firma "buyResale(tokenId)" con el valor <precio> y la transacción se mina
  Entonces el contrato emite "Sale(tokenId, seller, buyer, price, SECONDARY)" y "RoyaltyPaid(tokenId, treasury, royalty)" (HotelNights.sol:311-312)
  Y el royalty equivale al <royalty-bps> bps del tipo de habitación: 1000 bps (10 %) para suite, 500 bps (5 %) para simple/doble, calculado por la fuente única "royaltyInfo" (HotelNights.sol:581-585)
  Y el vendedor recibe ≈ 90 % a su saldo pendiente "_pending" (pull payment, no transferencia directa)
  Y el NFT cambia de dueño: "ownerOf(<tokenId>)" = dirección del comprador
  Y la noche desaparece de "resale-grid" y aparece como propia del comprador en "/mis-noches" ("my-night-<tokenId>")
  Y si la venta secundaria pagara un royalty distinto del configurado por tipo, el hallazgo se registra como defecto (saldos del reparto en el receipt como oráculo)

  Ejemplos: reparto por tipo de habitación (10 % = suite; 5 % = simple/doble)
    | tipo-habitacion | precio      | royalty-bps | wallet        | tokenId   |
    | suite           | 0.05 ETH    | 1000        | metamask      | generada  |
    | suite           | 0.05 ETH    | 1000        | proyecto-dapp | generada  |
    | doble           | 0.03 ETH    | 500         | metamask      | generada  |

@REQ-WALLET-27 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:simulada
Escenario: Importe distinto del listado revierte con IncorrectPayment (no alcanzable desde la UI)
  Dado que la batería usa una cartera simulada EIP-1193 de escritorio que permite alterar el "value" del eth_sendTransaction
  Y que la noche <tokenId> tiene un listado activo con precio <precio>
  Cuando el comprador firma "buyResale" con un valor distinto de <precio>
  Entonces el contrato revierte con "IncorrectPayment(listing.price, sent)" (HotelNights.sol:299)
  Y NO hay transferencia de NFT ni acreditación de fondos ("_pending" sin cambios)
  Y la dApp muestra el motivo legible en el estado de error del modal de compra
  # N/A desde la UI real: el botón de compra envía el importe exacto pre-verificado (D-07); la
  # manipulación del value solo es observable con proveedor simulado o llamada RPC directa.

@REQ-WALLET-27 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Compra de una reventa cuyo listado quedó obsoleto (check-in o caducidad posteriores)
  Dado que la noche <tokenId> tiene un listado activo visible en "/reventa"
  Y que después de listarse la noche sufrió <situacion> (check-in anclado o fecha pasada)
  Cuando el comprador conectado firma "buyResale" desde la ficha de "/reventa"
  Entonces el contrato revierte con <revert> (NightNotResellable para check-in, NightExpired para caducidad; HotelNights.sol:293-299)
  Y el motivo legible se muestra en el estado de error del modal sin dejar la noche vendida ni los fondos movidos

  Ejemplos:
    | situacion                        | revert             | tokenId   |
    | anclaje de check-in del titular  | NightNotResellable | generada  |
    | fecha de la noche ya pasada      | NightExpired       | generada  |
  # N/A: listar una noche caducada ya está bloqueado en "list" (HotelNights.sol:282), por lo que este
  # estado solo se alcanza si la noche caduca CON el listado activo — se prepara en FASE 5 con una
  # noche de fecha próxima al cierre del catálogo.

@REQ-WALLET-28 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,trust,phantom,proyecto-dapp @prioridad:media @modo:real|simulada
Esquema del Escenario: Cobro del importe pendiente de reventa con «claim» (pull payment ADR-15)
  Dado que el vendedor conectado con la cartera <wallet> tiene saldo pendiente > 0 tras una venta secundaria (o subasta liquidada a su favor)
  Cuando "/mis-noches" muestra "claim-panel" con el importe pendiente formateado (MyNights.tsx:112; ClaimPanel.tsx:31)
  Y el vendedor pulsa "claim" y firma "claim()" en la cartera
  Entonces la transacción se mina y el importe "_pending" completo de la dirección se transfiere a su saldo (delta de balance observable en la cartera)
  Y el panel desaparece al refrescar el saldo pendiente (0)
  Y si se reclamara sin saldo pendiente, el contrato revierte con "NoFunds" y el mensaje se muestra sin corromper el estado del panel

  Ejemplos: extension-chrome, modo real
    | wallet   |
    | metamask |
    | rabby    |
  Ejemplos: extension-chrome, modo simulada (limitación registrada)
    | wallet   |
    | trust    |
    | phantom  |
  Ejemplos: desktop con inyección EIP-1193 del proyecto, modo real
    | wallet        |
    | proyecto-dapp |
