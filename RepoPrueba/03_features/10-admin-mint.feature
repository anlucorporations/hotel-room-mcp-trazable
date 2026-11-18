# FASE 2 (QA Web3, parte B) · Módulo 10: MINT ADMIN (PANEL MANUAL) Y PUBLICACIÓN DE HABITACIÓN CON FIRMA DE CARTERA
# Requisitos cubiertos: REQ-WALLET-31 (Bloque E, mint manual con TOTP desde la cartera conectada) +
# REQ-WALLET-44 (NUEVO, apéndice «REQ-WALLET parte B» de 02_requisitos_ears.md: firma EIP-191 de la
# huella de publicación en /admin/habitacion/publicar; no existía requisito en FASE 1 para esa firma).
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md UC-18, §6.4.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/components/admin/useMintNight.ts:18-40 (writeContract mint(room, dateYYYYMMDD, priceWei,
#     metadataURI) DESDE LA CARTERA CONECTADA del navegador contra contractAddress)
#   - apps/web/src/components/admin/AdminMint.tsx (mint-open, mint-room, mint-date, mint-price, mint-batch-toggle,
#     mint-batch-count, mint-action, mfa-token-input, mfa-submit-btn, mfa-cancel-btn, mint-success, mint-error,
#     mint-tx-error, mint-paused, mint-pending-anchor, role-denied — testids verificados por grep)
#   - packages/contracts/src/HotelNights.sol:150-170 (mint: MINTER_ROLE · habitación registrada · fecha válida
#     y no pasada · precio > 0 · tokenId único; reverts RoomNotRegistered/PastDate/DuplicateNight/InvalidPrice;
#     emit Mint :169), :383-390 (whenNotPaused en mint)
#   - apps/web/src/app/api/admin/rooms/[id]/publish/route.ts:92-105 (GET prepara la HUELLA contentHash que el
#     administrador firma con su wallet), :130-139 (TOTP obligatorio confirmTotpCode ⇒ 403 MFA_REQUIRED / INVALID_MFA),
#     :178-228 (firma opcional signature/signerAddress/issuedAt verificada contra el MENSAJE LEGIBLE reconstruido
#     por el servidor ⇒ 422 INVALID_SIGNATURE si no corresponde o caducó > 5 min), :233-253 (MINT_ON_PUBLISH_ENABLED
#     ⇒ 202 PENDING_ONCHAIN y encola el registro+anclaje+minteo en el worker), :255-271 (sin flag ⇒ recordPublication
#     con PENDING_ANCHOR/txHash)
#   - apps/web/src/components/admin/rooms/RoomsAdmin.tsx:131 (useSignMessage), :500 (signMessageAsync del mensaje
#     de publicación) y testids room-publication-panel, room-publish-open, room-publish-confirm, room-publish-totp,
#     room-mint-window, room-detail-state, room-detail-release (verificados por grep)
#   - packages/contracts/src/HotelNights.sol:426,452 (RoomRegistered / RoomPublished — anclaje on-chain por el relayer F8/D-10)
#
# Distinción clave (REQ-WALLET-32 [UBI] aplicada aquí): el MINT MANUAL y la FIRMA DE LA HUELLA salen de
# la cartera del NAVEGADOR del operador (roles vigentes: cuenta 0 = DEFAULT_ADMIN+MINTER, cuenta 1 = MINTER,
# RepoTecnico/BaseOperaciones/cuentas_anvil.md); el MINT-ON-PUBLISH y el anclaje on-chain los firma el
# relayer server-side. Variantes por wallet: el operador usa la cuenta con rol de la cartera <wallet>.
# FASE 5 requiere aprobación en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Acuñación y publicación de noches por el operador con su cartera en la dApp Marina del Sol
  Como administrador con cartera con MINTER_ROLE
  quiero acuñar noches desde el panel con doble control TOTP y firmar la huella de publicación de la habitación
  para crear inventario trazable on-chain sin delegar la clave en nadie.

Antecedentes: Entorno común Anvil 31337 y sesión de administración
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que existe un operador de pruebas provisionado (usuario + contraseña + TOTP vía otpauth://, [SUPUESTO provision:admin])
  Y que la cartera conectada del operador ostenta los roles vigentes del despliegue (cuenta 0: DEFAULT_ADMIN + MINTER; cuenta 1: MINTER)
  Y que el hotel tiene habitaciones registradas con precios vigentes dentro de la ventana de minteo de 90 días

@REQ-WALLET-31 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,proyecto-dapp @prioridad:media @modo:real
Esquema del Escenario: Mint manual de una noche con re-confirmación TOTP y firma desde la cartera del operador
  Dado que el operador con la cartera <wallet> conectada está en el panel "/admin" con "mint-open" disponible
  Cuando el operador rellena "mint-room", "mint-date" y "mint-price" (y activa "mint-batch-toggle" con "mint-batch-count" para lote)
  Y confirma el doble control con "mfa-token-input" y "mfa-submit-btn"
  Y pulsa "mint-action" y aprueba la firma de "mint(...)" en la cartera
  Entonces la transacción sale de la CARTE CONECTADA del navegador (useMintNight.ts:18-40, writeContract contra contractAddress) y se mina en 31337
  Y el contrato emite "Mint(tokenId, room, dateYYYYMMDD, roomType, price)" (HotelNights.sol:169)
  Y el panel muestra "mint-success" cuando el recibo acredita el Mint
  Y la noche acuñada aparece en el catálogo "/catalogo" (ventana de 90 días) y el tokenId sigue la fórmula room·1e8 + AAAAMMDD (HotelNights.sol:89,162)

  Ejemplos: operadores con rol MINTER vigente
    | wallet        | plataforma      | modo  |
    | metamask      | extension-chrome| real  |
    | proyecto-dapp | desktop         | real  |
  # rabby: misma mecánica de firma admin; la batería la ejercita en los flujos de huésped y en el
  # mint manual si el entorno la tiene con la cuenta 0 importada — variante opcional, no se presupone
  # (N/A si no se dispone de la cuenta con rol en Rabby). trust/phantom: sin gestión de claves de
  # operador garantizada ⇒ N/A para firmar mint (no añade cobertura nueva).

@REQ-WALLET-31 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Mint sin rol MINTER en la cartera se rechaza sin crear la noche
  Dado que el operador usa una cartera conectada SIN "MINTER_ROLE" (p. ej. cuenta huésped 4-9)
  Cuando completa el flujo del mint con TOTP y confirma la firma
  Entonces la transacción revierte con el error de AccessControl y el panel lo muestra en "mint-tx-error" (o el guard de rol en "role-denied")
  Y NO se crea ninguna noche (sin evento "Mint") y el estado del panel queda reintenable
  # Cuenta sin rol: disponible en el mnemonic de prueba (cuentas 4-9 huéspedes, cuentas_anvil.md).

@REQ-WALLET-31 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Escenario: Mint bloqueado en pausa y con datos inválidos muestra su motivo sin firmar en vano
  Dado que el contrato está en pausa (PAUSER activa la pausa) o el operador introduce <entrada-invalida>
  Cuando el operador intenta el mint
  Entonces el panel muestra el bloqueo "mint-paused" (contrato en pausa) o la validación del formulario correspondiente antes de pedir firma
  Y si la transacción se mina y revierte, el motivo <revert> aparece en "mint-error"/"mint-tx-error" y ninguna noche se crea

  Ejemplos: validaciones de mint (HotelNights.sol:150-170)
    | entrada-invalida                      | revert                  |
    | habitación no registrada              | RoomNotRegistered       |
    | fecha pasada                          | PastDate                |
    | noche duplicada (misma room + fecha)  | DuplicateNight          |
    | precio 0                              | InvalidPrice            |

@REQ-WALLET-44 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,proyecto-dapp @prioridad:media @modo:real
Esquema del Escenario: Publicación de habitación con firma EIP-191 de la huella por la cartera del administrador
  Dado que el administrador con la cartera <wallet> conectada abre "/admin/habitacion/publicar" ("room-publication-panel")
  Y que la habitación <room> cumple los mínimos: descripción en español y al menos una foto (D-6/D-20/D-21)
  Cuando el administrador pulsa "room-publish-open" y la dApp pide a "GET /api/admin/rooms/[id]/publish" la huella "contentHash" (route.ts:92-105)
  Y la cartera recibe la petición de firma de MENSAJE (EIP-191 vía "signMessage", RoomsAdmin.tsx:131,500) sobre el mensaje legible de publicación reconstruido por el servidor
  Y el administrador aprueba la firma en la cartera y completa el doble control "room-publish-totp" con "room-publish-confirm"
  Entonces "POST /api/admin/rooms/[id]/publish" recibe "signature", "signerAddress" e "issuedAt" y las verifica (verifyRoomPublicationSignature; route.ts:178-228)
  Y con MINT_ON_PUBLISH_ENABLED el endpoint responde "202 PENDING_ONCHAIN" con "jobId" y la habitación NO se marca PUBLISHED hasta que el worker registre, ancle y mintee la primera noche
  Y sin el flag, la publicación se registra con "PENDING_ANCHOR" (o anclada si llega "txHash" real) y el anclaje on-chain "RoomPublished" lo firma el relayer (HotelNights.sol:452)
  Y si la firma no correspondiera a la huella, caducara (> 5 min) o el firmante no coincidiera, la API responde 422 "INVALID_SIGNATURE"

  Ejemplos: administrador con DEFAULT_ADMIN_ROLE
    | wallet        | plataforma      | room      | modo  |
    | metamask      | extension-chrome| generada  | real  |
    | proyecto-dapp | desktop         | generada  | real  |
  # rabby/trust/phantom: la firma de publicación exige sesión admin + cartera con DEFAULT_ADMIN_ROLE;
  # solo se presupone disponibilidad de la cuenta 0 en MetaMask y en la headless del proyecto ⇒ N/A
  # para el resto (no añade cobertura nueva).

@REQ-WALLET-44 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:media @modo:real
Esquema del Escenario: Publicación rechazada por firma inválida, TOTP ausente o mínimos sin cumplir
  Dado que el administrador intenta publicar la habitación <room> en la situación <situacion>
  Cuando la petición llega al endpoint "POST /api/admin/rooms/[id]/publish"
  Entonces la API responde con el código <http> y el motivo <motivo> sin publicar la habitación
  Y el panel refleja el fallo sin marcar la habitación como PUBLISHED y sin encolar trabajo del worker

  Ejemplos: validaciones del endpoint (route.ts:130-228,236-245)
    | situacion                                              | http | motivo                            |
    | re-confirmación TOTP ausente o inválida                | 403  | MFA_REQUIRED / INVALID_MFA        |
    | signature sin signerAddress (o viceversa)              | 400  | INVALID_SIGNATURE                 |
    | firma que no verifica la huella o caducada (> 5 min)   | 422  | INVALID_SIGNATURE                 |
    | sin descripción en español (D-6/D-21)                  | 400  | PUBLISH_REQUIRES_DESCRIPTION      |
    | sin ninguna foto (D-20)                                | 400  | PUBLISH_REQUIRES_IMAGE            |
    | habitación ya publicada con mint-on-publish activo     | 409  | ALREADY_PUBLISHED                 |

@REQ-WALLET-44 @plataforma:desktop @navegador:chrome @wallet:proyecto-dapp @prioridad:baja @modo:real
Escenario: La firma de la huella es opcional: publicar sin firma queda pendiente de anclaje
  Dado que el administrador publica la habitación <room> SIN aportar la firma de su cartera
  Cuando "POST /api/admin/rooms/[id]/publish" procesa la publicación sin "signature"/"signerAddress"
  Entonces la publicación se registra y responde 202 "PENDING_ANCHOR" (o "SUCCESS" con "txHash" aportado por otro camino)
  Y el campo "signed" de la respuesta es false y la huella queda anclada después por el relayer ("RoomPublished")
  Y la ausencia de firma no bloquea la publicación (diseño: la firma es evidencia opcional D-1/D-2)
