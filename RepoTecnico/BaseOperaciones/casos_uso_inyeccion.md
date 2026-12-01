# Casos de uso de inyección de datos operativos

> **Proyecto**: `hotel-room-mcp-trazable` · **Skill**: `@inyecta-datos` · **Paso 2** (documentación de casos de uso)
> **Estado**: creado 2026-12-01 como parte de la actualización certificada de Base de Operaciones.
> **Estado de partida verificado (2026-12-01)**: plataforma en **estado virgen** — 0 habitaciones, 0 noches, 0
> ventas, 0 listados; `admin@hotel.es` y `recepcion@hotel.es` activos en BD; acct0 con todos los roles
> on-chain; acct4–acct9 con 0 ETH; worker en puerto 8787 sin respuesta; imagen `116-Doble-2026-11-22-1.jpg`
> faltante. Véase [`verificacion_datos.md`](verificacion_datos.md).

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
**Datos de entrada**: 40 habitaciones, plantas 1–4, 10 por planta (3 dobles, 2 suites, 5 simples por planta), precios (simple 0,06 ETH / doble 0,10 ETH / suite 0,80 ETH), estado `DRAFT`, 8 servicios del catálogo, 1 foto por tipo de `docs/imagenes/`.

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
| Imagen canónica faltante | ⚠️ `116-Doble-2026-11-22-1.jpg` no existe (GAP certificado 2026-12-01) |

**Datos verificados como previos**: catálogos `room_types=3`, `room_amenities=8`, `room_space_types=6` (verificados con `psql` 2026-12-01). Imágenes: 3 de 4 canónicas existen; `116-Doble-2026-11-22-1.jpg` falta.

---

## CU-INJ-2 · Registro on-chain de habitaciones (`registerRoom`)

**Actor**: cuenta con `MINTER_ROLE` (en la cadena vigente solo acct0 lo tiene; acct1 declara la clave en `.env` pero no tiene el rol — ver [`verificacion_datos.md`](verificacion_datos.md) §D).  
**Contrato**: `HotelNights` `0x9A676e781A523b5d0C0e43731313A708CB607508`.

```mermaid
sequenceDiagram
    participant R as Relayer (acct0 / MINTER_ROLE)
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

**Dato previo verificado**: acct0 tiene `MINTER_ROLE` ✅; acct1/acct2 no lo tienen ⚠️.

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

**Actores**: comprador (wallet de huésped, acct4–acct9 tras faucet), vendedor (reventa).  
**Contrato**: `HotelNights` (`buy()` / `buyResale()` con royalty EIP-2981).

```mermaid
sequenceDiagram
    participant C as Comprador (huésped)
    participant H as HotelNights
    participant V as Vendedor (reventa)
    participant T as Tesorería (acct0)
    C->>H: buy(tokenId) + precio
    H-->>C: transferencia del token; venta en sale_events
    alt reventa
    V->>H: buyResale(tokenId) + precio
    H->>T: royalty (royaltyBps por tipo de habitación)
    H-->>V: resto del precio
    end
```

**Requisito de datos**: el comprador necesita ETH para gas y precio — acct4–acct9 tienen 0 ETH (GAP de saldo: requieren faucet).  
**Reglas**: `minListingPrice() = 0,01 ETH`; royalty por tipo de habitación (`royaltyBpsOf`); reventa entre huéspedes.

---

## CU-INJ-5 · Check-in on-chain (`markCheckedIn`)

**Actor**: recepción con `RECEPTION_ROLE` (en la cadena vigente solo acct0 lo tiene).  
**Contrato**: `HotelNights` `markCheckedIn(...)` ancla el check-in del titular de una noche viva.

```mermaid
sequenceDiagram
    participant Rec as Recepción (acct0 / RECEPTION_ROLE)
    participant H as HotelNights
    participant DB as BD hotel_nft (reservations)
    Rec->>H: markCheckedIn(tokenId, ...) firmado
    H-->>Rec: evento de check-in anclado
    Rec->>DB: reservation_status_history (check-in off-chain)
```

**Dato verificado**: 0 check-ins on-chain hoy; el dato de recepción vive solo en BD hasta que se inyecte on-chain (hallazgo previo, sin decisión aún).

---

## CU-INJ-6 · Quema de noches caducadas (`burnExpired`)

**Actor**: cuenta con `BURNER_ROLE` (acct0 lo tiene; `BURNER_WALLET_PRIVATE_KEY` declara acct0 en `.env`).  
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

**Estado verificado 2026-12-01**: existen owner y recepción; **no existen** cuentas `HOUSEKEEPING` ni `MAINTENANCE`; capa B (turnos, repartos, incidencias) sin inyectar.

**Decisiones pendientes antes de inyectar personal**: alcance (solo capa A o también capa B), método (API vs BD directa), plantilla de personas y correos por rol.

---

## Matriz de trazabilidad de inyección

| CU | Precede | Requiere | Cuenta on-chain | Tabla BD principal | Verificado 2026-12-01 |
|---|---|---|---|---|---|
| CU-INJ-1 | — | catálogos + imágenes | — | `rooms`, `room_images`, ... | ✅ catálogos OK; ⚠️ imagen 116 falta |
| CU-INJ-2 | CU-INJ-1 | `MINTER_ROLE` | acct0 ✅ (acct1 ❌) | `rooms` (espejo) | ✅ |
| CU-INJ-3 | CU-INJ-2 | `MINTER_ROLE` | acct0 ✅ | `nfts`, `room_mint_jobs` | ✅ (0 noches hoy) |
| CU-INJ-4 | CU-INJ-3 | comprador con ETH | acct4–9 (0 ETH ⚠️) | `sale_events`, `nfts` | ⚠️ saldo 0 en huéspedes |
| CU-INJ-5 | CU-INJ-4 | `RECEPTION_ROLE` | acct0 ✅ (acct2 ❌) | `reservations`, `reservation_status_history` | ✅ (0 check-ins) |
| CU-INJ-6 | CU-INJ-3 | `BURNER_ROLE` | acct0 ✅ | `nfts` (BURNED) | ✅ (0 noches hoy) |
| CU-INJ-7 | — | `AES_SECRET_KEY` | — | `admin_users`, `mfa_recovery_codes` | ✅ (2 usuarios, 16 códigos) |

---

## Notas de operación para la inyección

- El script `planta.ts` **nunca se ejecuta automáticamente**: pide confirmación interactiva (`--yes` para no interactivo) y registra cada ejecución en `.deploy-logs/planta-<fecha>.log`.
- `inject-data.ts` vive en `packages/contracts/scripts/inject-data.ts` (se ejecuta con `pnpm --filter @hotel/contracts exec tsx scripts/inject-data.ts`); incluye confirmación interactiva antes de cambios.
- Antes de cualquier inyección con fondos reales de gas: verificar `cast balance` de la cuenta firmante (acct4–acct9 tienen 0 ETH hoy).
