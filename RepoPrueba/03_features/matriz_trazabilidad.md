# Matriz de trazabilidad bidireccional — Batería de pruebas de cartera (RepoPrueba)

> Generada el 2026-11-18 desde `03_features/*.feature` con el parser propio
> (`04_script_automatizacion/helpers/gherkin.mjs`) y los títulos de
> `02_requisitos_ears.md`. 44/44 requisitos REQ-WALLET cubiertos; huecos: ninguno.
>
> **Reglas**: cada REQ-WALLET-NN tiene ≥1 escenario; cada caso expandido (fila de
> Ejemplos incluida) lleva su ID `<REQ>_E<n>`. Bidireccionalidad: §1 lee
> REQ → casos; §2 lee caso → REQ (mismo registro, orden inverso).

## 1 · Requisito → escenarios/casos

| REQ | Título EARS | Fichero | Escenario(s) | Casos | Plataformas | Carteras | Prioridad | Modo |
|---|---|---|---|---|---|---|---|---|
| REQ-WALLET-01 | Descubrimiento multi-proveedor EIP-6963 | 01-conexion.feature | Descubrimiento EIP-6963: cada cartera anunciada aparece como opción independiente | 4 (REQ-WALLET-01_E1, REQ-WALLET-01_E2, REQ-WALLET-01_E3, REQ-WALLET-01_E4) | extension-chrome | metamask,rabby,trust,phantom | alta | real|simulada |
| REQ-WALLET-02 | Deduplicación del conector `injected` declarado | 01-conexion.feature | El conector "injected" declarado se oculta cuando hay carteras descubiertas por EIP-6963 | 1 (REQ-WALLET-02_E1) | extension-chrome | metamask,rabby | media | real |
| REQ-WALLET-03 | Respaldo `injected` (EIP-1193 clásico) | 01-conexion.feature | Respaldo "injected" (EIP-1193 clásico) con la cartera headless del proyecto | 1 (REQ-WALLET-03_E1) | todas | proyecto-dapp,injected-headless | alta | real |
| REQ-WALLET-04 | Conexión explícita con la cartera elegida | 01-conexion.feature | Conexión explícita con la cartera elegida muestra la dirección abreviada | 5 (REQ-WALLET-04_E1, REQ-WALLET-04_E2, REQ-WALLET-04_E3, REQ-WALLET-04_E4, …) | extension-chrome,desktop | proyecto-dapp,metamask,rabby,trust,phantom | alta | real|simulada |
| REQ-WALLET-05 | Conexión directa «Conectar» sin elegir: preferencia MetaMask | 01-conexion.feature | Botón «Conectar» sin elegir cartera usa el conector preferido (MetaMask primero) | 2 (REQ-WALLET-05_E1, REQ-WALLET-05_E2) | extension-chrome,desktop | metamask,rabby,proyecto-dapp | media | real|simulada |
| REQ-WALLET-06 | Rechazo de conexión por el usuario | 01-conexion.feature | Rechazo de la conexión (4001) deja la dApp desconectada y reintenable | 3 (REQ-WALLET-06_E1, REQ-WALLET-06_E2, REQ-WALLET-06_E3) | extension-chrome,desktop | metamask,rabby,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-07 | Ausencia de cartera | 01-conexion.feature | Navegador sin cartera: estado no-wallet y acciones de negocio deshabilitadas | 1 (REQ-WALLET-07_E1) | todas | ninguna | alta | real |
| REQ-WALLET-08 | Desconexión desde la dApp | 01-conexion.feature | Desconexión desde la dApp y no reconexión automática al recargar | 3 (REQ-WALLET-08_E1, REQ-WALLET-08_E2, REQ-WALLET-08_E3) | extension-chrome,desktop | metamask,rabby,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-09 | Hidratación SSR sin parpadeos ni falsa conexión | 01-conexion.feature | Hidratación SSR sin parpadeos ni falsa conexión | 2 (REQ-WALLET-09_E1, REQ-WALLET-09_E2) | todas | metamask,proyecto-dapp | media | real|simulada |
| REQ-WALLET-10 | Conector WalletConnect condicionado a `projectId` | 03-walletconnect.feature | El conector WalletConnect existe solo cuando el build inyecta projectId | 2 (REQ-WALLET-10_E1, REQ-WALLET-10_E2) | todas | walletconnect | alta | real |
| REQ-WALLET-11 | Emparejamiento WalletConnect v2 (URI/QR) | 03-walletconnect.feature | Emparejamiento WalletConnect v2 con URI/QR y aprobación en la app móvil | 3 (REQ-WALLET-11_E1, REQ-WALLET-11_E2, REQ-WALLET-11_E3) | extension-chrome,desktop | walletconnect,rabby-movil,trust-movil,phantom-movil | alta | real|simulada |
| REQ-WALLET-12 | Operación completa desde móvil (Android) | 03-walletconnect.feature | Operación completa desde Android con deep-link del flujo WalletConnect hacia la app de … | 4 (REQ-WALLET-12_E1, REQ-WALLET-12_E2, REQ-WALLET-12_E3, REQ-WALLET-12_E4) | android | walletconnect,trust-movil,phantom-movil,rabby-movil,metamask-movil | alta | simulada |
| REQ-WALLET-13 | Cartera de escritorio / EIP-1193 simulada | 03-walletconnect.feature | Cartera de escritorio por inyección EIP-1193: ciclo completo en la dApp | 3 (REQ-WALLET-13_E1, REQ-WALLET-13_E2, REQ-WALLET-13_E3) | desktop | escritorio-o-headless,proyecto-dapp,metamask | media | real|simulada |
| REQ-WALLET-14 | Red correcta: sin avisos | 02-red.feature | Cartera en la red correcta 31337: sin avisos y con el negocio habilitado | 3 (REQ-WALLET-14_E1, REQ-WALLET-14_E2, REQ-WALLET-14_E3) | todas | metamask,rabby,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-15 | Red incorrecta: banner y acción de cambio | 02-red.feature | Cartera conectada en una red equivocada: banner wrong-network y negocio bloqueado | 3 (REQ-WALLET-15_E1, REQ-WALLET-15_E2, REQ-WALLET-15_E3) | todas | metamask,rabby,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-16 | Cambio de red con alta automática (switch → 4902 → add → retry) | 02-red.feature | Cambio de red del proyecto con alta automática según el estado de la cartera | 5 (REQ-WALLET-16_E1, REQ-WALLET-16_E2, REQ-WALLET-16_E3, REQ-WALLET-16_E4, …) | todas | metamask,rabby,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-17 | Rechazo del cambio de red (4001) | 02-red.feature | Rechazo del cambio de red (4001) clasificado como rejected sin bucle de diálogos | 3 (REQ-WALLET-17_E1, REQ-WALLET-17_E2, REQ-WALLET-17_E3) | todas | metamask,rabby,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-18 | Clasificación de fallos de red y fallback wagmi | 02-red.feature | Clasificación de fallos de cambio de red y fallback wagmi sin proveedor EIP-1193 | 3 (REQ-WALLET-18_E1, REQ-WALLET-18_E2, REQ-WALLET-18_E3) | todas | metamask,proyecto-dapp | media | real|simulada |
| REQ-WALLET-19 | Cambio de cuenta externo (accountsChanged) | 01-conexion.feature | Cambio de cuenta externo (accountsChanged) actualiza identidad e invalida consultas | 3 (REQ-WALLET-19_E1, REQ-WALLET-19_E2, REQ-WALLET-19_E3) | extension-chrome,desktop | metamask,rabby,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-20 | Cambio de red externo (chainChanged) | 02-red.feature | Cambio de red externo (chainChanged) re-evalúa el estado sin recargar la página | 4 (REQ-WALLET-20_E1, REQ-WALLET-20_E2, REQ-WALLET-20_E3, REQ-WALLET-20_E4) | todas | metamask,rabby,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-21 | Datos siempre del titular conectado | 01-conexion.feature | Los datos de /mis-noches y /reventa son siempre del titular conectado | 3 (REQ-WALLET-21_E1, REQ-WALLET-21_E2, REQ-WALLET-21_E3) | todas | metamask,rabby,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-22 | Compra primaria con calldata pre-verificado y destino canónico | 05-compra-primaria.feature | Compra primaria completa con calldata pre-verificado y destino canónico (D-07) · Cierre del modal durante «Minando» no pierde la reserva de la compra · Recibo sin explorador configurado degrada a hash acortado con copia | 7 (REQ-WALLET-22_E1, REQ-WALLET-22_E2, REQ-WALLET-22_E3, REQ-WALLET-22_E4, …) | extension-chrome,desktop | metamask,rabby,trust,phantom,proyecto-dapp | alta,media,baja | real|simulada |
| REQ-WALLET-23 | Saldo insuficiente para la compra | 11-saldo-y-gas.feature | Saldo insuficiente se avisa antes de pedir la firma y no difunde ninguna transacción · Recuperación del saldo con el faucet embebido y reintento de la compra en la misma sesión · Compra en Android con saldo insuficiente vía WalletConnect — subsumida, sin variante de… | 5 (REQ-WALLET-23_E1, REQ-WALLET-23_E2, REQ-WALLET-23_E3, REQ-WALLET-23_E4, …) | extension-chrome,desktop,android | metamask,rabby,proyecto-dapp,walletconnect | alta,media | real|simulada |
| REQ-WALLET-24 | Revert del contrato en compra (noche vendida / importe incorrecto / pausa) | 05-compra-primaria.feature | Revert del contrato en la compra se muestra con su motivo legible y estado reintenable · Noche vendida a otro entre la revisión y la firma se detecta sin llegar a firmar | 4 (REQ-WALLET-24_E1, REQ-WALLET-24_E2, REQ-WALLET-24_E3, REQ-WALLET-24_E4) | extension-chrome,desktop | metamask,proyecto-dapp | alta | real |
| REQ-WALLET-25 | Recibo ilegible: relectura sin re-firmar | 05-compra-primaria.feature | Recibo ilegible (D5) — relectura del mismo hash sin volver a firmar | 1 (REQ-WALLET-25_E1) | desktop | proyecto-dapp | media | real |
| REQ-WALLET-26 | Listado en reventa por el dueño (`list`) | 06-reventa.feature | Publicar mi noche en reventa con precio sobre el suelo · Cancelar, relistar y cancelar el relistado del mismo listado · Intento de listado inválido muestra el motivo del revert en la tarjeta | 10 (REQ-WALLET-26_E1, REQ-WALLET-26_E2, REQ-WALLET-26_E3, REQ-WALLET-26_E4, …) | extension-chrome,desktop | metamask,rabby,trust,phantom,proyecto-dapp | alta,media | real|simulada |
| REQ-WALLET-27 | Compra secundaria con royalty ERC-2981 | 06-reventa.feature | Compra secundaria con royalty ERC-2981 y acreditación pull al vendedor · Importe distinto del listado revierte con IncorrectPayment (no alcanzable desde la UI) · Compra de una reventa cuyo listado quedó obsoleto (check-in o caducidad posteriores) | 6 (REQ-WALLET-27_E1, REQ-WALLET-27_E2, REQ-WALLET-27_E3, REQ-WALLET-27_E4, …) | extension-chrome,desktop | metamask,proyecto-dapp | alta,media | real|simulada |
| REQ-WALLET-28 | Cobro de importes pendientes (`claim`, pull payment) | 06-reventa.feature | Cobro del importe pendiente de reventa con «claim» (pull payment ADR-15) | 5 (REQ-WALLET-28_E1, REQ-WALLET-28_E2, REQ-WALLET-28_E3, REQ-WALLET-28_E4, …) | extension-chrome,desktop | metamask,rabby,trust,phantom,proyecto-dapp | media | real|simulada |
| REQ-WALLET-29 | Puja en subasta con valor ETH adjunto | 07-subastas.feature | Puja válida con revisión previa y firma con valor ETH adjunto · Puja inferior al mínimo se marca inválida en el cliente sin consumir ETH · Puja fuera de horario revierte con motivo legible (no alcanzable desde la UI) · Anti-sniping — puja en los últimos 5 minutos desplaza el cierre visible en la cuenta atrás | 8 (REQ-WALLET-29_E1, REQ-WALLET-29_E2, REQ-WALLET-29_E3, REQ-WALLET-29_E4, …) | extension-chrome,desktop | metamask,rabby,trust,phantom,proyecto-dapp | alta,media | real|simulada |
| REQ-WALLET-30 | Retirada de puja superada (`pendingWithdrawals`) | 07-subastas.feature | Pujador superado (outbid) retira su ETH de "pendingWithdrawals" | 3 (REQ-WALLET-30_E1, REQ-WALLET-30_E2, REQ-WALLET-30_E3) | extension-chrome,desktop | metamask,rabby,proyecto-dapp | media | real |
| REQ-WALLET-31 | Minteo admin desde la cartera conectada (con TOTP) | 10-admin-mint.feature | Mint manual de una noche con re-confirmación TOTP y firma desde la cartera del operador · Mint sin rol MINTER en la cartera se rechaza sin crear la noche · Mint bloqueado en pausa y con datos inválidos muestra su motivo sin firmar en vano | 7 (REQ-WALLET-31_E1, REQ-WALLET-31_E2, REQ-WALLET-31_E3, REQ-WALLET-31_E4, …) | extension-chrome,desktop | metamask,proyecto-dapp | media | real |
| REQ-WALLET-32 | Quema de caducadas firmada por relayer (no por el navegador) | 09-burn.feature | Escaneo de candidatas y quema de un lote válido con el relayer server-side · Quema manual por tokenIds con el mismo camino del relayer · Lote inválido o con noches de cliente no quema nada · Relayer sin configurar responde 503 y el escenario queda BLOCKED (no FAIL) · Planificador diario del worker quema caducadas sin interacción humana · N/A explícito — la dApp nunca pide al navegador firmar una quema | 9 (REQ-WALLET-32_E1, REQ-WALLET-32_E2, REQ-WALLET-32_E3, REQ-WALLET-32_E4, …) | extension-chrome,desktop,todas | relayer-server-side,burner-hot-server-side,ninguna,metamask | media,alta,baja | real|simulada |
| REQ-WALLET-33 | Firma EIP-712 del resguardo de check-in | 04-firmas.feature | Firma EIP-712 del resguardo de check-in con nonce de servidor y TTL de 120 s | 5 (REQ-WALLET-33_E1, REQ-WALLET-33_E2, REQ-WALLET-33_E3, REQ-WALLET-33_E4, …) | extension-chrome,desktop | metamask,rabby,trust,phantom,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-34 | Rechazo de la firma EIP-712 y ausencia de cartera en el resguardo | 04-firmas.feature | Rechazo de la firma del resguardo y emisión sin cartera conectada | 4 (REQ-WALLET-34_E1, REQ-WALLET-34_E2, REQ-WALLET-34_E3, REQ-WALLET-34_E4) | extension-chrome,desktop | metamask,rabby,proyecto-dapp,ninguna | alta | real|simulada |
| REQ-WALLET-35 | Resguardo emitido y canjeado | 08-checkin-checkout.feature | Resguardo emitido con la firma del titular, presentado y canjeado con anclaje on-chain · Resguardo válido canjeado dos veces no repite el check-in (nonce de un solo uso) · Envío del resguardo por correo y pase móvil (variantes opcionales con dependencias) | 7 (REQ-WALLET-35_E1, REQ-WALLET-35_E2, REQ-WALLET-35_E3, REQ-WALLET-35_E4, …) | extension-chrome,desktop | metamask,rabby,trust,phantom,proyecto-dapp | alta,media,baja | real|simulada |
| REQ-WALLET-36 | Firmas EIP-712 operativas (HotelOperations) | 04-firmas.feature | Firma EIP-712 operativa del dominio «HotelOperations» en la suite de mantenimiento | 6 (REQ-WALLET-36_E1, REQ-WALLET-36_E2, REQ-WALLET-36_E3, REQ-WALLET-36_E4, …) | extension-chrome,desktop | metamask,proyecto-dapp | baja | real|simulada |
| REQ-WALLET-37 | Dispensación del faucet on-chain | 12-faucet-y-respaldo.feature | Dispensación del faucet on-chain acredita 30 ETH y activa el cooldown · Segunda dispensación antes de 24 horas revierte con FaucetCooldownActive sin transferencia | 6 (REQ-WALLET-37_E1, REQ-WALLET-37_E2, REQ-WALLET-37_E3, REQ-WALLET-37_E4, …) | extension-chrome,desktop | proyecto-dapp,metamask,rabby,trust,phantom | media | real|simulada |
| REQ-WALLET-38 | Faucet condicionado y con alerta de saldo bajo | 12-faucet-y-respaldo.feature | Saldo del faucet por debajo del umbral dispara la alerta lowBalance · Build sin dirección de faucet no muestra botón (N/A declarado, no FAIL) | 2 (REQ-WALLET-38_E1, REQ-WALLET-38_E2) | extension-chrome,desktop | metamask,proyecto-dapp | baja | simulada|real |
| REQ-WALLET-39 | Respaldo/recuperación: la dApp no custodia claves | 12-faucet-y-respaldo.feature | La dApp no custodia claves y el respaldo vive en la cartera (indagación simulada) | 2 (REQ-WALLET-39_E1, REQ-WALLET-39_E2) | desktop | proyecto-dapp,metamask | baja | simulada |
| REQ-WALLET-40 | Firmas EIP-1559 válidas sobre Anvil (baseFee 0) | 11-saldo-y-gas.feature | Transacciones de negocio firmadas y minadas con fees EIP-1559 sobre baseFee 0 · Cartera simulada con rechazo de EIP-1559 degrada con su error propio (limitación regist… | 7 (REQ-WALLET-40_E1, REQ-WALLET-40_E2, REQ-WALLET-40_E3, REQ-WALLET-40_E4, …) | extension-chrome,desktop | metamask,rabby,proyecto-dapp | media,baja | real|simulada |
| REQ-WALLET-41 | Rechazo del usuario en la firma de una transacción de negocio | 05-compra-primaria.feature, 11-saldo-y-gas.feature | Rechazo del usuario en la firma de la compra (4001) se clasifica «rejected» y es reinte… · La propia cartera bloquea la firma por fondos o fee insuficientes y la dApp no queda co… | 7 (REQ-WALLET-41_E1, REQ-WALLET-41_E2, REQ-WALLET-41_E3, REQ-WALLET-41_E4, …) | extension-chrome,desktop | metamask,rabby,trust,phantom,proyecto-dapp | alta | real|simulada |
| REQ-WALLET-42 | Cierre y liquidación de la subasta («settle») sin acción del huésped | 07-subastas.feature | Cierre temporal y liquidación «settle»: sin acción del huésped y con NFT al ganador | 1 (REQ-WALLET-42_E1) | extension-chrome,desktop | proyecto-dapp,relayer-admin | media | real |
| REQ-WALLET-43 | Check-out: cierre de estancia off-chain sin firma de cartera del huésped | 08-checkin-checkout.feature | Check-out con notas y cargos: cierre off-chain sin ninguna firma de cartera del huésped · Check-out inválido o sin check-in previo se rechaza con motivo visible | 4 (REQ-WALLET-43_E1, REQ-WALLET-43_E2, REQ-WALLET-43_E3, REQ-WALLET-43_E4) | desktop | recepcion-hot-server-side | media | real |
| REQ-WALLET-44 | Firma EIP-191 de la huella de publicación de habitación (cartera del administrador) | 10-admin-mint.feature | Publicación de habitación con firma EIP-191 de la huella por la cartera del administrador · Publicación rechazada por firma inválida, TOTP ausente o mínimos sin cumplir · La firma de la huella es opcional: publicar sin firma queda pendiente de anclaje | 9 (REQ-WALLET-44_E1, REQ-WALLET-44_E2, REQ-WALLET-44_E3, REQ-WALLET-44_E4, …) | extension-chrome,desktop | metamask,proyecto-dapp | media,baja | real |

## 2 · Caso → requisito (orden inverso, por fichero)

### 01-conexion.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-01_E1 | undefined | Descubrimiento EIP-6963: cada cartera anunciada aparece como opción… | extension-chrome | metamask | real|simulada |
| REQ-WALLET-01_E2 | undefined | Descubrimiento EIP-6963: cada cartera anunciada aparece como opción… | extension-chrome | rabby | real|simulada |
| REQ-WALLET-01_E3 | undefined | Descubrimiento EIP-6963: cada cartera anunciada aparece como opción… | extension-chrome | trust | real|simulada |
| REQ-WALLET-01_E4 | undefined | Descubrimiento EIP-6963: cada cartera anunciada aparece como opción… | extension-chrome | phantom | real|simulada |
| REQ-WALLET-02_E1 | undefined | El conector "injected" declarado se oculta cuando hay carteras desc… | extension-chrome | metamask,rabby | real |
| REQ-WALLET-03_E1 | undefined | Respaldo "injected" (EIP-1193 clásico) con la cartera headless del … | todas | proyecto-dapp,injected-headless | real |
| REQ-WALLET-04_E1 | undefined | Conexión explícita con la cartera elegida muestra la dirección abre… | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-04_E2 | undefined | Conexión explícita con la cartera elegida muestra la dirección abre… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-04_E3 | undefined | Conexión explícita con la cartera elegida muestra la dirección abre… | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-04_E4 | undefined | Conexión explícita con la cartera elegida muestra la dirección abre… | extension-chrome,desktop | trust | real|simulada |
| REQ-WALLET-04_E5 | undefined | Conexión explícita con la cartera elegida muestra la dirección abre… | extension-chrome,desktop | phantom | real|simulada |
| REQ-WALLET-05_E1 | undefined | Botón «Conectar» sin elegir cartera usa el conector preferido (Meta… | extension-chrome,desktop | metamask,rabby,proyecto-dapp | real|simulada |
| REQ-WALLET-05_E2 | undefined | Botón «Conectar» sin elegir cartera usa el conector preferido (Meta… | extension-chrome,desktop | metamask,rabby,proyecto-dapp | real|simulada |
| REQ-WALLET-06_E1 | undefined | Rechazo de la conexión (4001) deja la dApp desconectada y reintenable | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-06_E2 | undefined | Rechazo de la conexión (4001) deja la dApp desconectada y reintenable | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-06_E3 | undefined | Rechazo de la conexión (4001) deja la dApp desconectada y reintenable | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-07_E1 | undefined | Navegador sin cartera: estado no-wallet y acciones de negocio desha… | todas | ninguna | real |
| REQ-WALLET-08_E1 | undefined | Desconexión desde la dApp y no reconexión automática al recargar | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-08_E2 | undefined | Desconexión desde la dApp y no reconexión automática al recargar | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-08_E3 | undefined | Desconexión desde la dApp y no reconexión automática al recargar | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-09_E1 | undefined | Hidratación SSR sin parpadeos ni falsa conexión | todas | metamask | real|simulada |
| REQ-WALLET-09_E2 | undefined | Hidratación SSR sin parpadeos ni falsa conexión | todas | proyecto-dapp | real|simulada |
| REQ-WALLET-19_E1 | undefined | Cambio de cuenta externo (accountsChanged) actualiza identidad e in… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-19_E2 | undefined | Cambio de cuenta externo (accountsChanged) actualiza identidad e in… | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-19_E3 | undefined | Cambio de cuenta externo (accountsChanged) actualiza identidad e in… | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-21_E1 | undefined | Los datos de /mis-noches y /reventa son siempre del titular conectado | todas | metamask | real|simulada |
| REQ-WALLET-21_E2 | undefined | Los datos de /mis-noches y /reventa son siempre del titular conectado | todas | rabby | real|simulada |
| REQ-WALLET-21_E3 | undefined | Los datos de /mis-noches y /reventa son siempre del titular conectado | todas | proyecto-dapp | real|simulada |

### 02-red.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-14_E1 | undefined | Cartera en la red correcta 31337: sin avisos y con el negocio habil… | todas | metamask | real|simulada |
| REQ-WALLET-14_E2 | undefined | Cartera en la red correcta 31337: sin avisos y con el negocio habil… | todas | rabby | real|simulada |
| REQ-WALLET-14_E3 | undefined | Cartera en la red correcta 31337: sin avisos y con el negocio habil… | todas | proyecto-dapp | real|simulada |
| REQ-WALLET-15_E1 | undefined | Cartera conectada en una red equivocada: banner wrong-network y neg… | todas | metamask | real|simulada |
| REQ-WALLET-15_E2 | undefined | Cartera conectada en una red equivocada: banner wrong-network y neg… | todas | rabby | real|simulada |
| REQ-WALLET-15_E3 | undefined | Cartera conectada en una red equivocada: banner wrong-network y neg… | todas | proyecto-dapp | real|simulada |
| REQ-WALLET-16_E1 | undefined | Cambio de red del proyecto con alta automática según el estado de l… | todas | metamask | real|simulada |
| REQ-WALLET-16_E2 | undefined | Cambio de red del proyecto con alta automática según el estado de l… | todas | metamask | real|simulada |
| REQ-WALLET-16_E3 | undefined | Cambio de red del proyecto con alta automática según el estado de l… | todas | rabby | real|simulada |
| REQ-WALLET-16_E4 | undefined | Cambio de red del proyecto con alta automática según el estado de l… | todas | metamask | real|simulada |
| REQ-WALLET-16_E5 | undefined | Cambio de red del proyecto con alta automática según el estado de l… | todas | proyecto-dapp | real|simulada |
| REQ-WALLET-17_E1 | undefined | Rechazo del cambio de red (4001) clasificado como rejected sin bucl… | todas | metamask | real|simulada |
| REQ-WALLET-17_E2 | undefined | Rechazo del cambio de red (4001) clasificado como rejected sin bucl… | todas | rabby | real|simulada |
| REQ-WALLET-17_E3 | undefined | Rechazo del cambio de red (4001) clasificado como rejected sin bucl… | todas | proyecto-dapp | real|simulada |
| REQ-WALLET-18_E1 | undefined | Clasificación de fallos de cambio de red y fallback wagmi sin prove… | todas | metamask | real|simulada |
| REQ-WALLET-18_E2 | undefined | Clasificación de fallos de cambio de red y fallback wagmi sin prove… | todas | metamask | real|simulada |
| REQ-WALLET-18_E3 | undefined | Clasificación de fallos de cambio de red y fallback wagmi sin prove… | todas | proyecto-dapp | real|simulada |
| REQ-WALLET-20_E1 | undefined | Cambio de red externo (chainChanged) re-evalúa el estado sin recarg… | todas | metamask | real|simulada |
| REQ-WALLET-20_E2 | undefined | Cambio de red externo (chainChanged) re-evalúa el estado sin recarg… | todas | metamask | real|simulada |
| REQ-WALLET-20_E3 | undefined | Cambio de red externo (chainChanged) re-evalúa el estado sin recarg… | todas | rabby | real|simulada |
| REQ-WALLET-20_E4 | undefined | Cambio de red externo (chainChanged) re-evalúa el estado sin recarg… | todas | proyecto-dapp | real|simulada |

### 03-walletconnect.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-10_E1 | undefined | El conector WalletConnect existe solo cuando el build inyecta proje… | todas | walletconnect | real |
| REQ-WALLET-10_E2 | undefined | El conector WalletConnect existe solo cuando el build inyecta proje… | todas | walletconnect | real |
| REQ-WALLET-11_E1 | undefined | Emparejamiento WalletConnect v2 con URI/QR y aprobación en la app m… | extension-chrome,desktop | walletconnect,rabby-movil,trust-movil,phantom-movil | real|simulada |
| REQ-WALLET-11_E2 | undefined | Emparejamiento WalletConnect v2 con URI/QR y aprobación en la app m… | extension-chrome,desktop | walletconnect,rabby-movil,trust-movil,phantom-movil | real|simulada |
| REQ-WALLET-11_E3 | undefined | Emparejamiento WalletConnect v2 con URI/QR y aprobación en la app m… | extension-chrome,desktop | walletconnect,rabby-movil,trust-movil,phantom-movil | real|simulada |
| REQ-WALLET-12_E1 | undefined | Operación completa desde Android con deep-link del flujo WalletConn… | android | walletconnect,trust-movil,phantom-movil,rabby-movil,metamask-movil | simulada |
| REQ-WALLET-12_E2 | undefined | Operación completa desde Android con deep-link del flujo WalletConn… | android | walletconnect,trust-movil,phantom-movil,rabby-movil,metamask-movil | simulada |
| REQ-WALLET-12_E3 | undefined | Operación completa desde Android con deep-link del flujo WalletConn… | android | walletconnect,trust-movil,phantom-movil,rabby-movil,metamask-movil | simulada |
| REQ-WALLET-12_E4 | undefined | Operación completa desde Android con deep-link del flujo WalletConn… | android | walletconnect,trust-movil,phantom-movil,rabby-movil,metamask-movil | simulada |
| REQ-WALLET-13_E1 | undefined | Cartera de escritorio por inyección EIP-1193: ciclo completo en la … | desktop | escritorio-o-headless,proyecto-dapp,metamask | real|simulada |
| REQ-WALLET-13_E2 | undefined | Cartera de escritorio por inyección EIP-1193: ciclo completo en la … | desktop | escritorio-o-headless,proyecto-dapp,metamask | real|simulada |
| REQ-WALLET-13_E3 | undefined | Cartera de escritorio por inyección EIP-1193: ciclo completo en la … | desktop | escritorio-o-headless,proyecto-dapp,metamask | real|simulada |

### 04-firmas.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-33_E1 | undefined | Firma EIP-712 del resguardo de check-in con nonce de servidor y TTL… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-33_E2 | undefined | Firma EIP-712 del resguardo de check-in con nonce de servidor y TTL… | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-33_E3 | undefined | Firma EIP-712 del resguardo de check-in con nonce de servidor y TTL… | extension-chrome,desktop | trust | real|simulada |
| REQ-WALLET-33_E4 | undefined | Firma EIP-712 del resguardo de check-in con nonce de servidor y TTL… | extension-chrome,desktop | phantom | real|simulada |
| REQ-WALLET-33_E5 | undefined | Firma EIP-712 del resguardo de check-in con nonce de servidor y TTL… | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-34_E1 | undefined | Rechazo de la firma del resguardo y emisión sin cartera conectada | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-34_E2 | undefined | Rechazo de la firma del resguardo y emisión sin cartera conectada | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-34_E3 | undefined | Rechazo de la firma del resguardo y emisión sin cartera conectada | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-34_E4 | undefined | Rechazo de la firma del resguardo y emisión sin cartera conectada | extension-chrome,desktop | ninguna | real|simulada |
| REQ-WALLET-36_E1 | undefined | Firma EIP-712 operativa del dominio «HotelOperations» en la suite d… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-36_E2 | undefined | Firma EIP-712 operativa del dominio «HotelOperations» en la suite d… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-36_E3 | undefined | Firma EIP-712 operativa del dominio «HotelOperations» en la suite d… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-36_E4 | undefined | Firma EIP-712 operativa del dominio «HotelOperations» en la suite d… | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-36_E5 | undefined | Firma EIP-712 operativa del dominio «HotelOperations» en la suite d… | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-36_E6 | undefined | Firma EIP-712 operativa del dominio «HotelOperations» en la suite d… | extension-chrome,desktop | proyecto-dapp | real|simulada |

### 05-compra-primaria.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-22_E1 | undefined | Compra primaria completa con calldata pre-verificado y destino canó… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-22_E2 | undefined | Compra primaria completa con calldata pre-verificado y destino canó… | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-22_E3 | undefined | Compra primaria completa con calldata pre-verificado y destino canó… | extension-chrome,desktop | trust | real|simulada |
| REQ-WALLET-22_E4 | undefined | Compra primaria completa con calldata pre-verificado y destino canó… | extension-chrome,desktop | phantom | real|simulada |
| REQ-WALLET-22_E5 | undefined | Compra primaria completa con calldata pre-verificado y destino canó… | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-22_E6 | undefined | Cierre del modal durante «Minando» no pierde la reserva de la compra | desktop | proyecto-dapp | real |
| REQ-WALLET-22_E7 | undefined | Recibo sin explorador configurado degrada a hash acortado con copia | desktop | proyecto-dapp | real |
| REQ-WALLET-24_E1 | undefined | Revert del contrato en la compra se muestra con su motivo legible y… | extension-chrome,desktop | metamask,proyecto-dapp | real |
| REQ-WALLET-24_E2 | undefined | Revert del contrato en la compra se muestra con su motivo legible y… | extension-chrome,desktop | metamask,proyecto-dapp | real |
| REQ-WALLET-24_E3 | undefined | Noche vendida a otro entre la revisión y la firma se detecta sin ll… | extension-chrome,desktop | metamask | real |
| REQ-WALLET-24_E4 | undefined | Noche vendida a otro entre la revisión y la firma se detecta sin ll… | extension-chrome,desktop | proyecto-dapp | real |
| REQ-WALLET-25_E1 | undefined | Recibo ilegible (D5) — relectura del mismo hash sin volver a firmar | desktop | proyecto-dapp | real |
| REQ-WALLET-41_E1 | undefined | Rechazo del usuario en la firma de la compra (4001) se clasifica «r… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-41_E2 | undefined | Rechazo del usuario en la firma de la compra (4001) se clasifica «r… | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-41_E3 | undefined | Rechazo del usuario en la firma de la compra (4001) se clasifica «r… | extension-chrome,desktop | trust | real|simulada |
| REQ-WALLET-41_E4 | undefined | Rechazo del usuario en la firma de la compra (4001) se clasifica «r… | extension-chrome,desktop | phantom | real|simulada |
| REQ-WALLET-41_E5 | undefined | Rechazo del usuario en la firma de la compra (4001) se clasifica «r… | extension-chrome,desktop | proyecto-dapp | real|simulada |

### 06-reventa.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-26_E1 | undefined | Publicar mi noche en reventa con precio sobre el suelo | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-26_E2 | undefined | Publicar mi noche en reventa con precio sobre el suelo | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-26_E3 | undefined | Publicar mi noche en reventa con precio sobre el suelo | extension-chrome,desktop | trust | real|simulada |
| REQ-WALLET-26_E4 | undefined | Publicar mi noche en reventa con precio sobre el suelo | extension-chrome,desktop | phantom | real|simulada |
| REQ-WALLET-26_E5 | undefined | Publicar mi noche en reventa con precio sobre el suelo | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-26_E6 | undefined | Cancelar, relistar y cancelar el relistado del mismo listado | desktop | proyecto-dapp | real |
| REQ-WALLET-26_E7 | undefined | Intento de listado inválido muestra el motivo del revert en la tarjeta | desktop | proyecto-dapp | real |
| REQ-WALLET-26_E8 | undefined | Intento de listado inválido muestra el motivo del revert en la tarjeta | desktop | proyecto-dapp | real |
| REQ-WALLET-26_E9 | undefined | Intento de listado inválido muestra el motivo del revert en la tarjeta | desktop | proyecto-dapp | real |
| REQ-WALLET-26_E10 | undefined | Intento de listado inválido muestra el motivo del revert en la tarjeta | desktop | proyecto-dapp | real |
| REQ-WALLET-27_E1 | undefined | Compra secundaria con royalty ERC-2981 y acreditación pull al vendedor | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-27_E2 | undefined | Compra secundaria con royalty ERC-2981 y acreditación pull al vendedor | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-27_E3 | undefined | Compra secundaria con royalty ERC-2981 y acreditación pull al vendedor | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-27_E4 | undefined | Importe distinto del listado revierte con IncorrectPayment (no alca… | desktop | proyecto-dapp | simulada |
| REQ-WALLET-27_E5 | undefined | Compra de una reventa cuyo listado quedó obsoleto (check-in o caduc… | desktop | proyecto-dapp | real |
| REQ-WALLET-27_E6 | undefined | Compra de una reventa cuyo listado quedó obsoleto (check-in o caduc… | desktop | proyecto-dapp | real |
| REQ-WALLET-28_E1 | undefined | Cobro del importe pendiente de reventa con «claim» (pull payment AD… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-28_E2 | undefined | Cobro del importe pendiente de reventa con «claim» (pull payment AD… | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-28_E3 | undefined | Cobro del importe pendiente de reventa con «claim» (pull payment AD… | extension-chrome,desktop | trust | real|simulada |
| REQ-WALLET-28_E4 | undefined | Cobro del importe pendiente de reventa con «claim» (pull payment AD… | extension-chrome,desktop | phantom | real|simulada |
| REQ-WALLET-28_E5 | undefined | Cobro del importe pendiente de reventa con «claim» (pull payment AD… | extension-chrome,desktop | proyecto-dapp | real|simulada |

### 07-subastas.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-29_E1 | undefined | Puja válida con revisión previa y firma con valor ETH adjunto | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-29_E2 | undefined | Puja válida con revisión previa y firma con valor ETH adjunto | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-29_E3 | undefined | Puja válida con revisión previa y firma con valor ETH adjunto | extension-chrome,desktop | trust | real|simulada |
| REQ-WALLET-29_E4 | undefined | Puja válida con revisión previa y firma con valor ETH adjunto | extension-chrome,desktop | phantom | real|simulada |
| REQ-WALLET-29_E5 | undefined | Puja válida con revisión previa y firma con valor ETH adjunto | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-29_E6 | undefined | Puja inferior al mínimo se marca inválida en el cliente sin consumi… | desktop | proyecto-dapp | real |
| REQ-WALLET-29_E7 | undefined | Puja fuera de horario revierte con motivo legible (no alcanzable de… | desktop | proyecto-dapp | simulada |
| REQ-WALLET-29_E8 | undefined | Anti-sniping — puja en los últimos 5 minutos desplaza el cierre vis… | desktop | proyecto-dapp | real |
| REQ-WALLET-30_E1 | undefined | Pujador superado (outbid) retira su ETH de "pendingWithdrawals" | extension-chrome,desktop | metamask | real |
| REQ-WALLET-30_E2 | undefined | Pujador superado (outbid) retira su ETH de "pendingWithdrawals" | extension-chrome,desktop | rabby | real |
| REQ-WALLET-30_E3 | undefined | Pujador superado (outbid) retira su ETH de "pendingWithdrawals" | extension-chrome,desktop | proyecto-dapp | real |
| REQ-WALLET-42_E1 | undefined | Cierre temporal y liquidación «settle»: sin acción del huésped y co… | extension-chrome,desktop | proyecto-dapp,relayer-admin | real |

### 08-checkin-checkout.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-35_E1 | undefined | Resguardo emitido con la firma del titular, presentado y canjeado c… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-35_E2 | undefined | Resguardo emitido con la firma del titular, presentado y canjeado c… | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-35_E3 | undefined | Resguardo emitido con la firma del titular, presentado y canjeado c… | extension-chrome,desktop | trust | real|simulada |
| REQ-WALLET-35_E4 | undefined | Resguardo emitido con la firma del titular, presentado y canjeado c… | extension-chrome,desktop | phantom | real|simulada |
| REQ-WALLET-35_E5 | undefined | Resguardo emitido con la firma del titular, presentado y canjeado c… | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-35_E6 | undefined | Resguardo válido canjeado dos veces no repite el check-in (nonce de… | desktop | proyecto-dapp | real |
| REQ-WALLET-35_E7 | undefined | Envío del resguardo por correo y pase móvil (variantes opcionales c… | desktop | proyecto-dapp | simulada |
| REQ-WALLET-43_E1 | undefined | Check-out con notas y cargos: cierre off-chain sin ninguna firma de… | desktop | recepcion-hot-server-side | real |
| REQ-WALLET-43_E2 | undefined | Check-out inválido o sin check-in previo se rechaza con motivo visible | desktop | recepcion-hot-server-side | real |
| REQ-WALLET-43_E3 | undefined | Check-out inválido o sin check-in previo se rechaza con motivo visible | desktop | recepcion-hot-server-side | real |
| REQ-WALLET-43_E4 | undefined | Check-out inválido o sin check-in previo se rechaza con motivo visible | desktop | recepcion-hot-server-side | real |

### 09-burn.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-32_E1 | undefined | Escaneo de candidatas y quema de un lote válido con el relayer serv… | extension-chrome,desktop | relayer-server-side | real |
| REQ-WALLET-32_E2 | undefined | Quema manual por tokenIds con el mismo camino del relayer | desktop | relayer-server-side | real |
| REQ-WALLET-32_E3 | undefined | Lote inválido o con noches de cliente no quema nada | desktop | relayer-server-side | real |
| REQ-WALLET-32_E4 | undefined | Lote inválido o con noches de cliente no quema nada | desktop | relayer-server-side | real |
| REQ-WALLET-32_E5 | undefined | Lote inválido o con noches de cliente no quema nada | desktop | relayer-server-side | real |
| REQ-WALLET-32_E6 | undefined | Lote inválido o con noches de cliente no quema nada | desktop | relayer-server-side | real |
| REQ-WALLET-32_E7 | undefined | Relayer sin configurar responde 503 y el escenario queda BLOCKED (n… | desktop | relayer-server-side | real |
| REQ-WALLET-32_E8 | undefined | Planificador diario del worker quema caducadas sin interacción humana | desktop | burner-hot-server-side | simulada |
| REQ-WALLET-32_E9 | undefined | N/A explícito — la dApp nunca pide al navegador firmar una quema | todas | ninguna,metamask | simulada |

### 10-admin-mint.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-31_E1 | undefined | Mint manual de una noche con re-confirmación TOTP y firma desde la … | extension-chrome,desktop | metamask | real |
| REQ-WALLET-31_E2 | undefined | Mint manual de una noche con re-confirmación TOTP y firma desde la … | extension-chrome,desktop | proyecto-dapp | real |
| REQ-WALLET-31_E3 | undefined | Mint sin rol MINTER en la cartera se rechaza sin crear la noche | desktop | proyecto-dapp | real |
| REQ-WALLET-31_E4 | undefined | Mint bloqueado en pausa y con datos inválidos muestra su motivo sin… | desktop | proyecto-dapp | real |
| REQ-WALLET-31_E5 | undefined | Mint bloqueado en pausa y con datos inválidos muestra su motivo sin… | desktop | proyecto-dapp | real |
| REQ-WALLET-31_E6 | undefined | Mint bloqueado en pausa y con datos inválidos muestra su motivo sin… | desktop | proyecto-dapp | real |
| REQ-WALLET-31_E7 | undefined | Mint bloqueado en pausa y con datos inválidos muestra su motivo sin… | desktop | proyecto-dapp | real |
| REQ-WALLET-44_E1 | undefined | Publicación de habitación con firma EIP-191 de la huella por la car… | extension-chrome,desktop | metamask | real |
| REQ-WALLET-44_E2 | undefined | Publicación de habitación con firma EIP-191 de la huella por la car… | extension-chrome,desktop | proyecto-dapp | real |
| REQ-WALLET-44_E3 | undefined | Publicación rechazada por firma inválida, TOTP ausente o mínimos si… | desktop | proyecto-dapp | real |
| REQ-WALLET-44_E4 | undefined | Publicación rechazada por firma inválida, TOTP ausente o mínimos si… | desktop | proyecto-dapp | real |
| REQ-WALLET-44_E5 | undefined | Publicación rechazada por firma inválida, TOTP ausente o mínimos si… | desktop | proyecto-dapp | real |
| REQ-WALLET-44_E6 | undefined | Publicación rechazada por firma inválida, TOTP ausente o mínimos si… | desktop | proyecto-dapp | real |
| REQ-WALLET-44_E7 | undefined | Publicación rechazada por firma inválida, TOTP ausente o mínimos si… | desktop | proyecto-dapp | real |
| REQ-WALLET-44_E8 | undefined | Publicación rechazada por firma inválida, TOTP ausente o mínimos si… | desktop | proyecto-dapp | real |
| REQ-WALLET-44_E9 | undefined | La firma de la huella es opcional: publicar sin firma queda pendien… | desktop | proyecto-dapp | real |

### 11-saldo-y-gas.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-23_E1 | undefined | Saldo insuficiente se avisa antes de pedir la firma y no difunde ni… | extension-chrome,desktop | metamask | real |
| REQ-WALLET-23_E2 | undefined | Saldo insuficiente se avisa antes de pedir la firma y no difunde ni… | extension-chrome,desktop | rabby | real |
| REQ-WALLET-23_E3 | undefined | Saldo insuficiente se avisa antes de pedir la firma y no difunde ni… | extension-chrome,desktop | proyecto-dapp | real |
| REQ-WALLET-23_E4 | undefined | Recuperación del saldo con el faucet embebido y reintento de la com… | desktop | proyecto-dapp | real |
| REQ-WALLET-23_E5 | undefined | Compra en Android con saldo insuficiente vía WalletConnect — subsum… | android | walletconnect | simulada |
| REQ-WALLET-40_E1 | undefined | Transacciones de negocio firmadas y minadas con fees EIP-1559 sobre… | extension-chrome,desktop | metamask | real |
| REQ-WALLET-40_E2 | undefined | Transacciones de negocio firmadas y minadas con fees EIP-1559 sobre… | extension-chrome,desktop | metamask | real |
| REQ-WALLET-40_E3 | undefined | Transacciones de negocio firmadas y minadas con fees EIP-1559 sobre… | extension-chrome,desktop | rabby | real |
| REQ-WALLET-40_E4 | undefined | Transacciones de negocio firmadas y minadas con fees EIP-1559 sobre… | extension-chrome,desktop | rabby | real |
| REQ-WALLET-40_E5 | undefined | Transacciones de negocio firmadas y minadas con fees EIP-1559 sobre… | extension-chrome,desktop | proyecto-dapp | real |
| REQ-WALLET-40_E6 | undefined | Transacciones de negocio firmadas y minadas con fees EIP-1559 sobre… | extension-chrome,desktop | proyecto-dapp | real |
| REQ-WALLET-40_E7 | undefined | Cartera simulada con rechazo de EIP-1559 degrada con su error propi… | desktop | proyecto-dapp | simulada |
| REQ-WALLET-41_E1 | undefined | La propia cartera bloquea la firma por fondos o fee insuficientes y… | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-41_E2 | undefined | La propia cartera bloquea la firma por fondos o fee insuficientes y… | extension-chrome,desktop | proyecto-dapp | real|simulada |

### 12-faucet-y-respaldo.feature

| Caso | REQ | Escenario | Plataforma | Cartera | Modo |
|---|---|---|---|---|---|
| REQ-WALLET-37_E1 | undefined | Dispensación del faucet on-chain acredita 30 ETH y activa el cooldown | extension-chrome,desktop | proyecto-dapp | real|simulada |
| REQ-WALLET-37_E2 | undefined | Dispensación del faucet on-chain acredita 30 ETH y activa el cooldown | extension-chrome,desktop | metamask | real|simulada |
| REQ-WALLET-37_E3 | undefined | Dispensación del faucet on-chain acredita 30 ETH y activa el cooldown | extension-chrome,desktop | rabby | real|simulada |
| REQ-WALLET-37_E4 | undefined | Dispensación del faucet on-chain acredita 30 ETH y activa el cooldown | extension-chrome,desktop | trust | real|simulada |
| REQ-WALLET-37_E5 | undefined | Dispensación del faucet on-chain acredita 30 ETH y activa el cooldown | extension-chrome,desktop | phantom | real|simulada |
| REQ-WALLET-37_E6 | undefined | Segunda dispensación antes de 24 horas revierte con FaucetCooldownA… | extension-chrome,desktop | metamask,proyecto-dapp | real |
| REQ-WALLET-38_E1 | undefined | Saldo del faucet por debajo del umbral dispara la alerta lowBalance | extension-chrome,desktop | metamask,proyecto-dapp | simulada |
| REQ-WALLET-38_E2 | undefined | Build sin dirección de faucet no muestra botón (N/A declarado, no F… | extension-chrome,desktop | metamask,proyecto-dapp | real |
| REQ-WALLET-39_E1 | undefined | La dApp no custodia claves y el respaldo vive en la cartera (indaga… | desktop | proyecto-dapp | simulada |
| REQ-WALLET-39_E2 | undefined | La dApp no custodia claves y el respaldo vive en la cartera (indaga… | desktop | metamask | simulada |

## 3 · Resumen de cobertura

| Métrica | Valor |
|---|---|
| Ficheros .feature | 12 |
| Escenarios declarados | 72 |
| Casos expandidos (filas de Ejemplos incluidas) | 186 |
| REQ-WALLET cubiertos | 44/44 |
| Prioridades de casos | alta 101 · media 70 · baja 15 |
| Modos de ejecución (un caso puede admitir ambos) | real 172 · simulada 121 |
| Casos por plataforma (un caso puede listar varias) | extension-chrome 104 · desktop 145 · android 5 · todas 31 |
