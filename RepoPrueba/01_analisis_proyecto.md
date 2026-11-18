# 01 · Análisis del proyecto — FASE 0 (QA Web3)

> Proyecto: **hotel-room-mcp-trazable** — plataforma de NOCHES TOKENIZADAS (NFT ERC-721) + subasta inglesa de un hotel.
> Fecha de análisis: 2026-11-18. Fuente: lectura directa del código (`apps/web`, `packages/contracts`, `packages/shared`) y de `docs/` y `RepoTecnico/`.
> Todo lo citado con `ruta:línea` ha sido verificado en el código. Lo no confirmable está marcado **[SUPUESTO]** y se lista en §9.

---

## 1. Actores

| Actor | Identificación | Interacción observable | Evidencia |
|---|---|---|---|
| **Huésped / comprador** (usuario final) | Anónimo en la web; se identifica con su **cartera EVM** (dirección) | Explora catálogo, compra primaria, reventa, pujas, emite resguardo de check-in (firma EIP-712), se suscribe a push | `apps/web/src/components/buy/BuyButton.tsx`, `components/my-nights/useTicket.ts:50` |
| **Cartera (wallet)** | Proveedor EIP-1193: inyectada (EIP-6963), Coinbase Wallet, WalletConnect v2 (opcional) | Conecta, cambia/añade red 31337, firma tx y mensajes EIP-712, emite eventos `accountsChanged`/`chainChanged` (gestionados por wagmi) | `apps/web/src/lib/wallet-connectors.ts:73-83`, `lib/wallet-chain.ts:55-78` |
| **dApp (Next.js App Router, `apps/web`)** | Servidor Next (RSC + rutas API) y cliente React | Catálogo desde BD + eventos on-chain, modales de firma, panel de operadores, APIs de recepción/admin | `apps/web/src/app/` (rutas listadas en el escaneo), `lib/nights.ts` |
| **Red — Anvil del proyecto (chainId 31337)** | Anvil global de `vm-blockchain` (Tailscale `http://100.85.239.67:8545`); el navegador usa el proxy público `https://hotel-anvil-proxy-173076294289.europe-west1.run.app`; en dev/CI, Anvil local con la MISMA cadena | `eth_chainId` 0x7a69, `getLogs` desde bloque de despliegue, lectura on-chain en cada request de /subastas | `apps/web/src/config/chain.ts:13-16,83-104`; `packages/shared/src/constants.ts:8-17` |
| **Sistema — worker / relayers / monitor** | Hot-wallets server-side (claves por entorno): relayer de quema, relayer de anclaje de check-in, relayer de mint-on-publish, monitor de cadena y saldos, cola de correo/push | Quema diaria programada, anclaje `markCheckedIn`, minteo tras publicar, notificaciones por correo/push, alertas de gas/faucet | `.env.example` (bloques M6/F1–F8), `apps/web/src/app/api/admin/expired/burn/route.ts:13-48`, `apps/web/src/app/api/reception/checkin/route.ts:52-94` |
| **Operadores del hotel** | Sesión back-office: **usuario + contraseña + TOTP obligatorio + JWT** (NO SIWE): admin (DEFAULT_ADMIN), recepción (RECEPTION_ROLE), ama de llaves, mantenimiento, terminal con PIN | Suites `/admin`, `/recepcion`, `/ama-de-llaves`, `/mantenimiento`, `/terminal` | `apps/web/src/lib/session.ts:7-10`, `.env.example` § Seguridad, `components/admin/AdminSignInScreen.tsx` |
| **Owner del contrato** | `Ownable2Step` — **informativo**: ninguna función de negocio usa `onlyOwner`; el control real es `DEFAULT_ADMIN_ROLE` (AccessControl) | Gestión de roles en `/admin/roles` (conceder/revocar/transferir 2 pasos) | `packages/contracts/src/HotelNights.sol:34-44`, `components/admin/AdminRoles.tsx` |
| **Entorno de pruebas (faucet)** | Contrato `Faucet` on-chain (NO HTTP) | Botón «Dispensar ETH» en el menú de cartera; oculto si `NEXT_PUBLIC_FAUCET_ADDRESS` no está definido | `packages/contracts/src/Faucet.sol`, `components/wallet/FaucetButton.tsx`, `config/chain.ts:31-32` |

**Contratos vigentes (verificados en los registros de despliegue):**

| Contrato | Dirección | Bloque | Registro |
|---|---|---|---|
| HotelNights (ERC-721 «HMSN») | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` | 112677 | `packages/shared/deployments/31337.json` y `packages/contracts/deployments/31337.json` |
| NightAuction | `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e` | 112785 | `packages/contracts/deployments/31337-auction.json` |
| Faucet (30 ETH / cooldown 86 400 s / umbral 150 ETH) | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` | — | `packages/shared/deployments/31337.json` (campo `faucet`) |

Nota: `packages/shared/deployments/31337.json` NO incluye la subasta; su registro vive en `packages/contracts/deployments/31337-auction.json` y se inyecta al build como `NEXT_PUBLIC_AUCTION_ADDRESS` / `NEXT_PUBLIC_AUCTION_DEPLOYMENT_BLOCK` (`.env.example`, bloque «Subastas»). El contexto del encargo decía «registro packages/shared/deployments/31337.json» para la cadena: cierto para HotelNights/faucet, la subasta está en el otro registro.

---

## 2. Casos de uso (con flujo principal / alternativo / excepción)

Se listan **24 casos de uso** (UC-01…UC-24). Los CU-xx entre paréntesis remiten a `docs/CASOS-DE-USO.md` (§5 índice: CU-01…CU-17 + CU-PR-01, CU-40 en manuales).

### 2.1 Huésped / comprador (wallet)

**UC-01 · Onboarding web3: conectar cartera (CU-17, RF-40/CU-40)**
- Principal: usuario pulsa el menú de cartera (`wallet-menu-button`) → `WalletChooser` lista las carteras descubiertas por EIP-6963 + Coinbase + WalletConnect → elige → la cartera pide permiso → cabecera muestra dirección abreviada (`wallet-connected`, `0x1234…abcd`).
- Alternativo: pulsar «Conectar» sin elegir cartera → se elige MetaMask preferida (`pickPreferredConnector`, `lib/wallet-connectors.ts:119-127`) o el `injected` de respaldo.
- Excepción: no hay cartera → `WalletBar` muestra `no-wallet`; el conector `injected` declarado se oculta cuando ya hay carteras descubiertas (evita duplicados) → si ninguna está instalada, el chooser queda vacío. Rechazo en la cartera → sin conexión, reintento posible.

**UC-02 · Cambiar / añadir red 31337 (RF-04)**
- Principal: red incorrecta → `WalletBar` pinta `wrong-network` + botón de cambiar red → `ensureWalletChain` consulta `eth_chainId`, hace `wallet_switchEthereumChain`; si devuelve 4902, añade la red con `wallet_addEthereumChain` y reintenta → resultado `switched`/`added` y desaparece el aviso.
- Alternativo: `switchToAppChain` sin proveedor del conector → fallback a `switchChain` de wagmi (`useOnboarding.ts:99-118`).
- Excepción: usuario rechaza (4001) → `switch-network-error` clasificado (`components/wallet/switchChainError.ts`); fallo técnico → `failed`.

**UC-03 · Explorar y filtrar catálogo (CU-04, RF-01)**
- Principal: `/catalogo` lista noches `DISPONIBLE` en la ventana de 90 días (`CATALOG_WINDOW_DAYS`, `packages/shared/src/constants.ts:49`), con filtros (`filter-search`, `filter-max-price`, `filter-date-*`), paginación `load-more` / `end-of-list`.
- Alternativo: BD caída → degradación elegante a escaneo RPC de eventos `Mint`/`Sale` (`lib/nights.ts:453-512`); habitaciones sin publicar en el maestro off-chain se excluyen también en el camino RPC.
- Excepción: RPC no responde → `DegradedState` (`degraded-state` + `retry`); catálogo vacío → `empty-state`.

**UC-04 · Comprar noche (venta primaria) (CU-05)**
- Principal: ficha `night-card-<id>` → `buy-button-<tokenId>` → modal «Revisar»: decodifica el calldata y lo contrasta contra el precio on-chain (`review-verifying`; `components/buy/verifiedTxRequest.ts`, `usePurchaseReview.ts`) → `confirm-sign` → firma en cartera → `tx-pending` → `tx-confirmed` con recibo y atajo `receipt-my-nights`. La compra manda el calldata **ya verificado** byte a byte contra `contractAddress` canónico (D-07; `useBuyNight.ts:52-58`).
- Alternativo: cierre del modal durante «Minando» sin perder la reserva (nota `pendingNote`, `TxModal.tsx:55-61`); recibo ilegible → estado propio `tx-unverifiable` con `tx-retry` para re-leer el recibo sin volver a firmar (D5).
- Excepción: revert del contrato (noche vendida, importe incorrecto, pausa) → `buy-failure-reason` con el motivo REVERT; saldo insuficiente → `insufficient-balance`; noche desaparece entre revisar y firmar → `review-night-sold` + `review-pick-another`.

**UC-05 · Publicar mi noche en reventa (CU-06)**
- Principal: `/mis-noches` → `my-night-<id>` → `list-price-<id>` + `list-<id>` → firma `list(tokenId, price)` → listado activo (aparece en `/reventa`).
- Alternativo: cancelar listado → `unlist-<id>` / relistar → `relist-<id>` / `cancel-relist-<id>`; ver mis reventas → `my-resales-link` → `/mis-noches/mis-reventas` (`resales-published`, `resales-sold`).
- Excepción: precio por debajo del suelo (0,01 ETH) o noche caducada/consumida → error del contrato mostrado en `list-error-<id>` / `list-tx-error-<id>`; solo se puede listar desde `EN_PODER_CLIENTE` (`HotelNights.sol:264-279`).

**UC-06 · Comprar en reventa con royalty (CU-07)**
- Principal: `/reventa` (`resale-grid`, `resale-count`) → compra secundaria con `buyResale`: el precio se reparte entre vendedor (≈90 %) y tesorería vía `royaltyInfo` ERC-2981 (10 % suite / 5 % simple-doble) → `claim` posterior.
- Alternativo: cobro del importe pendiente (`claim-panel` + botón `claim`, pull payment ADR-15).
- Excepción: importe exacto exigido (`IncorrectPayment`), listado cerrado, noche check-in-ada o caducada → revert con motivo legible (`resaleErrorMessage.ts`).

**UC-07 · Pujar en subasta (C2 · RF-13)**
- Principal: `/subastas` (`auctions-live`, `auction-card`) → si no hay cartera conectada, `auction-connect-hint`; si la hay: `auction-bid-input` + `auction-bid-submit` → revisión (`auction-bid-review`) → `auction-confirm-action` → firma `bid(tokenId)` con valor ETH → `BidPlaced`.
- Alternativo: pujador superado → importe en `pendingWithdrawals` y botón `auction-withdraw` (`auction-withdraw-review`); anti-sniping desplaza el cierre (visible en `auction-countdown`).
- Excepción: puja menor que `nextMinBid` (reserva o +5 % con suelo 0,001 ETH) → `auction-bid-invalid`; fuera de horario (`AuctionNotStarted`/`AuctionEnded`); sin subastas → `auctions-empty`/`auctions-no-live`; no configurada → `auctions-not-configured`; solo el hotel abre subastas (aviso `auctions-hotel-only`).

**UC-08 · Emitir resguardo de check-in (firma EIP-712 + QR) (CU-08 / RF-07)**
- Principal: `/mis-noches` → `ticket-issue-<id>` → `signature-pending-anchor` si la noche aún no está anclada; con ancla: se pide `nonce` a `/api/auth/nonce`, se firma EIP-712 `TicketAuthorization` (dominio `QR_REDOWNLOAD_DOMAIN` + chainId + `verifyingContract`, TTL 120 s) (`useTicket.ts:77-98`) → `GET /api/qr/<tokenId>` con cabeceras `x-wallet-address/x-signature/x-nonce/x-expires-at` → `ticket-qr-<id>`, `ticket-jws-<id>`, descarga `ticket-download-<id>`, abrir `/checkin` con `ticket-open-<id>`.
- Alternativo: envío del resguardo por correo (`/api/qr/[tokenId]/send-email`); pase móvil (`/api/wallet/pass/[tokenId]`).
- Excepción: cartera no conectada → mensaje «Conecta tu cartera…»; firma rechazada → «Firma cancelada en tu cartera.»; firmante que no es el dueño on-chain, nonce reutilizado o firma caducada → 401 (`lib/ticket-ownership.ts:62-150`).

**UC-09 · Presentar el resguardo en /checkin**
- Principal: `/checkin#ticket=<JWS>` → la página decodifica claims sin verificar la firma, pinta QR (cliente) y muestra el JWS en texto para el camino manual (`app/checkin/page.tsx:41-58`, testids `checkin-qr`, `checkin-jws`).
- Excepción: hash sin `ticket` → instrucciones; receptor de recepción puede abrir QR/recuperación (`checkin-open-qr`, `checkin-open-recovery`).

**UC-10 · Consultar noches propias (Mis noches)**
- Principal: `/mis-noches` (`loading-mis-noches`, tabs `tab-upcoming`/`tab-past`, `my-night-<id>`, estados vacíos `empty-mis-noches`); titularidad leída on-chain (`ownerOf`) y estados derivados.
- Excepción: error de lectura → `error-mis-noches` + `retry`; dirección conectada sin noches → vacío con CTA `explore-nights`.

**UC-11 · Reservar/ficha de habitación y calendario**
- Principal: `/habitaciones` y `/habitaciones/[room]` (`room-detail-card`, secciones `room-section-*`), calendario `calendario-habitaciones` con `board-day-<fecha>`; `booking-bar` en el flujo de reserva; `reserve-summary` / `reserve-status` / `reserve-price-unknown`.
- Excepción: precio no resoluble → `reserve-price-unknown`.

**UC-12 · Asistente IA (CU-08 · /asistente)**
- Principal: `assistant-launcher` → `assistant-panel` → `assistant-input` + `assistant-send` → respuestas con sugerencias (`assistant-suggestions`), handoff de compra/estancia (`PurchaseHandoff`, `StayHandoff`).
- Excepción: proveedor no disponible → `assistant-unavailable`; reintento `assistant-retry`; presupuesto LLM agotado → degradación a navegación manual (`.env.example` § asistente).

**UC-13 · Notificaciones push del navegador**
- Principal: suscripción Web Push VAPID (`components/push/useWebPush.ts`, `/api/push/subscribe`) — anónima, solo endpoint del navegador.
- Excepción: permiso denegado → estado `denied`; sin claves VAPID → función desactivada (se registra el motivo).

### 2.2 Recepción (operador, wallet RECEPTION hot server-side)

**UC-14 · Check-in de huésped (canje de resguardo)**
- Principal: recepción lee el JWS/QR → `POST /api/reception/checkin` valida firma EIP-712, titularidad on-chain `ownerOf`, nonce de un solo uso y vigencia (`lib/ticket-ownership.ts`), registra la estancia y **ancla on-chain** `markCheckedIn(tokenId)` firmado por la hot-wallet de recepción (serializado, singleton) (`api/reception/checkin/route.ts:52-94`) → `checkin-success-banner`.
- Alternativo: entrada de emergencia/contingencia (`api/reception/checkin/contingency`, `checkin-open-recovery`, `recovery-code-input`).
- Excepción: firma inválida/caducada/reutilizada o noche no del titular → error en `checkin-error-banner`; rol insuficiente → `reception-role-denied`; ancla no difundida → la estancia queda marcada y pendiente del relayer.

**UC-15 · Check-out con cargos**
- Principal: `/recepcion` → `checkout-token`, notas `checkout-notes`, cargos por daños (`damage-charge-form`, `checkout-open-charge`) → `checkout-confirm` → `checkout-success`.
- Excepción: noche sin dueño válido → `checkout-error`/`checkout-empty`; cargos que exceden el tope (3× tarifa) requieren aprobación de DEFAULT_ADMIN (`.env.example` § F6).

**UC-16 · Panel de recepción (reservas, habitaciones, incidencias, daños)**
- Principal: tablero del día (`reception-stats`, `DayBoard`), reservas (`reservations-table`, `res-create`, campos `res-*`), incidencias, cargos a huésped (`damage-claims-panel`).
- Excepción: `reception-paused` (contrato pausado), `reception-error`.

### 2.3 Admin / owner (back-office con TOTP)

**UC-17 · Autenticación back-office (CU-01)**
- Principal: usuario + contraseña + código TOTP obligatorio → JWT con rotación de refresh y blocklist en Redis (`/api/auth/login|mfa/verify|refresh|logout`); QR TOTP en `/ayuda/totp-qr` (`totp-qr-*`) y rotación `rotate-mfa`.
- Excepción: `auth-error`, `session-expired-block`, `admin-session-block`; códigos de rescate (`recovery-*`).

**UC-18 · Mintear noches (CU-02) — panel y mint-on-publish**
- Principal (panel): `/admin` → mint manual (`mint-open`, `mint-room`, `mint-date`, `mint-price`, `mint-batch-toggle`, `mint-batch-count`, `mint-action`) → re-confirmación TOTP (`mfa-token-input`, `mfa-submit-btn`) → firma `mint` con la cartera conectada (debe tener `MINTER_ROLE`) → `mint-success`.
- Principal (publicación): `/admin/habitacion/publicar` → `room-publish-confirm` + `room-publish-totp`; con `MINT_ON_PUBLISH_ENABLED=true` responde `202 PENDING_ONCHAIN` y el worker relayer registra/pública/mintea la primera noche (D-82/D-85; `lib/mint-on-publish.ts`, `api/admin/rooms/[id]/publish/route.ts`).
- Alternativo: publicación masiva (`rooms-bulk-*`), ventana de minteo `room-mint-window` (90 días), balanceo `room-board-calendar`.
- Excepción: sin rol → `role-denied`/`mint-paused`; errores `mint-error`/`mint-tx-error`; ancla pendiente `mint-pending-anchor`.

**UC-19 · Quema de noches caducadas (CU-13)**
- Principal: `/admin/caducadas` → escaneo de candidatas (`expired-scan`, `expired-count`) → revisión (`expired-confirm`) → `expired-confirm-action` → POST `/api/admin/expired/burn` firmado por **relayer** server-side (`RELAYER_WALLET_PRIVATE_KEY`), no por el navegador (`useExpiredNights.ts`, `useRelayerBurn.ts`, `api/admin/expired/burn/route.ts:13-48`) → lote ≤ 50 (`BURN_BATCH_MAX`).
- Alternativo: quema manual (`expired-manual`); planificador diario del worker (12:00 Europe/Madrid) con hot-wallet BURNER dedicada.
- Excepción: relayer sin configurar → 503 `RELAYER_NOT_CONFIGURED`; contrato pausado → `expired-paused`; resultados parciales → `expired-partial`.

**UC-20 · Subastas (lado hotel) (C2 · RF-13)**
- Principal: `/admin/subastas` → candidatas (`admin-auction-row`), reserva + duración en horas (`admin-auction-reserve`, `admin-auction-hours`) → `admin-auction-create` → revisión → `admin-auction-confirm` → firma `createAuction`; cancelación `admin-auction-cancel`.
- Excepción: sin NightAuction desplegada → `admin-auctions-not-configured`; sin candidatas → `admin-auctions-no-candidates`; sin rol → `admin-auction-no-role`.

**UC-21 · Gobernanza: royalty, pausa, fondos, roles (CU-12/14/15/16)**
- Royalty: `/admin/royalty` (`royalty-bps`, `royalty-type`, `royalty-apply`…), tope 20 %, validación y firma `setRoyaltyBps`.
- Pausa: `/admin/pausa` (`contract-state`, `unpause-action`); banner global `ContractPausedBanner` (`contract-paused`).
- Fondos: `/admin/fondos` (`funds-balance`, `funds-withdrawable`, `funds-withdraw`, `funds-treasury`, `funds-paused`) — solo el residual; los pendientes de pull quedan reservados.
- Roles: `/admin/roles` (`roles-grant`, `roles-revoke`, `roles-transfer`, `roles-accept`, `roles-pending-owner`) — transferencia en 2 pasos de `Ownable2Step` solo informativa; el control real son roles AccessControl.

**UC-22 · Faucet de pruebas (CU-PR-01)**
- Principal: menú de cartera → `FaucetButton` (`faucet`, `faucet-dispense`) → firma `dispense()` al contrato Faucet → 30 ETH si el cooldown (24 h) lo permite → estado en `faucet-status`.
- Excepción: cooldown activo → revert `FaucetCooldownActive` (visible en el mensaje); saldo del faucet bajo el umbral → alerta (`lowBalance`, RNF-17). Sin `NEXT_PUBLIC_FAUCET_ADDRESS` el botón no existe.

### 2.4 Sistema (worker / monitor)

**UC-23 · Automatismos del worker**
- Quema programada de caducadas (BURNER hot-wallet), anclaje de `markCheckedIn` de check-in, relayer de mint-on-publish (`room_mint_jobs`), outbox de anclaje de firmas operativas (mantenimiento/inspecciones) con reintentos y alertas, alerta de ventana de minteo agotada (1 vez por episodio), avisos por correo de venta (CU-10) y de mantenimiento, reconciliación de cola de correo.
- Excepción: variable vacía ⇒ automatismo desactivado y avisado en arranque/health (p. ej. `BURNER_WALLET_PRIVATE_KEY` vacía ⇒ planificador apagado) — nunca fallo silencioso.

**UC-24 · Monitor y observabilidad**
- Vigilancia de cadena (silencio de bloques ≥ 10 min → alerta), saldos de gas de las wallets (`GAS_WALLETS`, `MIN_GAS_NATIVE`), salud de worker/MCP/web (`/health`, `/health/live`, `/health/ready`, `observabilidad.spec.ts`), métricas admin (`dashboard-*`, `api/admin/metrics`).

---

## 3. Lógica de negocio observable

### 3.1 Máquina de estados de una noche

Estados derivados on-chain (`packages/shared/src/domain/night-state.ts:16-22`, `docs/CASOS-DE-USO.md §4`):

```
DISPONIBLE (inventario del hotel, sin venta primaria)
  → LISTADA_SECUNDARIO  (solo tras EN_PODER_CLIENTE: list() exige soldOnce)
  → EN_PODER_CLIENTE    (soldOnce=true tras buy / buyResale / settleAuction)
  → EXPIRADA            (fecha del token < hoy; prevalece sobre los demás)
```
- Marca adicional **check-in** (`_checkedIn`, `HotelNights.sol:108,248-260`): irreversible; una noche check-in-ada no se puede listar ni revender (ni recomprar como primaria) — `list:267`, `buyResale:296`, `buy:181`. En la derivación del estado (`computeNightState`) la marca no aparece como estado propio; para la batería se la considera **[SUPUESTO]** como sub-estado de EN_PODER_CLIENTE observable con `isCheckedIn` y por la desaparición de la noche del mercado (`lib/nights.ts:527-543`).
- «Check-out» es un estado **off-chain** (estancia en recepción); on-chain no hay marca de checkout. La noche vendida nunca es quemable (`burnExpired` rechaza `soldOnce`, `HotelNights.sol:344`).
- **Quemada**: `burnExpired` (solo BURNER_ROLE, lotes ≤ 50, solo noches no vendidas y caducadas) → evento `Burn`; ERC-721 sin token.
- Caducidad: `tokenId % 100_000_000 < AAAAMMDD(hoy)` (`HotelNights.sol:570-572`); `tokenId = room · 100_000_000 + AAAAMMDD` (`:89,162`).

### 3.2 Validaciones clave por operación (contrato HotelNights)

| Operación | Validaciones observables | Revert esperado | Ruta |
|---|---|---|---|
| `mint` | MINTER_ROLE · habitación registrada · fecha válida y no pasada · precio > 0 · tokenId único | `RoomNotRegistered`, `PastDate`, `DuplicateNight`, `InvalidPrice` | `HotelNights.sol:150-170` |
| `buy` | `msg.value == price` exacto · no vendida antes (`soldOnce`) · sin check-in · no caducada · pausa no activa · 100 % a tesorería (sin royalty en primaria) | `NightNotAvailable`, `NightExpired`, `IncorrectPayment(price, sent)` | `:174-204` |
| `list` | dueño == msg.sender · `soldOnce` (solo reventa) · sin check-in · precio ≥ `minListingPrice` (0,01 ETH inicial) · no caducada | `NotOwner`, `NightNotResellable`, `PriceBelowMinimum`, `NightExpired` | `:264-279` |
| `buyResale` | listado activo · importe exacto · sin check-in · no caducada · royalty vía `royaltyInfo` (ERC-2981) con pull payments | `NotListed`, `IncorrectPayment`, `NightNotResellable`, `NightExpired` | `:291-317` |
| `claim` / `withdraw` | `claim`: cualquiera retira su `_pending`; `withdraw`: TREASURER_ROLE retira solo el saldo residual (balance − `totalPending`) | `NoFunds` | `:320-329`, `:393-401` |
| `burnExpired` | BURNER_ROLE · lote ≤ 50 · cada noche no vendida y caducada | `BatchTooLarge`, `AlreadySold`, `NotExpired` | `:333-351` |
| `setMinListingPrice` / `setRoyaltyBps` | DEFAULT_ADMIN (suelo > 0) / ROYALTY_ADMIN (0–2000 bps) | `InvalidPrice`, `InvalidRoyaltyBps` | `:355-361`, `:370-380` |
| `pause`/`unpause` | PAUSER_ROLE; `buy`/`buyResale`/`mint`/`burnExpired`/`settleAuction` con `whenNotPaused`; `withdraw` y `claim` SIEMPRE disponibles | `Pausable: EnforcedPause` | `:383-390` |
| Guard de transferencias | `transferFrom` directo prohibido (`DirectTransferDisabled`); cada `buy`/`buyResale` desbloquea UNA transferencia (tstore EIP-1153) | `DirectTransferDisabled` | `:553-564` |

**Royalty**: fuente única `royaltyInfo(tokenId, salePrice)` (ERC-2981) — receptor `treasury`, bps del TIPO de habitación leído del registro dinámico: 500 bps simple/doble, 1000 bps suite (iniciales), 0 si la habitación no está registrada (`HotelNights.sol:518-526,581-585`; `constants.ts:36-42`). Inmutable en la práctica para el mercado: sin setter externo salvo `ROYALTY_ADMIN_ROLE` (auditable por evento `RoyaltyUpdated`).

**Ventana de catálogo 90 días**: `CATALOG_WINDOW_DAYS = 90` (`constants.ts:49`); el catálogo primario y el secundario descartan fechas fuera de `[hoy, hoy+90]` (`lib/nights.ts` `windowBounds`/`inWindow`); la ventana de minteo por habitación va de `hoy+1` a `hoy+windowDays`, idempotente, con aviso de agotamiento si quedan < 7 noches libres (`packages/shared/src/domain/mint-window.ts:16,59-96`).

**Faucet**: 30 ETH por dispensación (`FAUCET_AMOUNT_WEI`, 3 × 10 ETH), cooldown 86 400 s por wallet, alerta si el saldo baja de 150 ETH (`Faucet.sol:45-70`; `constants.ts:59-68`).

### 3.3 Máquina de estados de la subasta (NightAuction)

Estados del contrato: `NONE | OPEN | SETTLED | CANCELLED` (`NightAuction.sol:220-226`); fase para la UI: `NONE | SCHEDULED | OPEN | CLOSED | SETTLED | CANCELLED` (`packages/shared/src/domain/auction.ts:32-41`). Transiciones observables:

```
NONE ──createAuction (AUCTION_ADMIN, noche = inventario del hotel, futura, no vendida,
                     duración 1 h–14 días)──▶ SCHEDULED ──tiempo──▶ OPEN
OPEN ──bid (≥ reserva la 1ª; después mejor puja + max(5 %, 0,001 ETH))──▶ OPEN
        (puja en los últimos 5 min ⇒ cierre = puja + 5 min, anti-sniping)
OPEN ──tiempo≥endTime──▶ CLOSED ──settle (cualquiera; llama HotelNights.settleAuction)──▶ SETTLED
OPEN/CLOSED ──cancel (solo si no hay pujas, o si la noche ya caducó)──▶ CANCELLED
```
- Pull payments en ambos sentidos: pujas superadas y el importe final quedan `_pending` a retirar con `withdraw` (disponible siempre, incluso en pausa) (`NightAuction.sol:146-152,166-200,203-211`).
- Sin royalty ni escrow: la subasta es venta **primaria** (B4); el NFT no se escrowea (`NightAuction.sol:9-27,86-92`).
- Espejo exacto de constantes UI↔contrato, con pruebas guardián en ambos lados (`constants.ts:92-100`, `domain/auction.ts`).

---

## 4. Estructura de operaciones con cartera

1. **Conectar** (UC-01): menú `wallet-menu-button` → `wallet-chooser` → `wallet-option-<connectorId>` (el id es el RDNS en EIP-6963, p. ej. `wallet-option-io.metamask`; `WalletChooser.tsx:14-35`) → `connect({ connector })` de wagmi. Sin elección explícita: MetaMask preferida por id/rdns/nombre, luego `injected`, luego la primera (`wallet-connectors.ts:119-127`). Al cambiar de cuenta o red, se invalidan las consultas React Query para no mezclar datos de dos carteras (`useOnboarding.ts:50-56`).
2. **Cambiar / añadir red** (UC-02): `ensureWalletChain` (`lib/wallet-chain.ts:55-78`) — `eth_chainId` → `wallet_switchEthereumChain` → si 4902 u otro fallo no-4001: `wallet_addEthereumChain` con parámetros de `activeChain` (nombre «Anvil Hotel Marina del Sol», chainId `0x7a69`, RPC proxy, símbolo ETH, 18 decimales) y reintento → resultados `already|switched|added|rejected|failed` que la UI traduce (`switchChainError.ts`). Si el conector no expone proveedor, fallback `switchChain` de wagmi.
3. **Firmar mensajes** (EIP-712): resguardo de check-in (`TicketAuthorization`, `useTicket.ts:89-98`) y firmas operativas de mantenimiento/inspección con dominio «HotelOperations» (`packages/shared/src/operations/typed-data.ts`; `components/maintenance/useMaintenanceSignature.ts`). Estado visible antes de la firma (`signature-preview`, `signature-confirm`, `signature-pending-anchor`).
4. **Enviar transacciones**: compra/venta/claim con `useSendTransaction` sobre calldata **pre-verificado** y destino fijado a `contractAddress` dentro del firmante (`useBuyNight.ts:52-58`, `verifiedTxRequest.ts`); escrituras admin con `useAdminWrite` (`writeContract`) **desde la cartera del navegador** (los roles deben estar en la cartera conectada — verificado en `RepoTecnico/BaseOperaciones/cuentas_anvil.md`, «¿Quién firma de verdad?»); operaciones server-side (check-in, quema manual, mint-on-publish) con hot-wallets del servidor. Modal único de ciclo de tx con fases mapeadas a testids (`TxModal.tsx:63-70`): `tx-review`, `tx-pending`, `tx-confirmed`, `tx-reverted`, `tx-unverifiable`.
5. **Respaldar**: el proyecto NO gestiona seed phrases ni respaldo de carteras (la cartera es del usuario/mercado). El equivalente interno es la custodia de claves server-side: secretos en variables/Secret Manager (`RELAYER_WALLET_PRIVATE_KEY`, `RECEPTION_WALLET_PRIVATE_KEY`, `BURNER_WALLET_PRIVATE_KEY`, `ANCHOR_RELAYER_PRIVATE_KEY`), claves de Anvil deterministas y públicas solo en test, y códigos de rescate TOTP para operadores. Para el respaldo del USUARIO la dApp no ofrece nada — se prueba el flujo del proveedor de cartera (ver la sección de wallets). **[SUPUESTO]** No hay UI de respaldo ni de importación de claves en apps/web.
6. **Higiene de estado**: desconexión `disconnect()` (menú, RF-40.2); cambio de cuenta/red invalida consultas; SSR siempre renderiza «desconectado» hasta montar (evita parpadeos) (`useOnboarding.ts:42-67`).

---

## 5. Funciones críticas observables desde la UI (testids/selectores reales)

Verificados con grep sobre `apps/web/src`. Los ids con `<id>` son dinámicos (tokenId).

| Flujo | Página/URL | data-testid |
|---|---|---|
| Menú de cartera (CU-40) | cabecera pública y sidebar admin | `wallet-menu-button`, `wallet-menu-title`, `wallet-menu-panel` |
| Selector de carteras | menú | `wallet-chooser`, `wallet-option-<connector.id>` |
| Estado de cartera / red | barra | `wallet-connected`, `no-wallet`, `wrong-network`, `switch-network-error`, `wallet-disconnected` |
| Faucet | menú | `faucet`, `faucet-dispense`, `faucet-status` |
| Catálogo | `/catalogo` | `catalog-grid`, `night-card-<id>`, `night-paused`, `filter-search`, `filter-max-price`, `filter-date-from/to`, `load-more`, `end-of-list`, `empty-state`, `catalog-sync-notice` |
| Ficha de noche / habitación | `/habitaciones/[room]` | `room-detail-card`, `room-section-*`, `calendario-habitaciones`, `board-day-<fecha>`, `booking-bar` |
| Compra primaria | ficha → modal | `buy-button-<id>`, `review-verifying`, `review-verify-retry`, `review-pick-another`, `review-night-sold`, `review-reverify-error`, `confirm-sign`, `insufficient-balance`, `buy-tx-error`, `buy-failure-reason`, `receipt-my-nights`, `tx-retry` |
| Modal de tx (fases) | global | `tx-review`, `tx-pending`, `tx-confirmed`, `tx-reverted`, `tx-unverifiable`, `tx-close` |
| Reventa (compra) | `/reventa` | `resale-grid`, `resale-count`, `resale-empty`, `resale-back-catalog` |
| Reventa (vender) | `/mis-noches` | `my-night-<id>`, `list-price-<id>`, `list-<id>`, `unlist-<id>`, `relist-<id>`, `cancel-relist-<id>`, `list-error-<id>`, `list-tx-error-<id>`, `my-resales-link` |
| Mis noches | `/mis-noches` | `loading-mis-noches`, `error-mis-noches`, `empty-mis-noches`, `tab-upcoming`, `tab-past`, `explore-nights` |
| Cobro de fondos (pull) | `/mis-noches` | `claim-panel`, `claim` |
| Resguardo check-in | `/mis-noches` | `ticket-issue-<id>`, `ticket-qr-<id>`, `ticket-jws-<id>`, `ticket-download-<id>`, `ticket-open-<id>`, `ticket-error-<id>` |
| Presentar resguardo | `/checkin` | `checkin-qr`, `checkin-jws`, `checkin-open-qr`, `checkin-open-recovery` |
| Check-in recepción | `/recepcion` | `checkin-success-banner`, `checkin-error-banner`, `recovery-code-input`, `recovery-confirm`, `reception-role-denied`, `reception-paused` |
| Check-out | `/recepcion` | `checkout-token`, `checkout-notes`, `checkout-open-charge`, `checkout-confirm`, `checkout-success`, `checkout-error`, `charges-list` |
| Subastas (huésped) | `/subastas` | `auctions-live`, `auctions-empty`, `auctions-not-configured`, `auctions-hotel-only`, `auction-card`, `auction-status`, `auction-phase`, `auction-countdown`, `auction-current-bid`, `auction-min-bid`, `auction-connect-hint`, `auction-bid-input`, `auction-bid-invalid`, `auction-bid-submit`, `auction-bid-review`, `auction-confirm-action`, `auction-withdraw`, `auction-withdraw-review` |
| Subastas (hotel) | `/admin/subastas` | `admin-auction-row`, `admin-auction-night`, `admin-auction-reserve`, `admin-auction-hours`, `admin-auction-issue`, `admin-auction-no-role`, `admin-auction-create`, `admin-auction-review`, `admin-auction-confirm`, `admin-auction-cancel`, `admin-auctions-not-configured`, `admin-auctions-no-candidates` |
| Mint manual | `/admin` | `mint-open`, `mint-room`, `mint-date`, `mint-price`, `mint-batch-toggle`, `mint-batch-count`, `mint-action`, `mint-paused`, `mint-error`, `mint-tx-error`, `mint-success`, `mint-pending-anchor`, `mfa-token-input`, `mfa-submit-btn`, `mfa-cancel-btn` |
| Publicar habitación (mint admin) | `/admin/habitacion/publicar` | `room-publication-panel`, `room-publish-open`, `room-publish-confirm`, `room-publish-totp`, `room-mint-window`, `room-new-open`, `room-edit-open`, `room-image-upload`, `room-detail-state`, `room-detail-release` |
| Publicación masiva | `/admin/…` | `rooms-bulk-toggle`, `rooms-bulk-publish`, `rooms-bulk-release`, `rooms-bulk-all`, `rooms-bulk-cancel`, `rooms-global-sweep` |
| Caducadas / burn | `/admin/caducadas` | `expired-scan`, `expired-count`, `expired-open-burn`, `expired-confirm`, `expired-confirm-action`, `expired-burn`, `expired-manual`, `expired-partial`, `expired-paused`, `expired-error` |
| Royalty / pausa / fondos / roles | `/admin/*` | `royalty-bps`, `royalty-type`, `royalty-apply`, `royalty-confirm(-action)`, `royalty-no-role`, `royalty-invalid`; `contract-state`, `unpause-action`; `funds-balance`, `funds-withdrawable`, `funds-withdraw`, `funds-confirm(-action)`, `funds-treasury`, `funds-paused`; `roles-grant`, `roles-revoke`, `roles-transfer`, `roles-accept`, `roles-pending-owner`, `roles-confirm(-action)` |
| Login / MFA | `/admin` | `admin-username`, `admin-password`, `admin-sign-in`, `admin-mfa-verify`, `admin-mfa-alt`, `auth-error`, `totp-qr-generate`, `totp-qr-image`, `rotate-mfa` |
| Asistente IA | `/asistente` + dock global | `assistant-launcher`, `assistant-panel`, `assistant-input`, `assistant-send`, `assistant-suggestions`, `assistant-new-chat`, `assistant-loading`, `assistant-retry`, `assistant-unavailable` |
| Degradación / pausa global | global | `degraded-state`, `retry`, `contract-paused`, `evidence-missing`, `error-banner`, `empty-state` |

---

## 6. Puntos de integración de cartera (con ruta:línea)

| Punto | Mecanismo | Evidencia |
|---|---|---|
| Descubrimiento EIP-6963 | conector `injected()` de wagmi con descubrimiento multi-proveedor; TODAS las carteras anunciadas aparecen en el chooser | `apps/web/src/lib/wallet-connectors.ts:9-12,75`; `WalletChooser.tsx:14-35` |
| Metamask preferida por rdns | `METAMASK_RDNS = "io.metamask"`, comparado por id/rdns/nombre | `wallet-connectors.ts:97-109,119-127` |
| Deduplicación del injected | el `injected()` declarado se oculta si ya hay carteras descubiertas | `wallet-connectors.ts:136-141` |
| Coinbase Wallet | conector oficial wagmi `coinbaseWallet({appName, preference:"all"})`, sin CDP | `wallet-connectors.ts:76` |
| WalletConnect v2 | conector condicionado a `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` (sin valor ⇒ sin conector ni UI); QR modal del propio WC | `wallet-connectors.ts:14-17,29-33,65-83`; `app/providers.tsx:17-19`; `infra/docker/cloudbuild.yaml:20,36`; projectId del piloto en `infra/gcp/gcp-env.sh:57` |
| Cambio de red con fallback add | `eth_chainId` → `wallet_switchEthereumChain` → 4902 ⇒ `wallet_addEthereumChain` + reintento; nunca lanza | `apps/web/src/lib/wallet-chain.ts:37-78` |
| Eventos de cuenta/cadena | wagmi (`useAccount`/`useChainId`); al cambiar identidad se invalidan todas las consultas | `useOnboarding.ts:32-56` |
| Red incorrecta observable | `isWrongNetwork = connected && chainId !== activeChain.id` → banner `wrong-network` | `useOnboarding.ts:67`; `WalletBar.tsx:54-77` |
| Firma EIP-712 (resguardo) | dominio `QR_REDOWNLOAD_DOMAIN` + `verifyingContract` + chainId; types `TicketAuthorization`; TTL 120 s; nonce de servidor | `components/my-nights/useTicket.ts:26-98`; servidor: `lib/ticket-ownership.ts:62-150` |
| Firma EIP-712 (operaciones) | dominio `HotelOperations` v1, acciones ROOM_BLOCK/UNBLOCK, PREVENTIVE_TASK, INSPECTION, AREA_LOG, CONFIG | `packages/shared/src/constants.ts:107-118`; `lib/mantenimiento/signatures.ts`; `packages/contracts/src/HotelOperations.sol` |
| Envío de tx verificada | `useSendTransaction` con calldata pre-construido y destinatario fijado a `contractAddress` (D-07) | `components/buy/useBuyNight.ts:52-58`; `buy/verifiedTxRequest.ts` |
| Recibo y estados | `useWaitForTransactionReceipt` + clasificación pura `classifyBuyOutcome` (revert vs recibo ilegible) | `useBuyNight.ts:60-77`; `buy/buyOutcome.ts` |
| Esquema de firma de fees | EIP-1559 con fees explícitos (baseFee 0 en Anvil) / `gasPrice ≥ 1000 wei` | `packages/shared/src/constants.ts:19-23`; `.env.example` (`MINT_TX_GAS_PRICE_WEI`) |
| Escaneo de eventos | `getLogs` paginado desde bloque de despliegue; fuente única ADR-09 | `config/chain.ts:34-64`; `lib/nights.ts` (paginatedLogs) |
| Previsión de explorador | sin explorador ⇒ recibo degrada a hash + copiar; configurable `NEXT_PUBLIC_BLOCK_EXPLORER_URL` | `config/chain.ts:74-77,108-112` |
| E2E de cartera existente | spec Playwright `wallet-publicacion.spec.ts`; wallet headless EIP-1193 inyectada (`e2e-wallet-buy.mjs`); lanzamiento de MetaMask real para aceptación (`launch-metamask.mjs`) | `apps/web/e2e/wallet-publicacion.spec.ts`; `apps/web/scripts/e2e-wallet-buy.mjs`; `apps/web/scripts/launch-metamask.mjs` |

**Cuentas de prueba (verificado en `RepoTecnico/BaseOperaciones/cuentas_anvil.md`):** 10 cuentas deterministas Anvil (HD `m/44'/60'/0'/0/i`) reseteadas a **10.000 ETH** el 2026-11-17 vía `anvil_setBalance` sin reset del nodo (sección «Registro de reinicio de saldos (2026-11-17)», líneas 199-210); contratos Hotel y Auction intactos. Roles on-chain en el despliegue vigente: cuenta 0 = operadora del panel (DEFAULT_ADMIN + MINTER + BURNER + TREASURER + RECEPTION + PAUSER, es `treasury()`), cuenta 1 = MINTER, cuenta 2 = BURNER, cuenta 3 = RECEPTION, cuentas 4-9 = huéspedes sin roles. **[SUPUESTO]** Que el mnemonic es el estándar de Anvil («test … junk»): el repo no contiene las palabras (solo el secreto `blockchain-anvil-mnemonic` y las claves 0-3 en `.env.example`), y la batería usará `E2E_TEST_SEED_PHRASE` con ESTE mnemonic de prueba según lo acordado.

---

## 7. Wallets soportadas vs. catálogo del mercado

Soporte REAL en el código (lo único que la dApp ofrece): plan `["injected", "coinbase", ("walletconnect")]` (`wallet-connectors.ts:65-70`).

| Wallet del mercado | ¿Cómo entra? | Evaluación |
|---|---|---|
| **MetaMask** (Chrome/Firefox/Edge/Android) | EIP-6963 con rdns `io.metamask`; es la preferida del botón conectar; en Android vía WalletConnect v2 (sin deep-link propio en el código) | ✔ plena, objetivo primario de interoperabilidad |
| **Rabby** (extensiones) | EIP-6963 genérico: cualquier cartera anunciada se lista y es elegible (`visibleWalletConnectors`) | ✔ soportada por el mecanismo genérico; **[SUPUESTO]** sin prueba específica previa |
| **Brave Wallet / Zerion / otras inyectadas** | EIP-6963 genérico | ✔ mismas condiciones que Rabby |
| **Coinbase Wallet** (extensión/móvil) | conector oficial dedicado | ✔ plena; en móvil vía el flujo del conector |
| **WalletConnect v2 (cualquier app móvil: Trust, MetaMask móvil, Rabby móvil…)** | conector condicionado al projectId; el projectId del piloto está inyectado en los builds GCP (`gcp-env.sh:57`), pero **en local no hay .env con valor** | ✔ condicionada al entorno: la batería debe verificar en runtime si el conector aparece |
| **Phantom** | sin referencia en el código; su soporte EVM sería vía EIP-6963 genérico (extensión) o WalletConnect (móvil). **No hay deep-link `phantom://` propio** | ⚠ soporte heredado del mecanismo genérico: se prueba @modo:simulada si no es seleccionable; **[SUPUESTO]** la extensión de Phantom se anuncia por EIP-6963 con rdns `app.phantom` y aparecería en el chooser |
| **Trust Wallet** | sin deep-link `trust://` propio; extensión Chromium vía EIP-6963 genérico, Android vía WalletConnect v2 | ⚠ mismo tratamiento que Phantom |
| **OKX, Exodus…** | idem: cualquier proveedor EIP-1193 descubierto | ⚠ genérico, sin pruebas dedicadas |
| **Wallet «del proyecto»** | el proyecto NO tiene app/extensión propia: la wallet del proyecto es la **dApp web** (`apps/web`) + la wallet headless EIP-1193 de los E2E (`e2e-wallet-buy.mjs`) | ✔ objetivo primario obligatorio en todas las plataformas |

Regla aplicable a la batería (Fase 2+): los objetivos @wallet:metamask/@wallet:rabby/@wallet:coinbase corren @modo:real en extension-chrome; WalletConnect y las wallets sin automatización desde tienda oficial (Phantom/Trust/OKX móvil) corren @modo:simulada o manual, y las dependencias ausentes se marcan **BLOCKED**, nunca FAIL.

---

## 8. Mapa rápido de trazabilidad (para FASE 1)

Requisitos ya documentados que la batería debe cubrir con REQ-WALLET-NN: RF-01 (catálogo), RF-04 (cambio de red), RF-07/RF-40 (resguardo, menú wallet), RF-08 (royalty), RF-11 (WalletConnect), RF-13 (subastas), RF-21 (faucet), RF-37 (push), CU-01…CU-17, CU-PR-01, CU-40. Fuentes: `docs/CASOS-DE-USO.md`, `docs/MATRIZ-TRAZABILIDAD.md`, `docs/REQUISITOS.md`, `docs/SRS.md` (§9 restricciones).

---

## 9. Supuestos [SUPUESTO] para confirmación

1. **Mnemonic de prueba**: el proyecto no guarda las palabras en el repo; se asume que el secreto `blockchain-anvil-mnemonic` es el mnemonic estándar determinista de Anvil y que `E2E_TEST_SEED_PHRASE` se poblará con él (cuentas 0-9, 10.000 ETH tras el reset 2026-11-17). Confirmar antes de FASE 5.
2. **Check-in como sub-estado**: `computeNightState` no expone el estado EN_CHECKIN; se asume que para la batería el check-in se observa con `isCheckedIn(tokenId)` + desaparición del mercado, no como estado del enumerado.
3. **Phantom/Trust/OKX**: se asume que sus extensiones/móviles se integran solo por los mecanismos genéricos (EIP-6963 / WalletConnect v2) y que no hay código específico de deep-links para ellos (no se encontró `metamask://`, `trust://`, `cbwallet://` ni `phantom://` en `apps/web/src`).
4. **WalletConnect activo**: el projectId del piloto (`de053d…`) está como valor por defecto en `infra/gcp/gcp-env.sh:57` para los builds GCP, pero no en `.env` local; se asume que en el entorno de la batería (proxy Cloud Run) el conector WalletConnect aparece en el chooser. Verificar en runtime; si no, escenarios WC → BLOCKED.
5. **Faucet activo en el entorno de pruebas**: `NEXT_PUBLIC_FAUCET_ADDRESS` debe estar inyectado en el build objetivo para que exista el botón; en un build sin él, los escenarios de faucet se marcarán N/A (no FAIL).
6. **Quema manual**: se asume que el entorno de pruebas tiene `RELAYER_WALLET_PRIVATE_KEY` configurado; sin él, `POST /api/admin/expired/burn` responde 503 y los escenarios del botón Quemar son BLOCKED por dependencia.
7. **TOTP de operadores**: se asume que en la batería se aprovisionan operadores de prueba con `pnpm --filter @hotel/shared provision:admin` y que los códigos TOTP se leen del otpauth:// impreso (no hay usuario/contraseña embebidos en el repo desde M3).
8. **Estado de la red**: se asume que el Anvil global (100.85.239.67:8545) y el proxy público están vivos en el momento de ejecutar y que los contratos vigentes siguen siendo los registrados en `deployments/` (bloques 112677/112785). Si se redespliega, la batería debe re-leer los registros.
9. **Pago con tarjeta / fiat**: existe una vía off-chain (`/api/fiat/session`, paquete `fiat-onramp`, `docs/FIAT-ONRAMP.md`) que no se analizó a fondo; se asume que queda FUERA del alcance de la batería de wallet (o como caso alternativo aparte). Confirmar alcance.
10. **Resguardo en pases móviles**: Apple/Google Wallet (`/api/wallet/pass/*`) requieren certificados VAPID/APPLE/GOOGLE configurados; se asume que si no lo están, esos escenarios son BLOCKED, y que el resguardo web (QR) es el camino primario a probar.
11. **Roles del panel**: para los escenarios de back-office firmantes (mint, royalty, pausa, fondos) se asume que la cartera del operador conectada tiene los roles vigentes (en el despliegue actual, la cuenta 0 los tiene todos); las cuentas hot 1/2/3 solo firman server-side.
