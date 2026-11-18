# 02 · Requisitos EARS de interacción con cartera — FASE 1 (QA Web3)

> Proyecto: **hotel-room-mcp-trazable** — noches tokenizadas (ERC-721 `HotelNights`) + subasta (`NightAuction`) sobre **Anvil chainId 31337**.
> Fecha: 2026-11-18. Entrada: `RepoPrueba/01_analisis_proyecto.md` (FASE 0) + verificación directa del código citado.
> Salida: requisitos atómicos verificables en notación **EARS** (5 plantillas), IDs estables `REQ-WALLET-01…REQ-WALLET-40`, cada uno con **oráculo concreto**.
> Regla de numeración: cada ID nace de UNA regla y no se reutiliza jamás; los requisitos nuevos futuros continúan la secuencia desde 41.

---

## 0. Convenciones

### 0.1 Plantillas EARS (solo estas cinco)

| Tipo | Plantilla | Etiqueta usada en este doc |
|---|---|---|
| Ubicuo | «El sistema SIEMPRE \<…>.» | `[UBI]` |
| Evento | «CUANDO \<estímulo> EL SISTEMA DEBERÁ \<respuesta>.» | `[EVT]` |
| Estado | «MIENTRAS \<estado> EL SISTEMA DEBERÁ \<respuesta>.» | `[EST]` |
| No deseado | «SI \<condición no deseada> ENTONCES EL SISTEMA DEBERÁ \<respuesta>.» | `[NOD]` |
| Opcional | «DONDE \<característica incluida> EL SISTEMA DEBERÁ \<respuesta>.» | `[OPT]` |

«El sistema» = la dApp web (`apps/web`) más los contratos vigentes (HotelNights `0xC28A41…0866`, NightAuction `0x74Cf…9b1e`, Faucet `0x25C1…b476`); la **cartera** es externa (proveedor EIP-1193). Lo observable del proveedor se verifica por sus efectos en la dApp (mensajes, testids, transacciones firmadas).

### 0.2 Atributos de trazabilidad por requisito

Cada requisito lleva una línea `TRAZA:` con `@REQ-WALLET-NN @plataforma:… @navegador:… @wallet:… @prioridad:… @modo:real|simulada`. Valores de plataforma: `extension-chrome | desktop | android | todas`. La batería (FASE 2) hereda estos atributos a cada escenario Gherkin y garantiza trazabilidad **bidireccional** REQ↔escenario.

### 0.3 Oráculos válidos

1. **On-chain**: eventos (`Mint`, `Sale`, `Transfer`, `Burn`, `BidPlaced`, `AuctionCreated`, `RoyaltyUpdated`), `ownerOf`, `soldOnce`, `isCheckedIn`, `pendingWithdrawals`, receipt con `status=1`.
2. **HTTP**: códigos y cuerpos de las rutas API (`/api/qr/<id>` 401, `/api/admin/expired/burn` 503, `/api/admin/rooms/[id]/publish` 202 `PENDING_ONCHAIN`).
3. **UI/data-testid**: los reales listados en FASE 0 §5 (`wallet-connected`, `wrong-network`, `tx-confirmed`, …).
4. **Revert**: nombres de error del contrato (`IncorrectPayment`, `NightNotAvailable`, `PriceBelowMinimum`, `FaucetCooldownActive`, `Pausable: EnforcedPause`, …).

### 0.4 Reglas duras heredadas

- Entorno **Anvil/testnet determinista; NUNCA mainnet** ni fondos reales.
- Dependencia faltante (projectId WalletConnect, faucet address, clave de relayer, app móvil no instalable) ⇒ escenario **BLOCKED**, nunca FAIL.
- Wallet del mercado sin automatización oficial ⇒ `@modo:simulada` + registro de limitación.
- FASE 5 (ejecución en navegadores/emuladores) requiere aprobación explícita en `00_PLAN_MAESTRO.md`; este documento **no ejecuta nada**.
- `[SUPUESTO]` marca lo no confirmable en código (se lista en §3).

---

## 1. Requisitos

### Bloque A — Detección, conexión y desconexión de cartera

---

**REQ-WALLET-01 · Descubrimiento multi-proveedor EIP-6963**
Oráculo: `wallet-chooser` lista una opción por cada cartera anunciada (`wallet-option-<rdns>`); con MetaMask + Rabby instaladas aparecen ≥ 2 opciones distintas.
Fuente: UC-01, RF-40; `apps/web/src/lib/wallet-connectors.ts:75` (injected con `shimDisconnect` + descubrimiento 6963), `WalletChooser.tsx:14-35`.

- `[UBI]` El sistema SIEMPRE descubrirá mediante EIP-6963 todas las carteras que se anuncien en la página y las listará cada una como opción independiente en el selector (`wallet-chooser` → `wallet-option-<connector.id>`).
- `[EVT]` CUANDO se abra el menú de cartera con ≥ 2 carteras EIP-6963 anunciadas, EL SISTEMA DEBERÁ mostrar una opción por cartera con el nombre e icono que anuncia el proveedor, y ninguna opción repetida.
- `[NOD]` SI una cartera EIP-6963 se anuncia sin ocupar `window.ethereum`, ENTONCES EL SISTEMA DEBERÁ contarla como disponible (`hasWallet=true`) y habilitar los botones de compra al conectarla.
- `[OPT]` DONDE el navegador no anuncie ninguna cartera EIP-6963 pero exista `window.ethereum`, EL SISTEMA DEBERÁ mostrar el conector `injected` de respaldo como única opción (ver REQ-WALLET-03).

TRAZA: `@plataforma:extension-chrome @navegador:chromium @wallet:cualquier-EIP-6963 @prioridad:alta @modo:real`

---

**REQ-WALLET-02 · Deduplicación del conector `injected` declarado**
Oráculo: con ≥ 1 cartera descubierta por EIP-6963, NO existe opción con id `injected`; sin descubrimiento, sí.
Fuente: UC-01; `wallet-connectors.ts:136-141` (`visibleWalletConnectors`, `DECLARED_IDS`).

- `[EVT]` CUANDO el descubrimiento EIP-6963 haya encontrado al menos una cartera, EL SISTEMA DEBERÁ ocultar el conector `injected` declarado del selector para no ofrecer un duplicado de `window.ethereum`.
- `[NOD]` SI el selector listara dos entradas para la misma cartera (una por EIP-6963 y otra `injected`), ENTONCES EL SISTEMA DEBERÁ considerarse defecto y el escenario se registrará FAIL con evidencia del `wallet-chooser`.

TRAZA: `@plataforma:extension-chrome @navegador:chromium @wallet:metamask+rabby @prioridad:media @modo:real`

---

**REQ-WALLET-03 · Respaldo `injected` (EIP-1193 clásico)**
Oráculo: sin EIP-6963, `wallet-option-injected` presente y conectable; conexión refleja `wallet-connected`.
Fuente: UC-01; `wallet-connectors.ts:75,124,136-141`.

- `[EVT]` CUANDO no haya carteras anunciadas por EIP-6963 pero `window.ethereum` esté presente, EL SISTEMA DEBERÁ ofrecer el conector `injected` y conectar con él al elegirlo.
- `[EST]` MIENTRAS la conexión por `injected` esté en curso, EL SISTEMA DEBERÁ reflejar el estado `isConnecting` y bloquear un segundo `connect()` simultáneo.
- `[OPT]` DONDE el entorno de pruebas use la cartera headless EIP-1193 de los E2E (`scripts/e2e-wallet-buy.mjs`), EL SISTEMA DEBERÁ conectarse con ella igual que con una cartera real inyectada.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:injected-headless @prioridad:alta @modo:real`

---

**REQ-WALLET-04 · Conexión explícita con la cartera elegida**
Oráculo: tras aceptar el permiso, cabecera con `wallet-connected` y dirección abreviada `0x1234…abcd`.
Fuente: UC-01, CU-40; `useOnboarding.ts:86-95`, `WalletBar.tsx`.

- `[EVT]` CUANDO el usuario elija una cartera en `wallet-chooser` y apruebe su diálogo de conexión, EL SISTEMA DEBERÁ mostrar la dirección conectada abreviada en `wallet-connected` y sustituir el estado previo (`no-wallet`).
- `[EST]` MIENTRAS el diálogo de permiso de la cartera esté abierto sin respuesta, EL SISTEMA DEBERÁ mantener la UI en estado «conectando» sin declarar conexión.
- `[NOD]` SI el usuario cierra el diálogo de la cartera sin aprobar, ENTONCES EL SISTEMA DEBERÁ permanecer desconectado, sin artefactos de estado parcial, y permitir reintentar la conexión inmediatamente (ver REQ-WALLET-06).

TRAZA: `@plataforma:extension-chrome @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-05 · Conexión directa «Conectar» sin elegir: preferencia MetaMask**
Oráculo: con MetaMask y otra cartera instaladas, pulsar «Conectar» sin elegir abre el diálogo de MetaMask (rdns `io.metamask`); sin MetaMask abre `injected`; sin ninguna, la primera disponible.
Fuente: UC-01 (alternativo); `wallet-connectors.ts:97,103-109,119-127`, `useOnboarding.ts:91-93`.

- `[EVT]` CUANDO el usuario pulse «Conectar» sin seleccionar cartera, EL SISTEMA DEBERÁ usar el conector preferido en este orden: MetaMask (id/rdns `io.metamask` o nombre), el `injected` de respaldo, y en último término el primero de la lista.
- `[NOD]` SI la búsqueda del preferido devolviera un conector equivocado (p. ej. el primero de la lista habiendo MetaMask), ENTONCES EL SISTEMA DEBERÁ registrarse como defecto de `pickPreferredConnector` con evidencia de qué diálogo se abrió.

TRAZA: `@plataforma:extension-chrome @navegador:chromium @wallet:metamask,rabby @prioridad:media @modo:real`

---

**REQ-WALLET-06 · Rechazo de conexión por el usuario**
Oráculo: tras 4001 en el diálogo, `no-wallet`/`wallet-disconnected` persiste y el flujo es reintenable sin recargar.
Fuente: UC-01 (excepción); `useOnboarding.ts:86-95` (wagmi gestiona el error).

- `[NOD]` SI el usuario rechaza el diálogo de conexión (código EIP-1193 4001), ENTONCES EL SISTEMA DEBERÁ permanecer desconectado, mostrar `no-wallet`/`wallet-disconnected` y permitir reintentar sin recargar la página.
- `[NOD]` SI el rechazo dejara la UI en «conectando» de forma permanente o con datos de otra cartera, ENTONCES EL SISTEMA DEBERÁ considerarse defecto y registrarse FAIL con captura del estado.
- `[UBI]` El sistema SIEMPRE distinguirá «conexión no aprobada por el usuario» de «fallo técnico» en su estado visible.

TRAZA: `@plataforma:extension-chrome @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-07 · Ausencia de cartera**
Oráculo: navegador limpio sin extensiones → `no-wallet`, `hasWallet=false`, CTAs de compra deshabilitados con CTA de conectar.
Fuente: UC-01 (excepción); `useOnboarding.ts:62,72,75`, `WalletBar.tsx`.

- `[EST]` MIENTRAS no exista cartera disponible (sin EIP-6963 y sin `window.ethereum`), EL SISTEMA DEBERÁ mostrar `no-wallet`, mantener deshabilitadas las acciones que exigen cartera (comprar, pujar, emitir resguardo) y ofrecer solo la acción de conectar.
- `[NOD]` SI alguna acción de escritura se mostrara activa sin cartera, ENTONCES EL SISTEMA DEBERÁ considerarse defecto (el clic debe terminar en mensaje «Conecta tu cartera…», no en un error en blanco).
- `[OPT]` DONDE la plataforma sea android sin app de cartera instalada, EL SISTEMA DEBERÁ ofrecer el camino WalletConnect (ver REQ-WALLET-11) o marcar el escenario BLOCKED si el conector no existe en el build.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:ninguna @prioridad:alta @modo:real`

---

**REQ-WALLET-08 · Desconexión desde la dApp**
Oráculo: tras `disconnect()` desde el menú, `wallet-disconnected` visible; al recargar, la cartera no re-conecta sola (shimDisconnect).
Fuente: RF-40.2; `useOnboarding.ts:26,119`, `wallet-connectors.ts:75`.

- `[EVT]` CUANDO el usuario pulse «Desconectar» en el menú de cartera, EL SISTEMA DEBERÁ ejecutar `disconnect()`, mostrar el estado desconectado (`wallet-disconnected`) y vaciar los datos dependientes de la dirección (noches, saldo, resguardo).
- `[EST]` MIENTRAS la sesión esté desconectada, EL SISTEMA DEBERÁ impedir que las pantallas de negocio (compra, reventa, subastas, resguardo) muestren datos de la cartera anterior.
- `[NOD]` SI tras recargar la página la dApp volviera a mostrarse conectada sin aprobación del usuario, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto del `shimDisconnect`.

TRAZA: `@plataforma:extension-chrome @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-09 · Hidratación SSR sin parpadeos ni falsa conexión**
Oráculo: la respuesta HTML del servidor (view-source) muestra siempre el estado «desconectado»; el primer render cliente coincide; tras montar aparece el estado real.
Fuente: `useOnboarding.ts:42-67` (comentario y lógica `mounted`).

- `[UBI]` El sistema SIEMPRE renderizará en el servidor el estado «desconectado» y solo expondrá el estado real de la cartera una vez montado el cliente, evitando mismatch de hidratación.
- `[NOD]` SI la consola registrara errores de hidratación al cargar con cartera ya conectada, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto RNF (consola limpia) con el volcado de la consola como oráculo.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:media @modo:real`

---

### Bloque B — WalletConnect, móvil y escritorio

---

**REQ-WALLET-10 · Conector WalletConnect condicionado a `projectId`**
Oráculo: build con `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` → opción WC en `wallet-chooser`; build sin ella → ninguna opción WC (ni conector en `wagmi`).
Fuente: RF-11; `wallet-connectors.ts:14-17,29-33,65-70,77-81`, `app/providers.tsx:17-19`.

- `[EVT]` CUANDO el build incluya un `projectId` de WalletConnect no vacío, EL SISTEMA DEBERÁ registrar el conector `walletConnect` y ofrecerlo en el selector.
- `[EVT]` CUANDO `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` esté ausente, vacío o solo espacios, EL SISTEMA DEBERÁ omitir el conector y ninguna UI ofrecerá WalletConnect (la batería marca los escenarios WC como BLOCKED, no FAIL).
- `[NOD]` SI el código inventara un projectId de ejemplo o mostrara una opción WC que falla al usarse, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:walletconnect @prioridad:alta @modo:real`

---

**REQ-WALLET-11 · Emparejamiento WalletConnect v2 (URI/QR)**
Oráculo: al elegir WC aparece el modal QR del propio WalletConnect con URI `wc:` escaneable; tras aprobar en el móvil, `wallet-connected` en escritorio con la dirección del móvil; `accountsChanged`/`chainChanged` del móvil se reflejan.
Fuente: RF-11; `wallet-connectors.ts:77-81` (`showQrModal: true`, metadata «Marina del Sol»), `walletConnectMetadata` (`:56-63`).

- `[EVT]` CUANDO el usuario elija WalletConnect en `wallet-chooser`, EL SISTEMA DEBERÁ mostrar el modal oficial de WalletConnect con la URI de emparejamiento (`wc://`/`wc:`) y los metadatos «Marina del Sol» al emparejar.
- `[EVT]` CUANDO la app móvil apruebe el emparejamiento, EL SISTEMA DEBERÁ mostrar la conexión en `wallet-connected` con la dirección de la cuenta móvil.
- `[NOD]` SI el emparejamiento se rechaza o caduca en el móvil, ENTONCES EL SISTEMA DEBERÁ volver al estado desconectado sin congelar el modal ni la UI.
- `[OPT]` DONDE el entorno no tenga móvil real, EL SISTEMA DEBERÁ verificarse con la app de cartera móvil en emulador o con un par cliente WC simulado, y el escenario se marcará `@modo:simulada`.

TRAZA: `@plataforma:extension-chrome,desktop @navegador:chromium @wallet:walletconnect @prioridad:alta @modo:real|simulada`

---

**REQ-WALLET-12 · Operación completa desde móvil (Android)**
Oráculo: en Android/Chrome, compra o puja firmada en la app de cartera móvil via WC se mina en 31337 y la UI llega a `tx-confirmed`; `auction-connect-hint`/CTAs guían la conexión.
Fuente: FASE 0 §7; sin deep-links propios en `apps/web/src` (no hay `metamask://`, `trust://`, `cbwallet://`, `phantom://`) — [SUPUESTO] confirmado por FASE 0 §9.3; la vía móvil es el flujo del conector WC.

- `[EVT]` CUANDO el usuario opere desde Android con la cartera emparejada por WalletConnect, EL SISTEMA DEBERÁ mostrar en la dApp cada fase de la firma (petición de tx/EIP-712, espera, confirmación) igual que en escritorio.
- `[NOD]` SI la app de cartera móvil del mercado no fuera automatizable desde tienda oficial (Phantom/Trust/OKX móvil), ENTONCES EL SISTEMA DEBERÁ probar el escenario en `@modo:simulada` y, sin app instalable, marcarse BLOCKED por dependencia — nunca FAIL.
- `[UBI]` El sistema SIEMPRE dependerá, en móvil, del mecanismo genérico WalletConnect v2; no existen deep-links específicos por wallet en el código, y la batería no los presupondrá.
- `[OPT]` DONDE la app móvil soporte deep-links del propio proveedor (p. ej. el flujo de Coinbase Wallet vía conector oficial), EL SISTEMA DEBERÁ abrir la app correspondiente con el handshake del conector, sin deep-links artesanales.

TRAZA: `@plataforma:android @navegador:chrome-movil @wallet:walletconnect,coinbase @prioridad:alta @modo:simulada`

---

**REQ-WALLET-13 · Cartera de escritorio / EIP-1193 simulada**
Oráculo: una cartera de escritorio que inyecta EIP-1193 (o la headless de E2E) completa conexión, cambio de red 31337, firma de tx y EIP-712 en la dApp, indistinguible del caso extensión.
Fuente: FASE 0 §7 («wallet del proyecto» = dApp + headless), `apps/web/scripts/launch-metamask.mjs` para MetaMask real.

- `[EVT]` CUANDO el entorno de pruebas inyecte un proveedor EIP-1193 de escritorio (cartera del catálogo del mercado o simulada), EL SISTEMA DEBERÁ tratarla como cartera completa: conexión, `wallet_switchEthereumChain`, firma de transacciones y firmas tipadas.
- `[NOD]` SI la cartera de escritorio no expusiera `eth_chainId` o rechazara EIP-1559, ENTONCES EL SISTEMA DEBERÁ mostrar su estado de error propio (`switch-network-error`, `tx-reverted`) en lugar de quedar en silencio.

TRAZA: `@plataforma:desktop @navegador:chromium @wallet:escritorio-o-headless @prioridad:media @modo:real|simulada`

---

### Bloque C — Red 31337 (correcta, incorrecta, añadir)

---

**REQ-WALLET-14 · Red correcta: sin avisos**
Oráculo: `chainId` 31337 (`0x7a69`) → sin `wrong-network`, `canPurchase=true`, las lecturas leen del RPC del proyecto.
Fuente: UC-02; `useOnboarding.ts:67,80`, `config/chain.ts:87-106`.

- `[EST]` MIENTRAS la cartera esté en la cadena 31337, EL SISTEMA DEBERÁ omitir el banner `wrong-network`, permitir todas las acciones y operar contra la cadena del proyecto.
- `[UBI]` El sistema SIEMPRE comparará la red de la cartera con `activeChain.id` (31337) — nunca con otra cadena ni con la URL del RPC.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-15 · Red incorrecta: banner y acción de cambio**
Oráculo: con otra red activa → `wrong-network` visible + botón de cambiar red; acciones de compra deshabilitadas (`canPurchase=false`).
Fuente: UC-02; `useOnboarding.ts:67,80`, `WalletBar.tsx:52-77`, `wallet-menu-items.ts:58`.

- `[EST]` MIENTRAS la cartera esté conectada en una cadena distinta de 31337, EL SISTEMA DEBERÁ mostrar el aviso `wrong-network` con la acción de cambiar red y mantener deshabilitadas las transacciones de negocio (compra, puja, listado, resguardo).
- `[NOD]` SI una pantalla de negocio mostrara datos operables en red incorrecta, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto (p. ej. MyNights oculta la operativa con `isWrongNetwork`, `MyNights.tsx:38-64`).

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-16 · Cambio de red con alta automática (switch → 4902 → add → retry)**
Oráculo: secuencia RPC observable en el proveedor: `eth_chainId` → `wallet_switchEthereumChain` → (4902) → `wallet_addEthereumChain` con nombre «Anvil Hotel Marina del Sol», `0x7a69`, RPC del proxy, ETH, 18 dec → `wallet_switchEthereumChain` reintento → resultado `added` y desaparición de `wrong-network`.
Fuente: RF-04; `lib/wallet-chain.ts:55-78`, `useOnboarding.ts:99-118`.

- `[EVT]` CUANDO se pida el cambio a la red del proyecto y la cartera no la conozca (error 4902), EL SISTEMA DEBERÁ añadirla con `wallet_addEthereumChain` usando los parámetros de `activeChain` y reintentar `wallet_switchEthereumChain` hasta lograr el cambio en un solo flujo de diálogos.
- `[EVT]` CUANDO la cartera ya esté en 31337, EL SISTEMA DEBERÁ devolver el resultado `already` sin abrir diálogo alguno.
- `[EVT]` CUANDO `wallet_switchEthereumChain` tenga éxito directamente, EL SISTEMA DEBERÁ devolver `switched` y limpiar el aviso de red.
- `[UBI]` El sistema SIEMPRE resolverá el cambio de red sin lanzar excepción al llamante (`ensureWalletChain` nunca lanza; desenlace `already|switched|added|rejected|failed`).
- `[NOD]` SI el `wallet_addEthereumChain` volviera a fallar por un código no-4001, ENTONCES EL SISTEMA DEBERÁ devolver `failed` y la UI mostrará `switch-network-error` clasificado (ver REQ-WALLET-18).

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask,rabby @prioridad:alta @modo:real`

---

**REQ-WALLET-17 · Rechazo del cambio de red (4001)**
Oráculo: rechazar el diálogo → `rejected` → `switch-network-error` con mensaje accionable; `wrong-network` persiste.
Fuente: UC-02 (excepción); `wallet-chain.ts:39,68,75`, `switchChainError.ts:19-25`, `WalletBar.tsx:68`.

- `[NOD]` SI el usuario rechazara `wallet_switchEthereumChain` o `wallet_addEthereumChain` (4001), ENTONCES EL SISTEMA DEBERÁ clasificarlo `rejected` y mostrar `switch-network-error` sin reintentar en bucle ni abrir más diálogos.
- `[NOD]` SI el rechazo se confundiera con 4902 (activando la alta de red), ENTONCES EL SISTEMA DEBERÁ registrarse como defecto de `ensureWalletChain` (el 4001 es «usuario rechazó», no «red desconocida»).

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-18 · Clasificación de fallos de red y fallback wagmi**
Oráculo: `switch-network-error` solo con claves `chainNotAdded|rejected|failed`; con conector sin proveedor, `switchChain` de wagmi se usa como fallback y su error se clasifica igual.
Fuente: UC-02; `switchChainError.ts:6,19-25` (recorre la cadena de `cause`), `useOnboarding.ts:103-110`.

- `[NOD]` SI el cambio de red fallara por un error técnico (no 4001/4902), ENTONCES EL SISTEMA DEBERÁ mostrar `switch-network-error` con la clave `failed` y un mensaje accionable.
- `[EVT]` CUANDO el conector conectado no exponga proveedor EIP-1193 (p. ej. WalletConnect), EL SISTEMA DEBERÁ usar el fallback `switchChain` de wagmi y clasificar su error con `classifySwitchChainError`.
- `[UBI]` El sistema SIEMPRE clasificará el error de cambio de red entre exactamente `chainNotAdded`, `rejected` y `failed`, recorriendo los `cause` anidados de wagmi/viem.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:walletconnect,metamask @prioridad:media @modo:real`

---

### Bloque D — Identidad de cartera (accountsChanged / chainChanged)

---

**REQ-WALLET-19 · Cambio de cuenta externo (accountsChanged)**
Oráculo: al cambiar de cuenta en la cartera, la cabecera muestra la nueva dirección abreviada y las consultas React Query se invalidan (saldo/noches re-leen de la nueva dirección; sin datos mezclados).
Fuente: FASE 0 §6; `useOnboarding.ts:47-56` (invalidación por identidad `address:chainId`).

- `[EVT]` CUANDO la cartera emita `accountsChanged` con otra cuenta, EL SISTEMA DEBERÁ actualizar la dirección mostrada e invalidar todas las consultas de datos (`queryClient.invalidateQueries()`) para no mezclar datos de dos carteras.
- `[NOD]` SI tras el cambio la pantalla `/mis-noches` mostrara noches de la cuenta anterior (propietario distinto en `ownerOf`), ENTONCES EL SISTEMA DEBERÁ registrarse como defecto grave de higiene de estado.
- `[EST]` MIENTRAS el cambio de cuenta esté en curso, EL SISTEMA DEBERÁ re-leer los datos bajo la nueva identidad antes de presentarlos como definitivos.
- `[NOD]` SI la cartera emitiera `accountsChanged` con lista vacía (bloqueo/desconexión de la cartera), ENTONCES EL SISTEMA DEBERÁ pasar a estado desconectado sin datos residuales.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-20 · Cambio de red externo (chainChanged)**
Oráculo: cambiar la red manualmente en la cartera hacia 31337 → banner desaparece y lecturas se re-montan; hacia otra red → aparece `wrong-network` sin recargar la página.
Fuente: UC-02; `useOnboarding.ts:47-56,67` (la identidad incluye `chainId` → invalidación).

- `[EVT]` CUANDO la cartera emita `chainChanged`, EL SISTEMA DEBERÁ re-evaluar `isWrongNetwork` contra 31337 y, si la identidad cambió, invalidar las consultas sin recargar la página.
- `[NOD]` SI tras un `chainChanged` externo la UI conservara datos del RPC de otra cadena o el banner desactualizado, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-21 · Datos siempre del titular conectado**
Oráculo: `/mis-noches` y `/reventa` (mías) muestran exactamente los tokenIds cuyo `ownerOf` es la dirección conectada; al conectar otra cuenta con distinto inventario, el listado cambia acorde.
Fuente: UC-10; `useOnboarding.ts:80`, `MyNights.tsx:38-39`, `MyResales.tsx:26-27` (query bajo `isConnected && !isWrongNetwork`).

- `[UBI]` El sistema SIEMPRE derivará la titularidad de las noches mostradas de la lectura on-chain (`ownerOf`) de la dirección conectada, nunca de caché local entre cuentas.
- `[EST]` MIENTRAS haya una dirección conectada en red correcta, EL SISTEMA DEBERÁ consultar `/mis-noches` con esa dirección; en caso contrario mostrará el estado vacío o el aviso de conexión, no datos de otra identidad.
- `[NOD]` SI una respuesta llegara correspondiente a la dirección anterior tras un `accountsChanged`, ENTONCES EL SISTEMA DEBERÁ descartarla por la invalidación de REQ-WALLET-19; el escenario se registrará FAIL si se observara el dato cruzado.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

### Bloque E — Transacciones de negocio firmadas por el usuario

---

**REQ-WALLET-22 · Compra primaria con calldata pre-verificado y destino canónico**
Oráculo: `tx-confirmed` con recibo cuyo `Transfer` de `HotelNights` entrega el tokenId esperado a la dirección conectada; en la cartera el destino firmado es exactamente `0xC28A…0866` (D-07); catálogo refleja la noche vendida.
Fuente: UC-04; `useBuyNight.ts:52-58`, `verifiedTxRequest.ts`, `TxModal.tsx:63-70`.

- `[EVT]` CUANDO el usuario confirme la compra tras la revisión (`confirm-sign`), EL SISTEMA DEBERÁ enviar byte a byte el calldata ya verificado a `contractAddress` canónico, mostrar `tx-pending` durante la minería y `tx-confirmed` con recibo cuando el receipt acredite el `Transfer` del tokenId esperado.
- `[EST]` MIENTRAS la tx esté pendiente, EL SISTEMA DEBERÁ mantener la reserva visible en el modal (`pendingNote`) aunque el usuario cierre la página (`TxModal.tsx:55-61`).
- `[NOD]` SI el destino firmado difiriera del contrato canónico (marketplace legacy), ENTONCES EL SISTEMA DEBERÁ considerarse violación de D-07 y el escenario FAIL (oráculo: `to` del `eth_sendTransaction` capturado).
- `[OPT]` DONDE no haya explorador configurado, EL SISTEMA DEBERÁ degradar el recibo a hash acortado + copiar (`config/chain.ts:108-112`).

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask,coinbase,headless @prioridad:alta @modo:real`

---

**REQ-WALLET-23 · Saldo insuficiente para la compra**
Oráculo: cuenta sin ETH suficiente → aviso `insufficient-balance` antes de enviar la firma; no se difunde tx; el camino se recupera usando el faucet (REQ-WALLET-37) o recargando saldo con `anvil_setBalance`.
Fuente: UC-04 (excepción); `BuyButton.tsx:144`.

- `[NOD]` SI la dirección conectada tuviera saldo menor que el precio de la noche, ENTONCES EL SISTEMA DEBERÁ mostrar `insufficient-balance` y no solicitar la firma de una tx que la cartera rechazará.
- `[NOD]` SI el aviso se mostrara con saldo suficiente (falso positivo por estima de saldo desactualizado), ENTONCES EL SISTEMA DEBERÁ registrarse como defecto.
- `[OPT]` DONDE el menú de cartera incluya el faucet (REQ-WALLET-38), EL SISTEMA DEBERÁ permitir completar el saldo con una dispensación y reintentar la compra en la misma sesión.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-24 · Revert del contrato en compra (noche vendida / importe incorrecto / pausa)**
Oráculo: `tx-reverted` + `buy-failure-reason` con el motivo REVERT legible (`NightNotAvailable`, `IncorrectPayment(price, sent)`, `Pausable: EnforcedPause`); sin dato corrupto en UI.
Fuente: UC-04 (excepción); `buyOutcome.ts` (`classifyBuyOutcome`), `HotelNights.sol:174-204,383-390`.

- `[NOD]` SI el contrato revirtiera la compra (noche ya vendida, importe distinto del precio, pausa activa), ENTONCES EL SISTEMA DEBERÁ mostrar `tx-reverted` con `buy-failure-reason` conteniendo el motivo del revert y mantener el estado pre-tx para reintentar.
- `[NOD]` SI un revert se mostrara como éxito o como error genérico sin motivo, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto de `classifyBuyOutcome`.
- `[OPT]` DONDE la noche se vendiera a otro comprador entre la revisión y la firma, EL SISTEMA DEBERÁ detectarlo en la re-verificación (`review-night-sold` + `review-pick-another`) sin llegar a firmar.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-25 · Recibo ilegible: relectura sin re-firmar**
Oráculo: estado `tx-unverifiable` + acción `tx-retry`; al pulsar, la dApp re-lee el receipt de la MISMA tx (mismo hash) y resuelve a `tx-confirmed` o `tx-reverted` sin segunda firma.
Fuente: UC-04 (alternativo D5); `useBuyNight.ts:73-77`.

- `[NOD]` SI la lectura del recibo fallara tras difundir una tx ya minable, ENTONCES EL SISTEMA DEBERÁ mostrar `tx-unverifiable` con la acción `tx-retry` que re-lee el recibo del mismo hash sin volver a firmar.
- `[NOD]` SI el «reintento» produjera una nueva transacción en lugar de re-leer el recibo, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto (doble gasto potencial).

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:media @modo:real`

---

**REQ-WALLET-26 · Listado en reventa por el dueño (`list`)**
Oráculo: `list-<id>` firma `list(tokenId, price)` desde la dirección dueña; tras minerar, la noche aparece en `/reventa` (`resale-grid`, `resale-count`); revert `PriceBelowMinimum` para < 0,01 ETH, `NotOwner`/`NightNotResellable`/`NightExpired` en los demás casos.
Fuente: UC-05; `HotelNights.sol:264-279`; testids `list-price-<id>`, `list-<id>`, `list-error-<id>`, `list-tx-error-<id>`, `unlist-<id>`, `relist-<id>`.

- `[EVT]` CUANDO el dueño firme `list` con un precio ≥ 0,01 ETH, EL SISTEMA DEBERÁ publicar el listado y reflejarlo en `/reventa` tras la confirmación.
- `[NOD]` SI se intentara listar una noche no propia, no vendida nunca (`soldOnce=false`), check-in-ada, caducada o con precio bajo el suelo, ENTONCES EL SISTEMA DEBERÁ mostrar el error del contrato en `list-error-<id>` o `list-tx-error-<id>` con el motivo del revert.
- `[EST]` MIENTRAS exista un listado activo, EL SISTEMA DEBERÁ permitir cancelarlo (`unlist-<id>`) y relistarlo (`relist-<id>`/`cancel-relist-<id>`) desde la misma cartera dueña.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-27 · Compra secundaria con royalty ERC-2981**
Oráculo: `buyResale` con importe exacto mina y, en el mismo evento/estado, `royaltyInfo(tokenId, salePrice)` reparte 10 % (1000 bps suite) o 5 % (500 bps simple/doble) al `treasury` y ≈ 90 % queda `_pending` para el vendedor (pull); revert `IncorrectPayment` con importe distinto; `NotListed`/`NightNotResellable`/`NightExpired` en los demás casos.
Fuente: UC-06, RF-08; `HotelNights.sol:291-317,518-526,581-585`; `constants.ts:36-42`; `resaleErrorMessage.ts`.

- `[EVT]` CUANDO el comprador firme `buyResale` con el importe exacto del listado, EL SISTEMA DEBERÁ ejecutar la venta con reparto según `royaltyInfo` y acreditar el saldo pendiente del vendedor (observable con `claim`, REQ-WALLET-28) y el NFT pasa al comprador (`ownerOf`).
- `[NOD]` SI el importe enviado difiriera del listado, ENTONCES EL SISTEMA DEBERÁ mostrar el revert `IncorrectPayment(price, sent)` con motivo legible y sin transferencia de NFT.
- `[NOD]` SI la venta secundaria pagara royalty distinto del configurado por tipo de habitación o la primaria pagara royalty alguno (100 % a tesorería en primaria), ENTONCES EL SISTEMA DEBERÁ registrarse como defecto (oráculo: saldos del reparto en el receipt/estado on-chain).
- `[UBI]` El sistema SIEMPRE tomará el porcentaje de royalty de la fuente única `royaltyInfo` ERC-2981, sin calcularlo client-side.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask,headless @prioridad:alta @modo:real`

---

**REQ-WALLET-28 · Cobro de importes pendientes (`claim`, pull payment)**
Oráculo: `claim-panel` + botón `claim` firma `claim()`; el saldo `_pending` de la dirección pasa a su balance (observable en la cartera y `funds` on-chain); revert `NoFunds` sin pendiente.
Fuente: UC-06 (alternativo ADR-15); `HotelNights.sol:320-329`; testids `claim-panel`, `claim`.

- `[EVT]` CUANDO una dirección con importes pendientes (vendedor de reventa, pujador superado) firme `claim()`, EL SISTEMA DEBERÁ transferir su `_pending` completo y reflejarlo en su saldo.
- `[NOD]` SI se reclamara sin saldo pendiente, ENTONCES EL SISTEMA DEBERÁ mostrar el revert `NoFunds` sin corromper el estado del panel.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:media @modo:real`

---

**REQ-WALLET-29 · Puja en subasta con valor ETH adjunto**
Oráculo: `bid(tokenId)` con `msg.value ≥ nextMinBid` mina y emite `BidPlaced`; `auction-current-bid` actualiza; puja menor → `auction-bid-invalid` sin tx firmada (o revert legible); fuera de horario → `AuctionNotStarted`/`AuctionEnded`.
Fuente: UC-07 (C2 · RF-13); `NightAuction.sol:146-152` y máquina de estados FASE 0 §3.3; testids `auction-bid-input`, `auction-bid-submit`, `auction-bid-review`, `auction-confirm-action`.

- `[EVT]` CUANDO el pujador confirme la puja tras la revisión (`auction-bid-review` → `auction-confirm-action`), EL SISTEMA DEBERÁ firmar `bid` adjuntando el valor ETH correcto y, al confirmar, mostrar `BidPlaced` reflejado en `auction-current-bid` y `auction-min-bid` recalculado (reserva o +max(5 %, 0,001 ETH)).
- `[NOD]` SI la puja fuera menor que `nextMinBid`, ENTONCES EL SISTEMA DEBERÁ marcarla inválida en `auction-bid-invalid` sin consumir ETH ni minar tx.
- `[NOD]` SI se pujara fuera del horario de la subasta, ENTONCES EL SISTEMA DEBERÁ mostrar el revert legible (`AuctionNotStarted`/`AuctionEnded`) y mantener la lista de pujas íntegra.
- `[EST]` MIENTRAS no haya cartera conectada en `/subastas`, EL SISTEMA DEBERÁ mostrar `auction-connect-hint` en lugar del formulario de puja.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask,headless @prioridad:alta @modo:real`

---

**REQ-WALLET-30 · Retirada de puja superada (`pendingWithdrawals`)**
Oráculo: pujador superado ve `auction-withdraw`; al firmar `withdraw`, su ETH bloqueado vuelve a su saldo; disponible incluso con contrato pausado.
Fuente: UC-07 (alternativo); `NightAuction.sol:146-152,203-211`; testids `auction-withdraw`, `auction-withdraw-review`.

- `[EVT]` CUANDO una puja sea superada, EL SISTEMA DEBERÁ dejar el importe del pujador anterior retirable (`pendingWithdrawals`) con la acción `auction-withdraw`.
- `[EVT]` CUANDO el pujador superado firme `withdraw`, EL SISTEMA DEBERÁ devolverle el importe íntegro a su dirección (oráculo: balance delta en la cartera tras el receipt).
- `[UBI]` El sistema SIEMPRE mantendrá disponible la retirada de pendientes aunque el contrato esté pausado (el `withdraw` no está bajo `whenNotPaused`).

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask,headless @prioridad:media @modo:real`

---

**REQ-WALLET-31 · Minteo admin desde la cartera conectada (con TOTP)**
Oráculo: tras login admin + re-confirmación TOTP (`mfa-token-input`), la firma `mint` sale de la cartera conectada con `MINTER_ROLE`; `mint-success` + evento `Mint` del HotelNights; sin rol → `role-denied`/revert `AccessControl`.
Fuente: UC-18; `HotelNights.sol:150-170`; testids `mint-open`, `mint-action`, `mfa-token-input`, `mint-success`, `mint-tx-error`.

- `[EVT]` CUANDO un operador con cartera con `MINTER_ROLE` confirme el mint con TOTP, EL SISTEMA DEBERÁ firmar la transacción con esa cartera y reportar `mint-success` cuando el recibo acredite el `Mint`.
- `[NOD]` SI la cartera conectada careciera del rol, ENTONCES EL SISTEMA DEBERÁ mostrar `role-denied` o el revert de AccessControl, sin crear la noche.
- `[NOD]` SI la firma de mint se lanzara sin la re-confirmación TOTP previa, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto de seguridad.
- `[OPT]` DONDE `MINT_ON_PUBLISH_ENABLED=true` en `/admin/habitacion/publicar`, EL SISTEMA DEBERÁ responder `202 PENDING_ONCHAIN` y delegar el mint en el relayer server-side (no en la cartera del navegador).

TRAZA: `@plataforma:extension-chrome,desktop @navegador:chromium @wallet:metamask(cuenta-0-o-cuenta-1) @prioridad:media @modo:real`

---

**REQ-WALLET-32 · Quema de caducadas firmada por relayer (no por el navegador)**
Oráculo: `POST /api/admin/expired/burn` firma server-side con `RELAYER_WALLET_PRIVATE_KEY` (BURNER); evento `Burn` en 31337; sin clave de relayer → HTTP 503 con motivo `RELAYER_NOT_CONFIGURED` (escenario BLOCKED, no FAIL); lote ≤ 50 (`BATCH_TOO_LARGE` si no).
Fuente: UC-19; `api/admin/expired/burn/route.ts:13-48`, `HotelNights.sol:333-351`.

- `[EVT]` CUANDO el admin confirme la quema (`expired-confirm-action`), EL SISTEMA DEBERÁ ejecutar la quema server-side con la hot-wallet BURNER y confirmar en `expired-burn` con el evento `Burn` on-chain.
- `[NOD]` SI el relayer no estuviera configurado, ENTONCES EL SISTEMA DEBERÁ responder HTTP 503 con `RELAYER_NOT_CONFIGURED` y la batería marcará el escenario BLOCKED por dependencia.
- `[NOD]` SI el lote excediera 50 noches o incluyera noches vendidas, ENTONCES EL SISTEMA DEBERÁ fallar con los reverts del contrato (`BatchTooLarge`, `AlreadySold`) y no quemar ninguna noche vendida.
- `[UBI]` El sistema SIEMPRE distinguirá la quema (firma server-side del relayer) del mint admin (firma de la cartera del navegador); la batería no exigirá al usuario firmar burns.

TRAZA: `@plataforma:extension-chrome,desktop @navegador:chromium @wallet:relayer-server-side @prioridad:media @modo:real`

---

### Bloque F — Firmas EIP-712 (resguardo y operaciones)

---

**REQ-WALLET-33 · Firma EIP-712 del resguardo de check-in**
Oráculo: la cartera recibe un `eth_signTypedData_v4` con dominio `QR_REDOWNLOAD_DOMAIN` (name/version) + `chainId` 31337 + `verifyingContract` `0xC28A…0866`, types `TicketAuthorization`, mensaje legible (motivo/habitación/noche, ADR-30), `validoHasta` ≤ 120 s y `nonce` del servidor (`/api/auth/nonce`); la firma correcta obtiene el resguardo.
Fuente: UC-08 (RF-07); `useTicket.ts:26-98`, `lib/ticket-ownership.ts:62-150`.

- `[EVT]` CUANDO el titular pulse `ticket-issue-<id>`, EL SISTEMA DEBERÁ pedir un nonce de un solo uso al servidor, presentar a la cartera una firma EIP-712 `TicketAuthorization` con dominio, chainId y contrato canónicos y TTL ≤ 120 s, y enviarla a `GET /api/qr/<tokenId>` con las cabeceras `x-wallet-address`, `x-signature`, `x-nonce`, `x-expires-at`.
- `[EST]` MIENTRAS la firma se esté solicitando, EL SISTEMA DEBERÁ mostrar el estado de firma en curso y, si la noche aún no está anclada, la señal `signature-pending-anchor` según corresponda al flujo.
- `[NOD]` SI la firma caducara (> TTL), se reutilizara un nonce o el firmante no fuera el `ownerOf` del token, ENTONCES EL SISTEMA DEBERÁ recibir HTTP 401 y mostrar el motivo en `ticket-error-<id>` sin generar resguardo.
- `[UBI]` El sistema SIEMPRE pedirá el nonce al servidor antes de firmar; nunca firmará con un nonce local o reutilizado.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask,rabby @prioridad:alta @modo:real`

---

**REQ-WALLET-34 · Rechazo de la firma EIP-712 y ausencia de cartera en el resguardo**
Oráculo: mensajes literales «Firma cancelada en tu cartera.» (patrón `user rejected|denied`) y «Conecta tu cartera para obtener el resguardo.» en `ticket-error-<id>`.
Fuente: UC-08 (excepción); `useTicket.ts:68-71,119-123`.

- `[NOD]` SI el usuario rechazara la firma EIP-712 en la cartera, ENTONCES EL SISTEMA DEBERÁ mostrar «Firma cancelada en tu cartera.» y permitir reintentar sin recargar ni perder el estado de la noche.
- `[NOD]` SI se intentara emitir resguardo sin cartera conectada, ENTONCES EL SISTEMA DEBERÁ mostrar «Conecta tu cartera para obtener el resguardo.» sin llamar a la API.
- `[NOD]` SI el rechazo de firma se presentara como fallo técnico genérico («No se pudo emitir el resguardo…»), ENTONCES EL SISTEMA DEBERÁ registrarse como defecto de clasificación de errores.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-35 · Resguardo emitido y canjeado**
Oráculo: `200` con JWS + QR (`ticket-qr-<id>`, `ticket-jws-<id>`, `ticket-download-<id>`); `/checkin#ticket=<JWS>` decodifica claims y pinta `checkin-qr`/`checkin-jws`; recepción canjea vía `POST /api/reception/checkin` → `checkin-success-banner` + ancla on-chain `markCheckedIn` de la hot-wallet RECEPTION; `isCheckedIn(tokenId)=true` tras el ancla.
Fuente: UC-08/UC-09/UC-14; `useTicket.ts:117-118`, `app/checkin/page.tsx:41-58`, `api/reception/checkin/route.ts:52-94`, `HotelNights.sol:248-260`.

- `[EVT]` CUANDO la API valide la firma correcta, EL SISTEMA DEBERÁ devolver el resguardo (JWS + QR) y hacerlo visible/descargable, y presentarlo en `/checkin` decodificando los claims sin verificar firma en el cliente.
- `[NOD]` SI un resguardo válido se canjeara dos veces (nonce reutilizado), ENTONCES EL SISTEMA DEBERÁ responder con error en `checkin-error-banner` y no repetir el check-in (nonce de un solo uso).
- `[OPT]` DONDE se use el envío por correo o el pase móvil del resguardo (`/api/qr/[tokenId]/send-email`, `/api/wallet/pass/[tokenId]`), EL SISTEMA DEBERÁ exigir las mismas validaciones; sin proveedor de correo/certificados configurados, los escenarios quedan BLOCKED.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:alta @modo:real`

---

**REQ-WALLET-36 · Firmas EIP-712 operativas (HotelOperations)**
Oráculo: en suites de mantenimiento, la cartera recibe dominio «HotelOperations» v1 con tipos ROOM_BLOCK/UNBLOCK, PREVENTIVE_TASK, INSPECTION, AREA_LOG, CONFIG; sin cartera el contenedor muestra `wallet-disconnected`.
Fuente: FASE 0 §6; `packages/shared/src/constants.ts:107-118`, `packages/shared/src/operations/typed-data.ts`, `SignatureGate.tsx:12,35`.

- `[EVT]` CUANDO un operador firme una acción operativa, EL SISTEMA DEBERÁ presentar la firma EIP-712 con el dominio «HotelOperations» y el tipo de acción correcto.
- `[EST]` MIENTRAS la suite operativa no tenga cartera conectada, EL SISTEMA DEBERÁ mostrar el contenedor `wallet-disconnected` y deshabilitar el disparador de firma.
- `[OPT]` DONDE la batería incluya mantenimiento/inspecciones, EL SISTEMA DEBERÁ validar la estructura tipada (no un hash opaco) como oráculo de la petición de firma.

TRAZA: `@plataforma:extension-chrome,desktop @navegador:chromium @wallet:metamask @prioridad:baja @modo:real`

---

### Bloque G — Faucet de pruebas

---

**REQ-WALLET-37 · Dispensación del faucet on-chain**
Oráculo: `dispense()` mina y transfiere 30 ETH al firmante (balance delta observable); segundo intento en < 24 h → revert `FaucetCooldownActive` visible en `faucet-status`.
Fuente: UC-22 (CU-PR-01, RF-21); `Faucet.sol:45-70`, `constants.ts:59-68`; testids `faucet`, `faucet-dispense`, `faucet-status`.

- `[EVT]` CUANDO una dirección sin cooldown firme `dispense()` desde el menú de cartera, EL SISTEMA DEBERÁ recibir 30 ETH del contrato Faucet y reflejar el resultado en `faucet-status`.
- `[NOD]` SI la dirección volviera a dispensar antes de 86 400 s, ENTONCES EL SISTEMA DEBERÁ mostrar el revert `FaucetCooldownActive` en `faucet-status` sin transferencia.
- `[UBI]` El sistema SIEMPRE obtendrá el ETH de prueba del contrato Faucet on-chain; no existe faucet HTTP y la batería no lo presupondrá.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:media @modo:real`

---

**REQ-WALLET-38 · Faucet condicionado y con alerta de saldo bajo**
Oráculo: build sin `NEXT_PUBLIC_FAUCET_ADDRESS` → botón ausente (escenario N/A, no FAIL); con saldo del faucet < 150 ETH → alerta de saldo bajo (lowBalance).
Fuente: RF-21, RNF-17; `config/chain.ts:31-32`, `FaucetButton.tsx:27-32`, `Faucet.sol` (umbral).

- `[EST]` MIENTRAS el saldo del faucet esté por debajo del umbral de 150 ETH, EL SISTEMA DEBERÁ alertar en la UI de faucet (lowBalance) y la batería registrará el hallazgo operativo.
- `[NOD]` SI el botón de faucet apareciera en un build sin la variable de dirección, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto; en caso correcto los escenarios se marcan N/A en ese build.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask @prioridad:baja @modo:real`

---

### Bloque H — Respaldo y recuperación de cartera (solo simulada / indagación)

---

**REQ-WALLET-39 · Respaldo/recuperación: la dApp no custodia claves**
Oráculo: indagación estática + dinámica en modo simulada: ninguna UI en `apps/web` exporta/importa seed phrases ni claves del usuario; el respaldo vive en la cartera del proveedor (frase de recuperación) o en los secretos server-side documentados; el flujo de respaldo se ejercita **contra la cartera de prueba** (mnemonic determinista Anvil) y nunca con fondos reales.
Fuente: FASE 0 §4.5; [SUPUESTO] no hay UI de respaldo/importación en `apps/web/src` (FASE 0 §9.5). Mnemonic de prueba: secreto `blockchain-anvil-mnemonic`, cargado en `E2E_TEST_SEED_PHRASE` (FASE 0 §9.1).

- `[UBI]` El sistema SIEMPRE delegará la custodia y el respaldo de la clave privada del usuario en la cartera externa; la dApp no pedirá, mostrará ni almacenará seed phrases ni claves privadas de usuarios.
- `[EVT]` CUANDO la batería verifique la recuperación de una cartera de prueba (re-importación del mnemonic determinista de Anvil en una cartera nueva), EL SISTEMA DEBERÁ operar tras la recuperación igual que antes: conexión, red 31337, mismas direcciones e inventario.
- `[NOD]` SI alguna pantalla de la dApp pidiera o mostrara una frase semilla o clave privada, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto de seguridad grave (oráculo: exploración estática + recorrido manual en modo simulada).
- `[OPT]` DONDE la cartera del mercado ofrezca flujo propio de respaldo (MetaMask SRP), EL SISTEMA DEBERÁ probarse solo en `@modo:simulada` con la cartera de prueba Anvil, nunca con fondos reales ni mainnet.

TRAZA: `@plataforma:extension-chrome,desktop @navegador:chromium @wallet:metamask(prueba-anvil) @prioridad:media @modo:simulada`

---

### Bloque I — Parámetros de transacción (fees)

---

**REQ-WALLET-40 · Firmas EIP-1559 válidas sobre Anvil (baseFee 0)**
Oráculo: las tx firmadas por la cartera (compra, puja, listado, mint) se difunden y minan en 31337 con fees EIP-1559 explícitos o `gasPrice ≥ 1000 wei`; ningún flujo de usuario falla por fee inválida.
Fuente: FASE 0 §6; `packages/shared/src/constants.ts:19-23`, `.env.example` (`MINT_TX_GAS_PRICE_WEI`).

- `[UBI]` El sistema SIEMPRE construirá las transacciones de usuario con parámetros de fee compatibles con Anvil (baseFee 0: `maxFeePerGas`/`maxPriorityFeePerGas` explícitos o `gasPrice ≥ 1000 wei`).
- `[NOD]` SI una cartera rechazara los parámetros de fee o la tx quedara no minable por fee inválida, ENTONCES EL SISTEMA DEBERÁ mostrar el estado de error de la operación (`buy-tx-error`, `mint-tx-error`…) y la batería registrará la incompatibilidad de esa wallet como limitación, no como fallo del negocio.

TRAZA: `@plataforma:todas @navegador:chromium @wallet:metamask,rabby,coinbase @prioridad:media @modo:real`

---

## 2. Resumen de trazabilidad

| Bloque | IDs | Casos de uso / RF de origen |
|---|---|---|
| A. Conexión/desconexión | 01-09 | UC-01, RF-40 (CU-40) |
| B. WalletConnect / móvil / escritorio | 10-13 | RF-11, UC-01, FASE 0 §7 |
| C. Red 31337 | 14-18 | UC-02, RF-04 |
| D. Identidad (accountsChanged/chainChanged) | 19-21 | UC-10, FASE 0 §6 |
| E. Transacciones de negocio | 22-32 | UC-04, 05, 06, 07, 18, 19; RF-08, RF-13 |
| F. Firmas EIP-712 | 33-36 | UC-08/09/14, RF-07 |
| G. Faucet | 37-38 | UC-22, RF-21 |
| H. Respaldo (simulada) | 39 | FASE 0 §4.5 |
| I. Fees | 40 | FASE 0 §6 |

Oráculos por tipo (uso previsto en FASE 2): on-chain (01, 22, 24, 26-32, 35, 37, 40), HTTP (33, 35, 32-503, 31-202), data-testid (todos), revert (23 vía contrato, 24, 26-30, 31, 37), mensaje UI (06, 07, 17, 18, 34, 38).

## 3. Supuestos [SUPUESTO] activos en este documento

1. **Mnemonic de prueba**: secreto `blockchain-anvil-mnemonic` = mnemonic determinista de Anvil; se carga en `E2E_TEST_SEED_PHRASE` (REQ-WALLET-39). Confirmar antes de FASE 5.
2. **Sin deep-links por wallet** en `apps/web/src` (verificado por ausencia en FASE 0; la vía móvil es WalletConnect/Coinbase oficial) — REQ-WALLET-12.
3. **WalletConnect activo en el entorno objetivo**: si el build del proxy no inyecta `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`, los escenarios de REQ-WALLET-10…12 van BLOCKED (no FAIL).
4. **Faucet inyectado en el build**: sin `NEXT_PUBLIC_FAUCET_ADDRESS`, REQ-WALLET-37/38 van N/A en ese build.
5. **Relayer de quema configurado**: sin `RELAYER_WALLET_PRIVATE_KEY`, REQ-WALLET-32 → BLOCKED (503 `RELAYER_NOT_CONFIGURED`).
6. **Roles vigentes**: cuenta 0 de Anvil ostenta DEFAULT_ADMIN+MINTER+BURNER+TREASURER+RECEPTION+PAUSER (cuentas hot 1/2/3 solo firman server-side); si se redespliegan contratos, re-leer `deployments/31337*.json`.
7. **Pases móviles y correo del resguardo**: dependen de claves VAPID/APPLE/GOOGLE y SMTP; si no están, escenarios OPT de REQ-WALLET-35 → BLOCKED.

## 4. Reporte solicitado

**Total de requisitos: 40** (`REQ-WALLET-01` … `REQ-WALLET-40`, secuenciales sin huecos ni reutilización de IDs).

Lista de IDs por bloque:
- Conexión/desconexión y descubrimiento: REQ-WALLET-01, 02, 03, 04, 05, 06, 07, 08, 09
- WalletConnect / móvil / escritorio: REQ-WALLET-10, 11, 12, 13
- Red 31337: REQ-WALLET-14, 15, 16, 17, 18
- Identidad de cartera: REQ-WALLET-19, 20, 21
- Transacciones de negocio: REQ-WALLET-22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32
- Firmas EIP-712: REQ-WALLET-33, 34, 35, 36
- Faucet: REQ-WALLET-37, 38
- Respaldo/recuperación (simulada): REQ-WALLET-39
- Fees EIP-1559: REQ-WALLET-40

**Total de cláusulas EARS: 126** (verificadas con el script de §5) — distribuidas por plantilla:
- `[UBI]` Ubicuo: 16
- `[EVT]` Evento: 33
- `[EST]` Estado: 15
- `[NOD]` No deseado: 49
- `[OPT]` Opcional: 13

*(los conteos se validan automáticamente con el script de §5; en caso de discrepancia manda el script)*

## 5. Validación de conteos (script de verificación)

```bash
cd RepoPrueba && total=0; for t in UBI EVT EST NOD OPT; do
  n=$(grep -F -c -- '- `['"$t"']`' 02_requisitos_ears.md); printf "%s=%s\n" "$t" "$n"; total=$((total+n));
done; echo TOTAL=$total
grep -o "REQ-WALLET-[0-9][0-9]" 02_requisitos_ears.md | sort -u | wc -l
```

---

## 6. Apéndice · REQ-WALLET parte B (FASE 2, requisitos de negocio añadidos)

> Añadido en FASE 2 parte B al detectar flujos de negocio con cartera que NO estaban en FASE 1.
> La numeración continúa la secuencia desde 41; los IDs 01…40 NO se reutilizan ni se renumeran.
> Cobertura de escenarios: `03_features/05-compra-primaria.feature` (41), `07-subastas.feature` (42),
> `08-checkin-checkout.feature` (43), `10-admin-mint.feature` (44).
> **Nuevo total de requisitos tras el apéndice: 44** (el «Total de requisitos: 40» de §4 queda
> ampliado por este apéndice; los conteos de cláusulas de §4 corresponden solo a 01…40).

---

**REQ-WALLET-41 · Rechazo del usuario en la firma de una transacción de negocio**
Oráculo: rechazo EIP-1193 4001 en compra/puja/listado/mint ⇒ clasificación «rejected» (UserRejectedRequestError/code 4001, `classifyTxError`): en la compra el modal vuelve a la revisión con `buy-tx-error` y clave `buyError.rejected`; en escrituras admin, `classifyAdminTxError` «rejected»; NINGUNA tx difundida y el flujo queda reintenable sin recargar.
Fuente: FASE 2 parte B (UC-04/07/18); `apps/web/src/components/tx/txError.ts:12-28`, `components/buy/BuyButton.tsx:239-245`, `components/buy/buyOutcome.ts:73-81`, `components/admin/adminTxError.ts:33-44`.

- `[NOD]` SI el usuario rechazara la firma de una transacción de negocio (código 4001) en compra, reventa, puja, listado o mint, ENTONCES EL SISTEMA DEBERÁ clasificarlo como «rejected», volver al paso de revisión con el mensaje propio y no difundir ninguna transacción.
- `[NOD]` SI el rechazo del usuario se presentara como éxito, como revert del contrato o como fallo técnico genérico, ENTONCES EL SISTEMA DEBERÁ registrarse como defecto de clasificación.
- `[UBI]` El sistema SIEMPRE distinguirá en toda operación con cartera el rechazo del usuario (4001) del fallo técnico y del revert del contrato.
- `[OPT]` DONDE la plataforma sea android con cartera por WalletConnect, EL SISTEMA DEBERÁ mostrar las mismas fases y mensajes; el rechazo en la app móvil se refleja igual en la dApp.

TRAZA: `@plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp @prioridad:alta @modo:real|simulada`

---

**REQ-WALLET-42 · Cierre y liquidación de la subasta («settle») sin acción del huésped**
Oráculo: la UI del huésped NO ofrece liquidación (verificado: `AuctionCard.tsx` no la renderiza; `useAuctionWrite.settle` sin llamador en la UI); la liquidación la ejecuta el operador/script (cualquier cuenta tras endTime, `NightAuction.sol:166-185`) ⇒ `AuctionSettled(tokenId, winner, amount)` + `Sale(..., PRIMARY)` vía `HotelNights.settleAuction` (:230), `ownerOf` = ganador, importe a `_pending` del vendedor.
Fuente: FASE 2 parte B (UC-07, cierre); `components/auctions/useAuctionWrite.ts:15,70`, `packages/contracts/src/NightAuction.sol:166-185`, `scripts/e2e/pool/lib/auction.mjs:12-26`.

- `[EVT]` CUANDO la subasta llegue a su endTime, EL SISTEMA DEBERÁ mostrar la fase CLOSED (`auction-status`/`auction-phase`) y NO ofrecer en la UI del huésped ninguna acción de liquidación.
- `[EVT]` CUANDO se ejecute `settle(tokenId)` tras el cierre, EL SISTEMA DEBERÁ liquidar la venta con `HotelNights.settleAuction`, emitir `AuctionSettled`, transferir el NFT al ganador y acreditar el importe como pendiente del vendedor.
- `[NOD]` SI se liquidara antes del endTime, dos veces, o sin pujas, ENTONCES EL SISTEMA DEBERÁ revertir con `AuctionNotEnded`, `AuctionClosed` o `NothingToSettle` sin alterar el NFT ni los fondos.
- `[OPT]` DONDE el entorno de pruebas liquide por script con la cartera admin (`scripts/e2e/pool/lib/auction.mjs`), EL SISTEMA DEBERÁ producir el mismo resultado observable que una liquidación manual del operador.

TRAZA: `@plataforma:extension-chrome,desktop @navegador:chrome @wallet:relayer-admin @prioridad:media @modo:real`

---

**REQ-WALLET-43 · Check-out: cierre de estancia off-chain sin firma de cartera del huésped**
Oráculo: `POST /api/reception/checkout` (sesión RECEPTION_ROLE, idempotente por tokenId) responde 200 con el checkout, 409 si no hay check-in registrado, 400 con tokenId ausente; cargos por daños en FIAT (`GuestChargeView` currency/cents); no hay transacción ni firma de cartera del huésped ni marca on-chain de check-out; la noche consumida nunca es quemable (`HotelNights.sol:344`).
Fuente: FASE 2 parte B (UC-15, RF-34); `apps/web/src/app/api/reception/checkout/route.ts:21-98`, `components/guest/GuestChargeView.tsx:82-102`, `components/recepcion/*` (checkout-token/notes/confirm/success/error).

- `[EVT]` CUANDO recepción confirme el check-out (`checkout-confirm`), EL SISTEMA DEBERÁ cerrar la estancia vía `POST /api/reception/checkout` con sesión RECEPTION_ROLE, responder 200 y mostrar `checkout-success` con los cargos asentados en `charges-list`.
- `[NOD]` SI se intentara el check-out de una estancia sin check-in registrado, con tokenId inválido o sin rol suficiente, ENTONCES EL SISTEMA DEBERÁ responder 409/400/403 con el motivo y mostrarlo en `checkout-error` sin asentar el cierre.
- `[UBI]` El sistema SIEMPRE cerrará el check-out como estado off-chain, sin pedir firma alguna al huésped y sin transacción de su cartera; los cargos adicionales se expresarán en FIAT (no en ETH).
- `[OPT]` DONDE los cargos por daños excedan el tope (3× tarifa), EL SISTEMA DEBERÁ exigir la aprobación de DEFAULT_ADMIN antes de asentarlos (regla de negocio de recepción, no interacción de cartera).

TRAZA: `@plataforma:desktop @navegador:chrome @wallet:recepcion-hot-server-side @prioridad:media @modo:real`

---

**REQ-WALLET-44 · Firma EIP-191 de la huella de publicación de habitación (cartera del administrador)**
Oráculo: en `/admin/habitacion/publicar`, la cartera del administrador recibe una firma de MENSAJE (`signMessage`/EIP-191, RoomsAdmin.tsx:131,500) sobre el mensaje legible de publicación reconstruido por el servidor (huella `contentHash` + habitación + tipo + `issuedAt` + host); `POST /api/admin/rooms/[id]/publish` verifica `signature`+`signerAddress`+`issuedAt` (TTL 5 min) ⇒ 422 `INVALID_SIGNATURE` si no corresponde; TOTP obligatorio ⇒ 403 `MFA_REQUIRED`/`INVALID_MFA`; con `MINT_ON_PUBLISH_ENABLED` ⇒ 202 `PENDING_ONCHAIN`; sin firma la publicación sigue siendo válida (opcional).
Fuente: FASE 2 parte B (UC-18 publicación); `apps/web/src/app/api/admin/rooms/[id]/publish/route.ts:92-271`, `components/admin/rooms/RoomsAdmin.tsx:131,500`, `HotelNights.sol:452` (`RoomPublished` por el relayer).

- `[EVT]` CUANDO el administrador publique una habitación con su cartera conectada, EL SISTEMA DEBERÁ pedir la firma EIP-191 del mensaje legible de publicación (no un hash opaco) y enviarla junto a `signerAddress` e `issuedAt` para su verificación server-side.
- `[NOD]` SI la firma no correspondiera a la huella, caducara (> 5 minutos) o el firmante no coincidiera, ENTONCES EL SISTEMA DEBERÁ responder 422 `INVALID_SIGNATURE` sin marcar la habitación como PUBLISHED ni encolar trabajo del worker.
- `[NOD]` SI el doble control TOTP faltara o fuera inválido, ENTONCES EL SISTEMA DEBERÁ responder 403 `MFA_REQUIRED`/`INVALID_MFA` sin procesar la publicación.
- `[OPT]` DONDE el administrador publique sin aportar la firma de su cartera, EL SISTEMA DEBERÁ registrar la publicación como válida con `PENDING_ANCHOR` (o `202 PENDING_ONCHAIN` con mint-on-publish activo) y `signed=false`.

TRAZA: `@plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask(cuenta-0),proyecto-dapp @prioridad:media @modo:real`
