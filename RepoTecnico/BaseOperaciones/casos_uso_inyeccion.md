# Casos de uso de inyección de datos operativos

> **Proyecto**: `hotel-room-mcp-trazable` · **Skill**: `@inyecta-datos` · **Paso 2**
> **Estado**: actualizado 2026-12-20 con el redespliegue Anlu ES en staging.
> **Estado de partida verificado (2026-12-20)**: 0 habitaciones, 0 noches, 0 ventas, 0 listados;
> único operador `admin@hotel.es`; `HotelNights` `0x12F4…4814a`, `HotelOperations`
> `0x8631…5287` y `NightAuction` `0x5bA8…Ef9A` desplegados en el Anvil global (`chainId 31337`);
> 5 servicios sanos; las hot-wallets con rol salvo la admin están a **0 ETH** y sin roles
> asignados en los nuevos contratos. Véase [`verificacion_datos.md`](verificacion_datos.md).

---

## Índice de casos de uso

| ID | Caso de uso | Tipo | Estado de los datos |
|---|---|---|---|
| CU-INJ-1 | Alta de planta de habitaciones (50 fichas + fotos + publicación opcional) | Principal | Datos por crear desde cero (estado virgen) |
| CU-INJ-2 | Registro on-chain de habitaciones (`registerRoom`) | Principal | Requiere CU-INJ-1 previo |
| CU-INJ-3 | Acuñación de noches (ventana de 90 noches por habitación) | Principal | Requiere CU-INJ-2 |
| CU-INJ-4 | Venta primaria y reventa con royalty (ERC-2981) | Alternativo | Requiere CU-INJ-3 + huéspedes con ETH |
| CU-INJ-5 | Check-in on-chain (`markCheckedIn` por recepción) | Alternativo | Requiere venta previa |
| CU-INJ-6 | Quema de noches caducadas (`burnExpired`) | Alternativo / mantenimiento | Requiere noches vivas caducadas |
| CU-INJ-7 | Alta de personal de panel (capa A: `admin_users` + `mfa_recovery_codes`) | Principal | Independiente de la cadena; requiere `AES_SECRET_KEY` |

---

## CU-INJ-1 · Alta de planta de habitaciones

**Actor**: operador owner (`admin@hotel.es`, `DEFAULT_ADMIN_ROLE`).  
**Script**: `scripts/planta.ts` (modo seco por defecto; `--apply` ejecuta; `--yes` salta la confirmación interactiva).  
**Datos de entrada**: 50 habitaciones en dos plantas (101–115 simple, 116–130 doble, 201–220 suite).
Los precios de arranque que declara `scripts/planta.ts` son 0,06 / 0,10 / 0,80 ETH
(simple/doble/suite); el maestro `buildRoomSeed()` de `packages/shared` declara 0,05 / 0,09 / 0,25 ETH
(divergencia a unificar antes de inyectar). Estado `DRAFT`, 8 servicios del catálogo, 1 foto por
tipo de `docs/imagenes/`.

```mermaid
flowchart TD
    O[Owner: ejecuta planta.ts --apply --yes] -->|1| S{Modo seco?}
    S -- sí --> P[Imprime plan; no crea nada]
    S -- no --> TOTP[TOTP del owner si --publish]
    TOTP --> A[POST /api/admin/rooms por habitación: fields + servicios + espacios]
    A --> R[("rooms")] --> L[("room_amenity_links")]
    A --> Sp[("room_spaces")]
    U[POST /api/admin/rooms/{id}/images: fichero multipart] --> I[("room_images")]
    I --> F[("docs/imagenes/<nº>-<Tipo>-<fecha>-<n>.jpg")]
    R --> Pub[POST /api/admin/rooms/{id}/publish con TOTP]
    Pub --> RP[("room_publications") + ventana de 90 noches acuñada]
```

**Flujo principal (éxito)**:

1. Ejecutar `planta.ts` en modo seco → imprime plan sin crear nada.
2. Ejecutar con `--apply --yes` → para cada habitación: crea fila en `rooms`, enlaces en `room_amenity_links` y `room_spaces` (validados contra catálogos `room_amenities` / `room_space_types`), sube foto con nombre canónico a `room_images` (fichero en `docs/imagenes/`), opcionalmente publica con TOTP.
3. Idempotencia: volver a ejecutar omite lo que ya existe (consulta previa) y no duplica fotos.

**Flujos alternativos**:

| Escenario | Comportamiento |
|---|---|
| HTTP 429 Edge WAF (alta en ráfaga) | El script reintenta con retroceso exponente y espacia las altas |
| HTTP 409 (habitación ya existe) | Se omite; no se vuelve a enviar la alta (ahorra cuota del WAF) |
| Servicio/espacio no en catálogo | La alta se rechaza (validación contra `room_amenities` / `room_space_types`) |
| Ficha sin descripción en español o sin imagen | No se puede publicar (D-6, D-20, D-21) |
| Imagen fuente faltante | Las tres fuentes usadas por `planta.ts` (`101-Simple-2026-09-28-1.jpg`, `116-Doble-2026-09-28-1.jpg`, `201-Suite-2026-09-28-1.jpg`) existen; el antiguo GAP de la 116 está resuelto |

**Datos verificados como previos**: `rooms=0`, catálogos `room_types=3`, `room_amenities=8`,
`room_space_types=6`; 0 habitaciones registradas on-chain (`isRoomRegistered=false` en las 50).
Las imágenes fuente existen (ver [`verificacion_datos.md`](verificacion_datos.md) §F).

---

## CU-INJ-2 · Registro on-chain de habitaciones (`registerRoom`)

**Actor**: wallet con `MINTER_ROLE`: `0xeCd16D70D380445891fa217739B5987B539B9607`
(`hotel-minter-relayer-private-key`), **0 ETH** → debe fondearse antes de registrar/mintear.
**Contrato**: `HotelNights` `0x12F4f5fBda81E032d2d63DABB43472f82004814a`.

```mermaid
sequenceDiagram
    participant R as Relayer minter (0xeCd1…9607 / MINTER_ROLE)
    participant C as Contrato HotelNights
    participant DB as BD hotel_nft (rooms)
    R->>C: registerRoom(room_number, room_type)
    C-->>R: evento RoomRegistered
    R->>DB: espejar room_number en rooms (registro on-chain ↔ off-chain)
```

**Flujo principal**:

1. Para cada habitación dada de alta en `rooms`, llamar `registerRoom(room, roomType)` on-chain.
2. El contrato emite el evento; la BD espeja `room_number`.

**Flujos alternativos / errores**:

| Escenario | Comportamiento |
|---|---|
| Habitación ya registrada on-chain | La transacción revierte; consultar antes de registrar |
| Sin `MINTER_ROLE` en el firmante | Revierte por AccessControl |
| Contrato pausado (`paused()=true`) | Revierte; actualmente `paused()=false` (verificado) |

**Dato verificado**: el minter relayer tiene `MINTER_ROLE` ✅ pero saldo 0 ETH ⚠️; el admin no
tiene `MINTER_ROLE`.

---

## CU-INJ-3 · Acuñación de noches (ventana de 90 noches)

**Actor**: relayer con `MINTER_ROLE`.  
**Datos**: por cada habitación publicada, se acuña la ventana de noches (ERC-721, token = habitación + fecha) con precio del catálogo; estado `AVAILABLE` en `nfts`.

```mermaid
flowchart TD
    Pub[room_publications: ventana de 90 noches] --> Job[("room_mint_jobs") -- D-85: cola de acuñación]
    Job --> Mint[relayer: mint(room, date, price, metadataURI)]
    Mint --> NFT[("nfts") estado AVAILABLE]
    NFT --> Cat[Catálogo web: noches con precio]
    Cat --> Buy[disponible para buy() por huésped]
```

**Precondición**: habitación publicada (`PUBLICADA`).  
**Dato verificado**: 0 noches acuñadas hoy (estado virgen).

---

## CU-INJ-4 · Venta primaria y reventa con royalty

**Actores**: comprador (wallet de huésped con ETH; no hay carteras de huésped configuradas en el
entorno actual), vendedor (reventa).
**Contrato**: `HotelNights` (`buy()` / `buyResale()` con royalty EIP-2981).

```mermaid
sequenceDiagram
    participant C as Comprador (huésped)
    participant H as HotelNights
    participant V as Vendedor (reventa)
    participant T as Tesorería (0xC00B… / hotel-admin-private-key)
    C->>H: buy(tokenId) + precio
    H-->>C: transferencia del token; venta en sale_events
    alt reventa
    V->>H: buyResale(tokenId) + precio
    H->>T: royalty (royaltyBps por tipo de habitación)
    H-->>V: resto del precio
    end
```

**Requisito de datos**: el comprador necesita ETH para gas y precio. Las cuentas clásicas de Anvil
no tienen roles y no son carteras de huésped del proyecto; para simular compras hay que declarar
`GUEST_PRIVATE_KEYS`/carteras con fondos o usar el faucet de la plataforma. Hoy no hay compradores
configurados ni reservas.
**Reglas**: `minListingPrice() = 0,01 ETH`; royalty por tipo de habitación (`royaltyBpsOf`); reventa entre huéspedes.

---

## CU-INJ-5 · Check-in on-chain (`markCheckedIn`)

**Actor**: recepción con `RECEPTION_ROLE`: wallet `0x850Ba3d8e6562de8a123d783459be0535e310dEC`
(`hotel-reception-private-key`), **0 ETH** → debe fondearse para el anclaje.
**Contrato**: `HotelNights` `markCheckedIn(...)` ancla el check-in del titular de una noche viva.

```mermaid
sequenceDiagram
    participant Rec as Recepción (0x850B…0dEC / RECEPTION_ROLE)
    participant H as HotelNights
    participant DB as BD hotel_nft (reservations)
    Rec->>H: markCheckedIn(tokenId, ...) firmado
    H-->>Rec: evento de check-in anclado
    Rec->>DB: reservation_status_history (check-in off-chain)
```

**Dato verificado**: 0 check-ins on-chain hoy; el dato de recepción vive solo en BD hasta que se inyecte on-chain (hallazgo previo, sin decisión aún).

---

## CU-INJ-6 · Quema de noches caducadas (`burnExpired`)

**Actor**: cuentas con `BURNER_ROLE`: `0x78d4f0acd2bF323C3b519DF2055Be1c1E43b0AD5`
(`hotel-burner-private-key`) y `0x059CC68D1eA74bD30b0e3565f0fa480bdC03d26B`
(`hotel-relayer-private-key`); **ambas con 0 ETH**. El worker registró `INSUFFICIENT_GAS` y la quema
quedó suspendida.
**Límite**: máximo `burnBatchMax() = 50` tokenIds por lote.

```mermaid
flowchart TD
    Sched[burn-scheduler: 12:00 Europe/Madrid] --> Cand[burn-candidates: noches AVAILABLE caducadas]
    Cand --> Batch[burnExpired(tokenIds[]) máx. 50 por lote]
    Batch --> NFT[("nfts") estado BURNED]
    NFT --> Cat[Catálogo web: no ofrecer noches quemadas (guardian burn-candidates)]
```

**Precondición**: noches vivas caducadas. Hoy hay 0 noches (estado virgen); se demuestra con noches caducadas o `BURN_INTERVAL_MS` en dev.

---

## CU-INJ-7 · Alta de personal de panel (capa A)

**Actor**: owner con `DEFAULT_ADMIN_ROLE`.  
**Vías**: API (`POST /api/admin/system/users` → `AuthService.provisionUser`) o directa a BD (misma clase, sin web).  
**Datos**: `admin_users` (username=correo, bcrypt 10 rondas, TOTP cifrado AES-256-GCM con `AES_SECRET_KEY`, rol, active) + `mfa_recovery_codes` (8 códigos, bcrypt, un solo uso).

```mermaid
sequenceDiagram
    participant O as Owner
    participant API as POST /api/admin/system/users
    participant AUTH as AuthService.provisionUser
    participant CR as crypto.ts (AES_SECRET_KEY)
    participant DB as PostgreSQL
    O->>API: {username, role, password?} + sesión owner
    API->>AUTH: provisionUser(username, password, role, 8 códigos)
    AUTH->>CR: encrypt TOTP secret (iv:authTag:ct)
    AUTH->>DB: upsert admin_users + replaceRecoveryCodes
    AUTH-->>O: 201 {password, secret, uri, recoveryCodes} — se muestran una sola vez
```

**Reglas de validación**: correo con `@`; rol del catálogo (`DEFAULT_ADMIN_ROLE`, `RECEPTION_ROLE`, `HOUSEKEEPING`, `MAINTENANCE`); password ≥ 12 si se aporta; username UNIQUE (repetir rota credenciales); sin `AES_SECRET_KEY` falla en cerrado (CWE-798).

**Estado verificado 2026-12-18**: existe solo `admin@hotel.es` (`DEFAULT_ADMIN_ROLE`, 8 códigos de
rescate); **no existe** `recepcion@hotel.es` ni cuentas `HOUSEKEEPING`/`MAINTENANCE`; capa B
(turnos, repartos, incidencias) sin inyectar. `operator_wallets = 0`.

**Decisiones pendientes antes de inyectar personal**: alcance (solo capa A o también capa B), método (API vs BD directa), plantilla de personas y correos por rol.

---

## Matriz de trazabilidad de inyección

| CU | Precede | Requiere | Cuenta on-chain | Tabla BD principal | Verificado 2026-12-18 |
|---|---|---|---|---|---|
| CU-INJ-1 | — | catálogos + imágenes | — | `rooms`, `room_images`, ... | ✅ catálogos OK; 0 rooms; imágenes OK |
| CU-INJ-2 | CU-INJ-1 | `MINTER_ROLE` + gas | minter relayer `0xeCd1…9607` (0 ETH ⚠️) | `rooms` (espejo) | ⚠️ rol sí, gas no |
| CU-INJ-3 | CU-INJ-2 | `MINTER_ROLE` + gas | minter relayer `0xeCd1…9607` (0 ETH ⚠️) | `nfts`, `room_mint_jobs` | ⚠️ rol sí, gas no; 0 noches |
| CU-INJ-4 | CU-INJ-3 | comprador con ETH | sin carteras de huésped configuradas | `sale_events`, `nfts` | ⚠️ faltan compradores/fondos |
| CU-INJ-5 | CU-INJ-4 | `RECEPTION_ROLE` + gas | reception `0x850B…0dEC` (0 ETH ⚠️) | `reservations`, `reservation_status_history` | ⚠️ rol sí, gas no; 0 check-ins |
| CU-INJ-6 | CU-INJ-3 | `BURNER_ROLE` + gas | burner `0x78d4…0AD5` / relayer `0x059C…d26B` (0 ETH ⚠️) | `nfts` (BURNED) | ⚠️ rol sí, gas no; 0 noches |
| CU-INJ-7 | — | `AES_SECRET_KEY` | — | `admin_users`, `mfa_recovery_codes` | ✅ (1 usuario, 8 códigos) |

---

## Notas de operación para la inyección

- El script `planta.ts` **nunca se ejecuta automáticamente**: pide confirmación interactiva (`--yes` para no interactivo) y registra cada ejecución en `.deploy-logs/planta-<fecha>.log`.
- `inject-data.ts` vive en `packages/contracts/scripts/inject-data.ts` (se ejecuta con `pnpm --filter @hotel/contracts exec tsx scripts/inject-data.ts`); incluye confirmación interactiva antes de cambios.
- Antes de cualquier inyección con fondos reales de gas: verificar `cast balance` de la wallet
  firmante. Las hot-wallets de minter, reception, burner, relayer y anchor están a 0 ETH; las
  cuentas clásicas de Anvil no tienen roles y no son las wallets del proyecto.
