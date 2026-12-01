# Estructura de datos — alta de una habitación (actualizado 2026-11-27; verificación certificada 2026-12-01)

> **Alcance de este documento** (§1–§4): alta de una habitación → script [`scripts/planta.ts`](../../scripts/planta.ts).
> **Personal que opera el sistema** (§5): documento propio → [`estructura_datos_personal.md`](estructura_datos_personal.md).
>
> **Skill**: `@inyecta-datos` · **Proyecto**: `hotel-room-mcp-trazable`
> **Contexto**: la plataforma está en **estado virgen** (plataforma limpia): base off-chain vacía (0 habitaciones, 0 noches, 0 ventas, 0 listados) y contrato `HotelNights` recién desplegado sin habitaciones registradas. Este documento describe **todo lo que hay que escribir** para que una habitación exista y se vea en la web, que es la base del script `@planta`.
>
> **Verificación certificada 2026-12-01**: cada dato de este documento fue probado contra el entorno real
> (`cast` contra `http://127.0.0.1:8545`, `psql` contra `hotel_nft`, sistema de ficheros de
> `docs/imagenes/`). El registro completo de evidencias está en [`verificacion_datos.md`](verificacion_datos.md).
> Los datos corregidos con respecto a versiones previas se marcan como ⚠️ **CORREGIDO**.

## 1. Proceso: qué se crea al dar de alta una habitación

```mermaid
flowchart LR
  A["POST /api/admin/rooms<br/>(campos + servicios + espacios)"] --> R[("rooms")]
  A --> L[("room_amenity_links")]
  A --> S[("room_spaces")]
  A --> U["/api/admin/rooms/{id}/images<br/>(multipart 'file')"] --> I[("room_images")]
  I --> F["docs/imagenes/&lt;nº&gt;-&lt;Tipo&gt;-&lt;fecha&gt;-&lt;n&gt;.jpg"]
  R --> P["POST /api/admin/rooms/{id}/publish<br/>(TOTP)"] --> RT[("room_publications<br/>+ ventana de 90 noches acuñada")]
```

Reglas que condicionan la inyección:

1. **El alta crea la ficha, no la publicación.** La habitación nace en `DRAFT`; publicar exige TOTP y
   acuña la ventana de noches (es un caso de uso aparte).
2. **La foto es un fichero + una fila.** El nombre es canónico
   (`<nº>-<Simple|Doble|Suite>-<AAAA-MM-DD>-<1..5>.jpg`), el fichero vive en `docs/imagenes/` y
   `room_images.file_name` es **UNIQUE**: dos habitaciones no pueden compartir el mismo nombre de
   fichero, así que cada habitación necesita el suyo (se materializa copiando la foto de su tipo).
3. **Servicios y espacios son opcionales en el alta** y se validan contra el catálogo
   (`room_amenities`, `room_space_types`): un código que no exista en el catálogo se rechaza.

## 2. Entidades implicadas

| Tabla | Papel | Campos que escribe el alta |
|---|---|---|
| `rooms` | Maestro de la habitación | `room_number` (único), `floor`, `room_type`, `capacity`, `beds`, `size_m2`, `description_es/en/ru`, `base_rate_wei`, `view_kind`, `has_balcony`, `is_accessible`, `decor_style`, `decor_palette`, `decor_materials`, `decor_notes_es/en/ru`, `publication_status`, `operational_status` |
| `room_amenity_links` | Servicios asignados (N:M) | `room_id`, `amenity_code` |
| `room_spaces` | Espacios con su superficie | `room_id`, `space_code`, `size_m2`, `sort_order` |
| `room_images` | Galería (fichero + metadatos) | `room_id`, `file_name` (UK), `storage_path`, `position`, `is_cover`, `alt_text_es/en/ru`, `mime_type`, `byte_size`, `uploaded_by` |
| `room_amenities` | **Catálogo** de servicios | `code`, `name_es/en/ru`, `sort_order` |
| `room_space_types` | **Catálogo** de espacios | `code`, `name_es/en/ru`, `sort_order` |
| `room_types` | **Catálogo** de tipos | `code` (`SIMPLE`/`DOBLE`/`SUITE`), capacidad base, `royalty_bps` |

### Relaciones

```mermaid
erDiagram
    ROOM_TYPES ||--o{ ROOMS : "clasifica"
    ROOMS ||--o{ ROOM_AMENITY_LINKS : "ofrece"
    ROOM_AMENITIES ||--o{ ROOM_AMENITY_LINKS : "se asigna"
    ROOMS ||--o{ ROOM_SPACES : "tiene"
    ROOM_SPACE_TYPES ||--o{ ROOM_SPACES : "tipifica"
    ROOMS ||--o{ ROOM_IMAGES : "ilustra"
    ROOMS ||--o{ ROOM_PUBLICATIONS : "se publica"
    ROOMS {
        uuid id PK
        int room_number UK
        int floor
        varchar room_type FK
        int capacity
        int beds
        numeric base_rate_wei
        varchar publication_status
        varchar operational_status
    }
    ROOM_IMAGES {
        uuid id PK
        uuid room_id FK
        varchar file_name UK
        text storage_path
        int position
        boolean is_cover
    }
```

## 3. Catálogos vigentes (lo que se puede asignar hoy)

| Catálogo | Códigos |
|---|---|
| Tipos de habitación | `SIMPLE`, `DOBLE`, `SUITE` |
| Servicios (`room_amenities`) | `WIFI`, `AC`, `HEATING`, `TV`, `PRIVATE_BATH`, `BALCONY`, `SEA_VIEW`, `MINIBAR` |
| Espacios (`room_space_types`) | `DORMITORIO`, `SALON`, `BANO`, `TERRAZA`, `COCINA`, `VESTIDOR` |
| Vistas (`rooms.view_kind`, CHECK) | `SEA`, `GARDEN`, `INTERIOR` |

**Gaps detectados y decididos con el responsable:** «servicio a la habitación», «escritorio de
trabajo», «jacuzzi» e «iluminación graduable» **no tienen código** de servicio, así que quedan
redactados en las descripciones (no se amplía el catálogo). «Vista a la piscina» se representa con
`view_kind = GARDEN` (la piscina está en la zona de jardín), también descrito en el texto.

## 4. Datos vigentes del parque (estado actual: virgen, 2026-11-27)

La plataforma está en **estado virgen** tras el redeploy completo del 2026-11-27. No hay habitaciones,
noches, ventas ni listados. Los datos se deben crear desde cero con `scripts/planta.ts`.

| Dato | Valor actual (virgen, verificado 2026-12-01) | Evidencia |
|---|---|---|
| Habitaciones en BD (`rooms`) | **0** | `psql` → `rooms: 0` |
| Habitaciones registradas on-chain | **0** | `cast code` del contrato vivo; sin eventos `Mint` de habitación |
| Publicaciones (`room_publications`) | **0** | `psql` → `room_publications: 0` |
| Fotos (`room_images`) | **0** | `psql` → `room_images: 0` |
| Noches acuñadas (`nfts`) | **0** | `psql` → `nfts: 0` |
| Ventas (`sale_events`) | **0** | `psql` → `sale_events: 0` |
| Listados activos (`listings`) | **0** | `psql` → `listings: 0` |
| Reservas (`reservations`) | **0** | `psql` → `reservations: 0` |

### Publicación de habitaciones

El script `scripts/planta.ts` incluye una fase de publicación opcional con `--apply --publish`.
Tras crear cada habitación y subir su foto, llama a `POST /api/admin/rooms/[id]/publish` con TOTP
del operador owner para pasar la ficha de `DRAFT` a `PUBLICADA`. Requiere que la habitación tenga
descripción en español y al menos una imagen (D-6, D-20, D-21).

```bash
# Solo plan (modo seco)
pnpm --filter @hotel/shared exec tsx ../../scripts/planta.ts

# Crear habitaciones, subir fotos y publicarlas
ADMIN_USER=admin@hotel.es ADMIN_PASSWORD=... ADMIN_TOTP_SECRET=... \
  pnpm --filter @hotel/shared exec tsx ../../scripts/planta.ts --apply --publish --yes

# Solo publicar habitaciones existentes que tengan foto
ADMIN_USER=admin@hotel.es ADMIN_PASSWORD=... ADMIN_TOTP_SECRET=... \
  pnpm --filter @hotel/shared exec tsx ../../scripts/planta.ts --images-only --apply --publish --yes
```

Las imágenes por tipo se toman de `docs/imagenes/` (una imagen por tipo, reutilizada para todas las
habitaciones de ese tipo):

| Tipo | Imagen de origen en `docs/imagenes/` | Estado verificado 2026-12-01 |
|------|--------------------------------------|------------------------------|
| Simple | `106-Simple-2026-11-22-1.jpg` | ✅ existe (444 KB) |
| Doble | `101-Doble-2026-11-22-1.jpg` | ✅ existe (444 KB) |
| Doble (habitación 116) | `116-Doble-2026-11-22-1.jpg` | ❌ **GAP: falta el fichero** (existe solo `116-Doble-2026-09-28-1.jpg`) |
| Suite | `204-Suite-2026-11-22-1.jpg` | ✅ existe (150 KB) |

> **Nota:** las imágenes de `docs/imagenes/` fueron renombradas el 2026-11-27 para ajustarlas a la
> planta vigente (habitaciones `x01`–`x03` = Doble, `x04`–`x05` = Suite, `x06`–`x10` = Simple).
> La planta usa una imagen por tipo reutilizada para todas las habitaciones de ese tipo; cada
> habitación necesita su propio nombre canónico de fichero (`<nº>-<Tipo>-<AAAA-MM-DD>-<n>.jpg`)
> porque `room_images.file_name` es UNIQUE.
>
> **⚠️ CORREGIDO 2026-12-01**: `116-Doble-2026-11-22-1.jpg` no existe en `docs/imagenes/` (166
> archivos totales). El alta de la habitación 116 fallaría en el paso de foto hasta que se
> materialice la imagen o se corrija la referencia. Véase [`verificacion_datos.md`](verificacion_datos.md) §G.

---

## 5. Personal del hotel (operadores del back-office)

El alta del personal que opera el sistema tiene **documento propio**:
[`estructura_datos_personal.md`](estructura_datos_personal.md). Allí están el diccionario completo de
`admin_users` y `mfa_recovery_codes`, el catálogo de roles (D-56), las reglas de validación, el
proceso `provisionUser` y la relación con el personal operativo (capa B, sin FK).

En resumen: la cuenta vive en **`admin_users`** (bcrypt + TOTP cifrado + rol) con sus 8 códigos de
rescate en **`mfa_recovery_codes`**, y el nombre de la persona se referencia después como **texto
libre** en turnos, repartos e incidencias.

---

## 6. Mapa completo de la plataforma (verificado 2026-11-27)

Análisis de `packages/shared/src/db/schema.sql`, de `packages/contracts/src/HotelNights.sol` y de la
cadena viva (chain-id 31337, Anvil local en `http://127.0.0.1:8545`). Los campos de cada tabla están en
el esquema; aquí solo el mapa por dominio.

### 6.1 Dominios de la base de datos (PostgreSQL)

| Dominio | Tablas | Qué guarda |
|---|---|---|
| **Espejo de cadena** | `nfts`, `listings`, `sale_events`, `worker_checkpoints`, `worker_processed_logs`, `worker_sale_history`, `worker_aggregate_counters`, `on_chain_signatures` | Copia legible de las noches (token = habitación + fecha), listados, ventas y el progreso del worker sobre los eventos |
| **Catálogo de habitaciones** | `rooms`, `room_types`, `room_amenities`, `room_amenity_links`, `room_space_types`, `room_spaces`, `room_images`, `room_publications`, `room_mint_jobs`, `room_status_history`, `room_cleaning_checklists`, `room_cleaning_checklist_items` | Ficha de cada habitación, fotos, publicación y cola de acuñación (D-85) |
| **Reservas y estancias** | `reservations`, `reservation_nights`, `reservation_contacts`, `reservation_status_history`, `folios`, `additional_charges`, `stay_checkouts`, `checkin_contingency_logs`, `checkout_incidents`, `damage_charge_guest_notifications`, `hotel_offers`, `reviews`, `activities`, `activity_schedules`, `activity_bookings`, `hotel_images` | Lo que compra y consume el huésped durante la estancia |
| **Operación (housekeeping)** | `housekeeping_shifts`, `housekeeping_assignments`, `housekeeping_inspections`, `housekeeping_room_logs`, `housekeeping_damage_charges` | Turnos, asignaciones y limpiezas |
| **Mantenimiento** | `maintenance_areas`, `maintenance_area_types`, `maintenance_area_tasks`, `maintenance_area_logs`, `maintenance_incidents`, `maintenance_incident_events`, `preventive_plans`, `preventive_tasks` | Incidencias y planes preventivos por área |
| **Suministros** | `supply_items`, `supply_stock_movements`, `supply_alerts` | Stock y alertas de reposición |
| **Personal y acceso** | `admin_users`, `mfa_recovery_codes`, `admin_sessions`, `operator_wallets`, `terminal_operators`, `operator_audit_log` | Operadores, MFA, sesiones y auditoría (ver §5 y `estructura_datos_personal.md`) |
| **Notificaciones** | `email_notifications`, `push_subscriptions` | Cola de correo y web push |
| **Configuración** | `platform_settings` | Parámetros de plataforma |

### 6.2 Entidades on-chain (`HotelNights`)

| Elemento | Valor |
|---|---|
| Contrato `HotelNights` | `0x9A676e781A523b5d0C0e43731313A708CB607508` — código desplegado verificado 2026-12-01 (`name()` = "Hotel Marina del Sol Nights", `symbol()` = "HMSN"). Registro de despliegue: bloque 64324 de la **instancia previa**; cadena actual en ≈14304 |
| Contrato `HotelOperations` | `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853` — código desplegado verificado 2026-12-01. Registro: bloque 40035 de la instancia previa |
| Contrato `NightAuction` | No desplegado en esta instancia local (`NEXT_PUBLIC_AUCTION_ADDRESS` vacío) |
| Cadena | Anvil local `http://127.0.0.1:8545`, chainId 31337, block-time 5 s, bloque ≈14304 en consulta (en ascenso) |
| `paused()` | `false` (verificado 2026-12-01) |
| `treasury()` | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` (acct0) (verificado 2026-12-01) |
| `minListingPrice()` | 10000000000000000 wei (0,01 ETH) (verificado 2026-12-01) |
| `burnBatchMax()` | 50 (verificado 2026-12-01) |
| `totalSupply()` | revierte (sin contador global; se recuenta de eventos `Mint`/`Burn`) |

| Función | Qué escribe | Espejo en BD |
|---|---|---|
| `registerRoom(room, roomType)` | Alta de habitación en cadena | `rooms` (`room_number`) |
| `publishRoom(room, contentHash)` | Publicación anclada con hash de contenido | `room_publications` |
| `mint(room, date, price, metadataURI)` | Noche = token ERC-721 | `nfts` (`AVAILABLE`) |
| `buy(tokenId)` / `buyResale(tokenId)` | Venta primaria / reventa con royalty (EIP-2981) | `sale_events`, `nfts` |
| `burnExpired(tokenIds[])` (máx. `burnBatchMax()` = 50) | Quema de noches caducadas | `nfts` (`BURNED`) |
| `markCheckedIn(...)` | Check-in firmado por recepción | pendiente de aparecer en esta cadena |
| `royaltyBpsOf(roomType)` / `royaltyInfo(...)` | Royalty por tipo | — |
| `withdrawFunds` / `treasury()` | Retiro a tesorería | — |

Roles: `DEFAULT_ADMIN_ROLE`, `MINTER_ROLE`, `PAUSER_ROLE`, `TREASURER_ROLE`, `ROYALTY_ADMIN_ROLE`,
`AUCTION_ADMIN_ROLE`, `BURNER_ROLE`, `RECEPTION_ROLE`. Quién los tiene: ver [`cuentas_anvil.md`](cuentas_anvil.md).

### 6.3 Flujo principal: noche desde la alta hasta la quema

```mermaid
flowchart TD
  A[Alta habitación<br/>rooms + amenities + spaces] --> B[registerRoom on-chain]
  B --> C[Fotos: room_images]
  C --> D[Publicar: TOTP + publishRoom]
  D --> E[room_mint_jobs → mint por relayer]
  E --> F[(nfts AVAILABLE)]
  F -->|buy| G[(sale_events SOLD)]
  G -->|buyResale| G
  G --> H[Reserva / check-in<br/>markCheckedIn por recepción]
  F -->|burnExpired programado| I[(nfts BURNED)]
  H --> I
```

### 6.4 Estado vigente del dato (virgen, verificado 2026-12-01)

| Dato | Valor | Verificación |
|---|---|---|
| Habitaciones registradas | 0 | `psql rooms: 0`; `cast code` del contrato sin habitaciones registradas |
| Noches acuñadas / quemadas / vivas | 0 / 0 / 0 | `psql nfts: 0` |
| Ventas | 0 | `psql sale_events: 0` |
| Check-ins on-chain | 0 | 0 eventos `CheckedIn`; dato de recepción solo en BD |
| Pausa del contrato | no | `cast call paused()` → `false` |
| `minListingPrice()` | 0,01 ETH | `cast call minListingPrice()` → `1e16` wei |
| `burnBatchMax()` | 50 | `cast call burnBatchMax()` → `50` |

**Hallazgos del análisis**

1. `totalSupply()` **revierte** en `HotelNights`: no hay contador global; el recuento se obtiene del
   histórico de eventos `Mint`/`Burn`.
2. El check-in no tiene ningún evento `CheckedIn` en esta cadena: el dato de recepción vive solo en
   BD (`reservations`, `reservation_status_history`) hasta que se inyecte on-chain.
3. La documentación de `docs/inyeccion-datos.md` describe **cuatro cuentas** de Anvil y la cadena
   `chainId 81234`; la cadena actual es **31337** con topología de 10 cuentas. Ese documento está
   desfasado y debe actualizarse (ver `estado_inyeccion.md`).
