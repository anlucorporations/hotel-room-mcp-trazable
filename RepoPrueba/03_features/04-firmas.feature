# FASE 2 (QA Web3, parte A) · Módulo 04: FIRMAS EIP-712 (RESGUARDO DE CHECK-IN Y OPERACIONES)
# Requisitos cubiertos: REQ-WALLET-33, REQ-WALLET-34 (Bloque F, resguardo) + REQ-WALLET-36 (Bloque F, operativas).
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md §6, UC-08/09/14.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/components/my-nights/useTicket.ts:26-27 (TICKET_SIGNATURE_TTL_SECONDS = 120)
#   - apps/web/src/components/my-nights/useTicket.ts:68-71 («Conecta tu cartera para obtener el resguardo.»)
#   - apps/web/src/components/my-nights/useTicket.ts:77-98 (nonce de /api/auth/nonce; signTypedDataAsync con
#     dominio QR_REDOWNLOAD_DOMAIN + chainId + verifyingContract; types TicketAuthorization; cabeceras x-*)
#   - apps/web/src/components/my-nights/useTicket.ts:119-123 (rechazo detectado por patrón «user rejected|denied»
#     ⇒ mensaje «Firma cancelada en tu cartera.»; resto ⇒ «No se pudo emitir el resguardo…»)
#   - apps/web/src/lib/ticket-ownership.ts:62-150 (validación servidor: titularidad ownerOf, nonce de un solo
#     uso, vigencia ⇒ 401)
#   - packages/shared (QR_REDOWNLOAD_DOMAIN, TICKET_AUTHORIZATION_TYPES, ticketAuthorizationMessage; ADR-30
#     mensaje legible) y packages/shared/src/operations/typed-data.ts (dominio «HotelOperations», acciónes
#     ROOM_BLOCK/UNBLOCK, PREVENTIVE_TASK, INSPECTION, AREA_LOG, CONFIG — constants.ts:107-118)
#
# Aclaración técnica sobre personal_sign: el flujo del resguardo de check-in usa "eth_signTypedData_v4"
# (EIP-712 tipado), NO "personal_sign" (verificado en useTicket.ts:89-98). No existe ningún flujo de
# personal_sign en la dApp: los escenarios de personal_sign se marcan N/A explícitamente abajo.
#
# Limitaciones de plataforma declaradas:
#   - extension-chrome: modo real solo MetaMask y Rabby; Trust/Phantom ⇒ simulada (limitación registrada).
#   - desktop: inyección EIP-1193 del proyecto (cartera headless) ⇒ modo real de construcción.
#   - android: vía WalletConnect (REQ-WALLET-12 ya cubre el reflejo de fases de firma EIP-712 en móvil);
#     la firma del resguardo desde móvil queda subsumida en ese escenario (N/A como variante independiente).
#   - FASE 5 requiere aprobación en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Firmas EIP-712 de la dApp Marina del Sol (resguardo de check-in y operaciones)
  Como titular de una noche tokenizada u operador del hotel
  quiero firmar mensajes tipados EIP-712 con mi cartera
  para demostrar titularidad del resguardo de check-in o autorizar acciones operativas sin transacciones.

Antecedentes: Entorno común Anvil 31337, dApp y noche del titular
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que la cartera está conectada con la red correcta 31337
  Y que la dirección conectada es el titular on-chain ("ownerOf") de la noche <tokenId> en estado propio del cliente

@REQ-WALLET-33 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,trust,phantom,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Firma EIP-712 del resguardo de check-in con nonce de servidor y TTL de 120 s
  Dado que el usuario conectado con la cartera <wallet> ve su noche <tokenId> en "/mis-noches"
  Cuando el usuario pulsa "ticket-issue-<tokenId>"
  Entonces la dApp pide un "nonce" de un solo uso a "/api/auth/nonce" ANTES de pedir la firma (nunca un nonce local o reutilizado)
  Y la cartera recibe una petición "eth_signTypedData_v4" con el dominio "QR_REDOWNLOAD_DOMAIN", "chainId" 31337 y "verifyingContract" 0xC28A41F67436047D26bEa3C167eEd56A9cA80866 (useTicket.ts:89-98)
  Y los tipos "TicketAuthorization" presentan un mensaje legible con motivo, habitación y noche (ADR-30) y "validoHasta" ≤ 120 s
  Y mientras la firma se solicita, la UI muestra el estado de firma en curso y, si la noche aún no está anclada, la señal "signature-pending-anchor"
  Cuando el usuario aprueba la firma en la cartera
  Entonces la dApp llama a "GET /api/qr/<tokenId>" con las cabeceras "x-wallet-address", "x-signature", "x-nonce" y "x-expires-at"
  Y la respuesta 200 muestra "ticket-qr-<tokenId>", "ticket-jws-<tokenId>" y "ticket-download-<tokenId>"
  Y si la firma caducara (> TTL), se reutilizara un nonce o el firmante no fuera el "ownerOf" del token, la API responde 401 y el motivo aparece en "ticket-error-<tokenId>" sin generar resguardo

  Ejemplos: extension-chrome, modo real
    | wallet   |
    | metamask |
    | rabby    |
  Ejemplos: extension-chrome, modo simulada (limitación de automatización registrada) [SUPUESTO rdns]
    | wallet   |
    | trust    |
    | phantom  |
  Ejemplos: desktop con inyección EIP-1193 del proyecto (objetivo primario), modo real
    | wallet        |
    | proyecto-dapp |
  # personal_sign: N/A — la dApp no usa personal_sign en este ni en ningún flujo (solo eth_signTypedData_v4
  # y transacciones); ver comentario de cabecera. Variante negativa (401): se ejercita con un segundo
  # intento reutilizando el nonce o dejando expirar el TTL del mismo escenario en FASE 5.

@REQ-WALLET-34 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada
Esquema del Escenario: Rechazo de la firma del resguardo y emisión sin cartera conectada
  Dado que el usuario está en "/mis-noches" con la noche <tokenId> visible <contexto>
  Cuando <accion>
  Entonces el mensaje mostrado en "ticket-error-<tokenId>" es <mensaje>
  Y el flujo queda reintenable sin recargar la página ni perder el estado de la noche
  Y sin cartera conectada la dApp no llama a la API del resguardo (guard de useTicket.ts:68-71)
  Y si el rechazo de la firma se presentara como el fallo genérico «No se pudo emitir el resguardo…», el hallazgo se registra como defecto de clasificación de errores

  # El caso «sin cartera» es el camino defensivo del hook: si la UI no ofreciera la acción sin
  # conexión, la variante se verifica por el guard del hook y se marca N/A en la capa de UI.
  Ejemplos: rechazo y ausencia de cartera
    | contexto                                  | accion                                                          | mensaje                                            | wallet        | modo  |
    | cartera conectada en red correcta 31337   | el usuario rechaza la firma EIP-712 en la cartera (4001)        | Firma cancelada en tu cartera.                     | metamask      | real  |
    | cartera conectada en red correcta 31337   | el usuario rechaza la firma EIP-712 en la cartera (4001)        | Firma cancelada en tu cartera.                     | rabby         | real  |
    | cartera conectada en red correcta 31337   | el usuario rechaza la firma EIP-712 en la cartera (4001)        | Firma cancelada en tu cartera.                     | proyecto-dapp | real  |
    | sin cartera conectada (camino defensivo)  | el usuario intenta emitir el resguardo sin conexión previa      | Conecta tu cartera para obtener el resguardo.      | ninguna       | real  |

@REQ-WALLET-36 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,proyecto-dapp @prioridad:baja @modo:real|simulada
Esquema del Escenario: Firma EIP-712 operativa del dominio «HotelOperations» en la suite de mantenimiento
  Dado que un operador con rol de mantenimiento accede a la suite "/mantenimiento" con la cartera <wallet> conectada
  Cuando el operador dispara una acción operativa de tipo <accion-operativa>
  Entonces la cartera recibe una firma EIP-712 con el dominio «HotelOperations» v1 y el tipo de acción correcto — no un hash opaco (packages/shared/src/operations/typed-data.ts)
  Y al firmar, la operación queda registrada con la evidencia de la firma y sin transacción on-chain del navegador
  Y mientras la suite operativa no tenga cartera conectada, el contenedor muestra "wallet-disconnected" y el disparador de firma está deshabilitado

  Ejemplos: tipos de acción del dominio «HotelOperations» (constants.ts:107-118)
    | wallet        | accion-operativa         | modo  |
    | metamask      | ROOM_BLOCK               | real  |
    | metamask      | ROOM_UNBLOCK             | real  |
    | metamask      | PREVENTIVE_TASK          | real  |
    | proyecto-dapp | INSPECTION               | real  |
    | proyecto-dapp | AREA_LOG                 | real  |
    | proyecto-dapp | CONFIG                   | real  |
