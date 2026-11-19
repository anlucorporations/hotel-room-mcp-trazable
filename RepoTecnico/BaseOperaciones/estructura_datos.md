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

## 4. Datos vigentes del parque (2026-11-19)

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
