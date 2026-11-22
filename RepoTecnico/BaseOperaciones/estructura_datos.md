# Estructura de datos — alta de una habitación (actualizado 2026-11-19)

> **Alcance de este documento** (§1–§4): alta de una habitación → script [`scripts/planta.ts`](../../scripts/planta.ts).
> **Personal que opera el sistema** (§5): documento propio → [`estructura_datos_personal.md`](estructura_datos_personal.md).

> **Skill**: `@inyecta-datos` · **Proyecto**: `hotel-room-mcp-trazable`
> **Contexto**: la base off-chain se inicializó a cero (§42 de `estado_proyecto.md`); este documento
> describe **todo lo que hay que escribir** para que una habitación exista y se vea en la web, que es
> la base del script `@planta`.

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

## 4. Datos vigentes del parque (2026-11-21)

El plan original de `@planta` (40 habitaciones en plantas 1–4) quedó **reemplazado** por la siembra
F8 de la release `v4-txblv-6` y siguientes. Estado verificado on-chain y en BD:

- **50 habitaciones**: `101–130` (30) y `201–220` (20). No hay plantas 3 ni 4.
- Tipos: **15 simples** (`101–115`) · **15 dobles** (`116–130`) · **20 suites** (`201–220`).
- **50 publicaciones** ancladas (`RoomPublished`) y **50 fotos** con su fila en `room_images`.
- Las **50 noches** de la ventana `2026-11-17` se acuñaron y después se **quemaron**; hoy el catálogo
  no tiene noches `AVAILABLE`.
- Quedan **6 noches vivas** (`SOLD`): `10120261216`, `10820261223`, `11820261230`, `12420270106`,
  `20220270113` y `21020270120`.
- Precios de las 6 ventas: simple 0,05/0,06 ETH · doble 0,09/0,10 ETH · suite 0,25/0,30 ETH.

### Publicación de habitaciones

El script `scripts/planta.ts` ahora incluye una fase de publicación opcional con `--apply --publish`.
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

| Tipo | Imagen de origen en `docs/imagenes/` | Fuente web consultada |
|------|--------------------------------------|----------------------|
| Simple | `101-Simple-2026-09-28-1.jpg` | [Alamy - economía hotelera](https://www.alamy.com/a-room-in-a-cheap-hotel-minimalistic-interior-of-an-economy-class-hotel-room-overnight-stay-for-the-traveler-several-beds-and-a-table-image416294054.html) |
| Doble | `116-Doble-2026-09-28-1.jpg` | [iStock - habitación doble estándar](https://www.istockphoto.com/photo/standard-double-room-interior-in-hotel-gm1366246862-436827561) |
| Suite | `201-Suite-2026-09-28-1.jpg` | [StockCake - suite de lujo](https://stockcake.com/i/luxurious-navy-suite_1817499_1259840) |

> El histórico del plan de 40 habitaciones (plantas 1–4, 10 por planta) se conserva en
> `RepoTecnico/estado_proyecto.md`; no es el parque actual.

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

## 6. Mapa completo de la plataforma (verificado 2026-11-19)

Análisis de `packages/shared/src/db/schema.sql`, de `packages/contracts/src/HotelNights.sol` y de la
cadena viva (chain-id 31337, bloque de consulta 6822). Los campos de cada tabla están en el
esquema; aquí solo el mapa por dominio.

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
| Contrato `HotelNights` | `0x3829e9ca6a17E3530233FF376F5DF3B1261373FC` (bloque 6803) |
| Contrato `NightAuction` | `0x27f82c0a31FA30c827bd31d978c65e22B82D2f02` (bloque 6812) |
| Función | Qué escribe | Espejo en BD |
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

### 6.4 Estado vigente del dato (2026-11-21)

| Dato | Valor |
|---|---|
| Habitaciones registradas | 50 (`101–130`, `201–220`) |
| Noches acuñadas / quemadas / vivas | 56 / 50 / 6 (todas `SOLD`) |
| Ventas | 7 (6 primarias + 1 reventa) |
| Check-ins on-chain | 0 |
| Pausa del contrato | no |
| `minListingPrice()` | 0,01 ETH |
| `burnBatchMax()` | 50 |

**Hallazgos del análisis**

1. `totalSupply()` **revierte** en `HotelNights`: no hay contador global; el recuento se obtiene del
   histórico de eventos `Mint`/`Burn`.
2. El check-in no tiene ningún evento `CheckedIn` en esta cadena: el dato de recepción vive solo en
   BD (`reservations`, `reservation_status_history`) hasta que se inyecte on-chain.
3. La documentación de `docs/inyeccion-datos.md` describe **cuatro cuentas** de Anvil y la cadena
   `chainId 81234`; la cadena actual es **31337** con topología de 10 cuentas. Ese documento está
   desfasado y debe actualizarse (ver `estado_inyeccion.md`).
