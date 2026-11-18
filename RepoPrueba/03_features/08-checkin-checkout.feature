# FASE 2 (QA Web3, parte B) · Módulo 08: CHECK-IN (RESGUARDO EIP-712 + QR + CANJE) Y CHECK-OUT
# Requisitos cubiertos: REQ-WALLET-35 (resguardo emitido y canjeado — no cubierto en la parte A,
# que solo trazó 33/34/36) + REQ-WALLET-43 (NUEVO, apéndice «REQ-WALLET parte B» de
# 02_requisitos_ears.md: check-out como cierre de estancia off-chain sin firma de cartera del huésped).
# La mecánica de la FIRMA EIP-712 del resguardo (nonce, dominio, TTL, rechazo 4001) NO se duplica:
# vive en 04-firmas.feature (REQ-WALLET-33/34, parte A).
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md UC-08, UC-09, UC-14, UC-15.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/components/my-nights/useTicket.ts:117-118 (GET /api/qr/<tokenId> con cabeceras x-wallet-address/
#     x-signature/x-nonce/x-expires-at) y testids ticket-issue-<id>, ticket-qr-<id>, ticket-jws-<id>,
#     ticket-download-<id>, ticket-open-<id>, ticket-error-<id> (verificados por grep)
#   - apps/web/src/app/checkin/page.tsx:41-58 (decodifica claims sin verificar firma; checkin-qr, checkin-jws,
#     checkin-open-qr, checkin-open-recovery)
#   - apps/web/src/app/api/reception/checkin/route.ts:52-94 (validación EIP-712 servidor: titularidad ownerOf,
#     nonce de un solo uso, vigencia ⇒ 401; ancla on-chain markCheckedIn firmado por la hot-wallet RECEPTION
#     server-side, serializado singleton)
#   - packages/contracts/src/HotelNights.sol:248-260 (markCheckedIn RECEPTION_ROLE ⇒ emit CheckedIn :259; irreversible)
#   - apps/web/src/app/api/reception/checkout/route.ts:21-27,60-98 (POST /api/reception/checkout con RECEPTION_ROLE;
#     idempotente por tokenId; 409 sin check-in registrado; cancelación/asiento de cargos por daños)
#   - apps/web/src/components/recepcion/* (checkout-token, checkout-notes, checkout-open-charge, checkout-open-confirm,
#     checkout-confirm, checkout-success, checkout-error, charges-list, damage-charge-form, damage-claims-panel —
#     testids verificados por grep)
#   - apps/web/src/components/guest/GuestChargeView.tsx:82-102 (guest-damage-charge: cargos en FIAT —
#     currency/cents, NO en ETH: el check-out no mueve fondos de cartera)
#
# Variantes por cartera y plataforma: el resguardo es interacción de cartera del huésped (variantes por
# wallet); el check-in de recepción y el check-out firman con HOT-WALLETS server-side (RECEPTION /
# relayer de anclaje) — NO con la cartera del navegador ⇒ etiqueta @wallet:recepcion-hot-server-side y
# variantes por wallet del huésped N/A por diseño. android vía WalletConnect subsumido en REQ-WALLET-12.
# FASE 5 requiere aprobación en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Check-in con resguardo firmado y check-out de la estancia en la dApp Marina del Sol
  Como huésped titular de una noche y como operador de recepción
  quiero emitir y presentar un resguardo firmado (EIP-712 + QR) y cerrar la estancia al partir
  para consumir la noche de forma verificable sin que el hotel pueda revenderla.

Antecedentes: Entorno común Anvil 31337 y noche del titular
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que la cartera del huésped está conectada en la red correcta 31337
  Y que la dirección conectada es titular on-chain ("ownerOf") de la noche <tokenId> con "isCheckedIn(tokenId)" = false
  Y que el operador de recepción tiene sesión back-office con rol RECEPTION_ROLE (TOTP en el login del panel)

@REQ-WALLET-35 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,trust,phantom,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Resguardo emitido con la firma del titular, presentado y canjeado con anclaje on-chain
  Dado que el huésped conectado con la cartera <wallet> ve su noche <tokenId> en "/mis-noches"
  Cuando el huésped pulsa "ticket-issue-<tokenId>" y firma el EIP-712 "TicketAuthorization" (mecánica completa trazada en REQ-WALLET-33, 04-firmas.feature)
  Entonces la respuesta 200 de "GET /api/qr/<tokenId>" muestra "ticket-qr-<tokenId>", "ticket-jws-<tokenId>" y "ticket-download-<tokenId>"
  Y "ticket-open-<tokenId>" abre "/checkin#ticket=<JWS>" donde se pintan "checkin-qr" y "checkin-jws" decodificando los claims sin verificar la firma en el cliente (app/checkin/page.tsx:41-58)
  Cuando recepción canjea el resguardo vía "POST /api/reception/checkin" con el JWS
  Entonces la API valida firma EIP-712, titularidad "ownerOf", nonce de un solo uso y vigencia, registra la estancia y ancla "markCheckedIn(tokenId)" firmado por la hot-wallet de recepción server-side (route.ts:52-94)
  Y recepción ve "checkin-success-banner" en "/recepcion"
  Y on-chain se emite "CheckedIn(tokenId, by, timestamp)" (HotelNights.sol:259) y "isCheckedIn(tokenId)" pasa a true
  Y la noche queda irreversiblemente consumida: desaparece de "/reventa" y un intento de "list"/"buyResale" revierte con "NightNotResellable"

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
  # android: la emisión del resguardo desde móvil va por WalletConnect; subsumida en REQ-WALLET-12
  # (03-walletconnect.feature) y en la variante desktop del presente esquema — N/A como variante propia.

@REQ-WALLET-35 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Resguardo válido canjeado dos veces no repite el check-in (nonce de un solo uso)
  Dado que un resguardo válido del token <tokenId> ya fue canjeado con éxito (estancia registrada y ancla on-chain)
  Cuando recepción vuelve a canjear el MISMO resguardo (o la misma firma con el mismo nonce) vía "POST /api/reception/checkin"
  Entonces la API responde con error y la recepción muestra "checkin-error-banner" sin registrar una segunda estancia
  Y el anclaje "markCheckedIn" no se repite y el estado "isCheckedIn" no cambia
  # Variante HTTP: respuesta 4xx/409/401 según implementación — se fija en FASE 5 con el cuerpo real
  # de la respuesta como oráculo (lib/ticket-ownership.ts:62-150).

@REQ-WALLET-35 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:baja @modo:simulada
Escenario: Envío del resguardo por correo y pase móvil (variantes opcionales con dependencias)
  Dado que el huésped tiene el resguardo del token <tokenId> emitido
  Cuando el huésped solicita el envío del resguardo por correo ("POST /api/qr/[tokenId]/send-email")
  Entonces la validación aplicada es la misma del resguardo web (firma, titularidad, nonce, vigencia)
  Y si el proveedor de correo (SMTP) no está configurado, el escenario se marca BLOCKED por dependencia — nunca FAIL
  Y el pase móvil ("GET /api/wallet/pass/[tokenId]") requiere certificados APPLE/GOOGLE configurados; sin ellos, BLOCKED por dependencia
  # El resguardo web (QR + JWS) es el camino primario probado: las variantes correo/pase son OPT.

@REQ-WALLET-43 @plataforma:desktop @navegador:chrome @wallet:recepcion-hot-server-side @prioridad:media @modo:real
Escenario: Check-out con notas y cargos: cierre off-chain sin ninguna firma de cartera del huésped
  Dado que la noche <tokenId> tiene su check-in registrado (estancia activa en recepción) y "isCheckedIn(tokenId)" = true
  Y que el huésped NO firma ni aprueba nada: la cartera del huésped no interviene en el check-out (N/A firma de cartera del huésped)
  Cuando el operador de recepción introduce "checkout-token", añade "checkout-notes" y, si procede, "checkout-open-charge" con "charge-concept" y "charge-amount" en "damage-charge-form"
  Y pulsa "checkout-confirm"
  Entonces la dApp llama a "POST /api/reception/checkout" con sesión RECEPTION_ROLE y responde 200 con el checkout registrado (route.ts:60-98)
  Y recepción ve "checkout-success" y la lista "charges-list" refleja los cargos asentados
  Y on-chain NO se emite ninguna transacción del huésped (el check-out es estado off-chain; la noche ya consumida nunca es quemable, HotelNights.sol:344)
  Y el huésped ve sus cargos pendientes en "guest-damage-charge" expresados en FIAT (moneda y céntimos), no en ETH (GuestChargeView.tsx:82-102)

@REQ-WALLET-43 @plataforma:desktop @navegador:chrome @wallet:recepcion-hot-server-side @prioridad:media @modo:real
Esquema del Escenario: Check-out inválido o sin check-in previo se rechaza con motivo visible
  Dado que el operador de recepción intenta cerrar la estancia del token <tokenId> en la situación <situacion>
  Cuando pulsa "checkout-confirm"
  Entonces la API responde con el código <http> y el motivo <motivo> (route.ts:60-77)
  Y la recepción muestra "checkout-error" (o "checkout-empty" si no hay estancia que listar) sin asentar el cierre
  Y el estado de la estancia no cambia y se permite corregir y reintentar

  Ejemplos: validaciones de POST /api/reception/checkout
    | situacion                                        | http | motivo                                      |
    | estancia sin check-in registrado                 | 409  | sin check-in                                |
    | tokenId vacío o inválido                         | 400  | Falta el tokenId de la estancia             |
    | operador sin rol de recepción                    | 403  | rol insuficiente (reception-role-denied)    |
  # cargos por daños que exceden el tope (3× tarifa) exigen aprobación de DEFAULT_ADMIN (.env.example § F6):
  # regla de negocio de recepción — se traza en el módulo de recepción si la batería la incluye; no es
  # interacción de cartera y NO se duplica aquí.
