# FASE 2 (QA Web3, parte B) · Módulo 09: QUEMA DE NOCHES CADUCADAS (BURN, LOTES, RELAYER Y PLANIFICADOR)
# Requisitos cubiertos: REQ-WALLET-32 (Bloque E). Sin requisitos nuevos: la quema firmada por el
# relayer server-side ya está en FASE 1.
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md. Análisis: RepoPrueba/01_analisis_proyecto.md UC-19, §6.4.
#
# Evidencia verificada en código (ruta:línea):
#   - apps/web/src/components/admin/AdminExpired.tsx:113,121,136,153,161-215,235-249 (expired-scan,
#     expired-count, expired-partial, expired-paused, expired-open-burn, expired-burn-dialog, expired-burn,
#     expired-manual, expired-error, expired-confirm, expired-confirm-action)
#   - apps/web/src/components/admin/useRelayerBurn.ts:9-17,35-60 (la quema la firma el SERVIDOR con
#     RELAYER_WALLET_PRIVATE_KEY; la cartera conectada —o ninguna— basta para operar el panel; fase
#     «signing» del modal cubre toda la operación server-side; devuelve txHashes, burnedCount, skipped)
#   - apps/web/src/app/api/admin/expired/burn/route.ts:13-48 (validación+simulación por lote+firma con el
#     relayer+espera de recibo; sin clave ⇒ 503 RELAYER_NOT_CONFIGURED)
#   - packages/contracts/src/HotelNights.sol:333-351 (burnExpired: BURNER_ROLE, whenNotPaused, lote ≤
#     BURN_BATCH_MAX 50; solo noches NO vendidas y caducadas — reverts BatchTooLarge/AlreadySold/NotExpired;
#     delete listado + _burn + emit Burn :349)
#   - Caducidad: tokenId % 100_000_000 < AAAAMMDD(hoy) (HotelNights.sol:570-572); tokenId = room·1e8 + AAAAMMDD (:89,162)
#   - Planificador del worker: quema diaria programada (12:00 Europe/Madrid) con hot-wallet BURNER
#     dedicada (.env.example § M6); variable vacía ⇒ automatismo apagado y avisado — nunca silencioso
#     [SUPUESTO: el worker no se inspeccionó línea a línea en FASE 0; la regla del automatismo apagado
#     se tomó del .env.example y del análisis UC-23].
#
# Regla dura de la batería (REQ-WALLET-32): la dApp NUNCA pedirá al usuario firmar una quema; la
# variante «quema firmada por la cartera del navegador» es N/A por diseño (comportamiento histórico
# eliminado, useRelayerBurn.ts:9). Dependencia faltante de relayer ⇒ BLOCKED, nunca FAIL.
# FASE 5 requiere aprobación en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Quema de noches caducadas en el panel de administración de la dApp Marina del Sol
  Como administrador del hotel
  quiero escanear noches caducadas no vendidas y quemarlas por lotes con la hot-wallet BURNER del servidor
  para depurar el inventario que nunca se vendió sin que ninguna noche de cliente sea quemable.

Antecedentes: Entorno común Anvil 31337 y sesión de administración
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que existe una sesión de administrador con acceso al panel "/admin/caducadas" (rol DEFAULT_ADMIN; el rol BURNER lo ostenta la hot-wallet del relayer, NO la cartera del navegador)
  Y que hay noches de inventario del hotel (soldOnce = false) con fecha anterior a hoy y noches de cliente caducadas como contraste

@REQ-WALLET-32 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:relayer-server-side @prioridad:media @modo:real
Escenario: Escaneo de candidatas y quema de un lote válido con el relayer server-side
  Dado que el administrador abre "/admin/caducadas"
  Cuando pulsa "expired-scan"
  Entonces "expired-count" lista las candidatas: noches de inventario (soldOnce = false) con fecha caducada y "ownerOf" = tesorería del hotel
  Y ninguna noche vendida (soldOnce = true) aparece como candidata
  Cuando el administrador pulsa "expired-open-burn", selecciona un lote ≤ 50 noches en "expired-burn" y revisa en "expired-confirm"
  Y confirma con "expired-confirm-action"
  Entonces la dApp llama a "POST /api/admin/expired/burn" que firma "burnExpired(tokenIds[])" con la hot-wallet del relayer server-side (useRelayerBurn.ts:35-60; route.ts:13-48)
  Y el modal muestra la fase "signing"→"confirmed" del ciclo server-side sin pedir NINGUNA firma a la cartera del navegador
  Y la respuesta incluye los "txHashes" del relayer y el "burnedCount" real
  Y on-chain cada noche quemada emite "Burn(tokenId)" (HotelNights.sol:349) y desaparece del ERC-721 ("ownerOf" sin token)
  # Variantes por wallet del navegador N/A por diseño: la cartera conectada (o ninguna) no firma nada.

@REQ-WALLET-32 @plataforma:desktop @navegador:chrome @wallet:relayer-server-side @prioridad:media @modo:real
Escenario: Quema manual por tokenIds con el mismo camino del relayer
  Dado que el administrador conoce los tokenIds de noches de inventario caducadas
  Cuando el administrador los introduce en "expired-manual" y confirma con el mismo flujo "expired-open-burn"→"expired-confirm-action"
  Entonces la quema usa el MISMO camino del relayer (POST /api/admin/expired/burn) y emite "Burn" por cada token
  Y no se solicita firma alguna al navegador

@REQ-WALLET-32 @plataforma:desktop @navegador:chrome @wallet:relayer-server-side @prioridad:media @modo:real
Esquema del Escenario: Lote inválido o con noches de cliente no quema nada
  Dado que el administrador prepara la quema en la situación <situacion>
  Cuando la operación se ejecuta (o se simula por el servidor antes de difundir)
  Entonces el contrato (o su simulación) revierte con <revert> y NINGUNA noche del lote se quema
  Y la dApp lo reporta en "expired-partial" (con los tokenIds omitidos "skipped" y el burnedCount real) o en "expired-error" con el motivo legible
  Y ninguna noche vendida (soldOnce = true) resulta quemada en ningún caso

  Ejemplos: validaciones de burnExpired (HotelNights.sol:333-351)
    | situacion                                        | revert                          |
    | lote de 51 noches (BATCH_MAX = 50)               | BatchTooLarge(count, 50)        |
    | lote que incluye una noche vendida caducada      | AlreadySold(tokenId)            |
    | lote que incluye una noche no caducada           | NotExpired(tokenId)             |
    | contrato en pausa                                | Pausable: EnforcedPause         |

@REQ-WALLET-32 @plataforma:desktop @navegador:chrome @wallet:relayer-server-side @prioridad:alta @modo:real
Escenario: Relayer sin configurar responde 503 y el escenario queda BLOCKED (no FAIL)
  Dado que el entorno de pruebas NO define "RELAYER_WALLET_PRIVATE_KEY"
  Cuando el administrador intenta la quema con "expired-confirm-action"
  Entonces "POST /api/admin/expired/burn" responde HTTP 503 con el motivo "RELAYER_NOT_CONFIGURED" (route.ts:13-48)
  Y el panel muestra el error en "expired-error" sin falsear una quema
  Y la batería marca el escenario BLOCKED por dependencia faltante — nunca FAIL

@REQ-WALLET-32 @plataforma:desktop @navegador:chrome @wallet:burner-hot-server-side @prioridad:baja @modo:simulada
Escenario: Planificador diario del worker quema caducadas sin interacción humana
  Dado que el worker del proyecto tiene "BURNER_WALLET_PRIVATE_KEY" configurada y el planificador activo (12:00 Europe/Madrid)
  Cuando llega la ejecución diaria programada con noches de inventario caducadas disponibles
  Entonces el worker firma "burnExpired" por lotes ≤ 50 con la hot-wallet BURNER y emite "Burn" por cada token, con las mismas validaciones del contrato
  Y la ejecución queda registrada (bitácora/health del worker) sin intervención de cartera de navegador
  Y si la variable del burner estuviera vacía, el automatismo queda apagado y avisado en arranque/health — nunca un fallo silencioso
  # [SUPUESTO] La regla «automatismo apagado ⇒ avisado» proviene del .env.example § M6 y del UC-23
  # (01_analisis_proyecto.md §2.4); el worker no se verificó línea a línea. Modo simulada: se verifica
  # por bitácora/health sin ejecutar el planificador en vivo.

@REQ-WALLET-32 @plataforma:todas @navegador:chromium @wallet:ninguna,metamask @prioridad:media @modo:simulada
Escenario: N/A explícito — la dApp nunca pide al navegador firmar una quema
  Dado que la quema por cartera del navegador fue eliminada del diseño (useRelayerBurn.ts:9-14)
  Cuando se recorre el panel "/admin/caducadas" y sus diálogos ("expired-burn-dialog", "expired-confirm")
  Entonces NINGÚN paso del flujo solicita firma de transacción a la cartera conectada (ni existiendo cartera, ni sin ella)
  Y el operador puede completar la quema sin cartera conectada alguna
  Y si la dApp pidiera la firma de una quema al navegador, el hallazgo se registra como defecto de arquitectura (regresión del comportamiento histórico)
  # La cartera del relayer es server-side; @wallet:metamask solo sirve de CONTRASTE (cartera conectada
  # sin rol BURNER no impide la operación porque quien firma es el servidor).
