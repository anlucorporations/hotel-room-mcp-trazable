# CU-38 · Liberar una habitación tras la limpieza — Manual técnico

> Bloque 8 · Operación hotelera v2 · Actor: Recepcionista · Requisitos: RF-50

## 1. Ficha y trazabilidad

- **Objetivo.** Pasar una habitación de `PENDING_CLEANING` a `CLEAN` cuando el personal de pisos ha
  completado el checklist de preparación (limpieza, desodorización, cambio de lencería,
  climatización, restitución de suministros y solicitudes especiales), devolviéndola al flujo
  operativo (`RepoTecnico/requerimientos.md:142`).
- **Actor primario.** Recepcionista (`RECEPTION_ROLE`). El owner administra roles en la cadena y su
  sesión administrativa le da acceso de lectura al panel; la acción de liberar exige
  `RECEPTION_ROLE` (`apps/web/src/app/api/reception/rooms/[roomNumber]/release/route.ts:27`).
- **Requisito que cubre.** RF-50: «Solo recepción puede cambiarla manualmente a LIBRE/DISPONIBLE»
  (`RepoTecnico/requerimientos.md:142`). En la implementación vigente el destino es
  `rooms.operational_status = 'CLEAN'`, que el panel del día presenta como **Libre**
  (`packages/shared/src/reception/day-board.ts:119`).
- **Precondición.** `rooms.operational_status === 'PENDING_CLEANING'`. El estado se asigna
  automáticamente al confirmar el check-out (CU-34,
  `packages/shared/src/db/repositories/reception.repository.ts:327`, `:338`).
- **Disparador.** Recepción abre la ficha detalle (CU-39) desde la rejilla del panel **Hoy** y pulsa
  **Liberar habitación** (`apps/web/src/components/reception/RoomDetailPanel.tsx:176`).
- **Postcondición.** `operational_status = 'CLEAN'` y una fila de traza en
  `housekeeping_room_logs` con `from_value='PENDING_CLEANING'`, `to_value='CLEAN'` y `changed_by` =
  usuario de sesión (`packages/shared/src/db/repositories/reception.repository.ts:405`, `:411`).
- **Dónde vive.**
  - UI: `apps/web/src/components/reception/RoomDetailPanel.tsx:110` (`release`), botón en `:176`–`:181`.
  - Endpoint: `POST /api/reception/rooms/:roomNumber/release`
    (`apps/web/src/app/api/reception/rooms/[roomNumber]/release/route.ts:36`).
  - Persistencia: `ReceptionRepository.releaseRoom`
    (`packages/shared/src/db/repositories/reception.repository.ts:385`).
  - Contrato: **no interviene**; la liberación es off-chain (estado operativo del maestro de
    habitaciones, no de la noche tokenizada).

## 2. Recorrido técnico

### 2.1 Camino principal

1. Recepción abre la pestaña **Hoy** del panel (`/recepcion`) y toca la casilla de la habitación en
   la rejilla «Estado de las habitaciones» (CU-39); el dashboard monta `RoomDetailPanel` con el
   `roomNumber` seleccionado (`apps/web/src/components/reception/ReceptionDashboard.tsx:136`).
2. La ficha muestra, para `state = PENDIENTE_LIMPIEZA`, el checklist y el botón de liberación
   (`apps/web/src/app/api/reception/rooms/[roomNumber]/route.ts:15`).
3. Al pulsar el botón (`data-testid="room-detail-release"`), `release()` hace
   `POST /api/reception/rooms/{roomNumber}/release`
   (`apps/web/src/components/reception/RoomDetailPanel.tsx:113`).
4. El endpoint exige `RECEPTION_ROLE` (`requireRole`, `route.ts:27`) y valida que el número sea
   entero positivo (`:30`).
5. `repo.releaseRoom(roomNumber, auth.session.username)` abre transacción, selecciona la habitación
   no archivada con `FOR UPDATE`
   (`packages/shared/src/db/repositories/reception.repository.ts:393`).
6. Si el estado previo es `PENDING_CLEANING`, actualiza `operational_status = 'CLEAN'` (`:405`),
   inserta la traza en `housekeeping_room_logs` (`:411`) y confirma; devuelve
   `{ previousStatus, released: true }`.
7. El endpoint responde `200 { released: true, previousStatus: "PENDING_CLEANING" }`
   (`route.ts:39`) y la ficha refresca: el botón desaparece y la rejilla recolorea la habitación
   como **Libre** (recolocación del panel vía recarga del día).

### 2.2 Validaciones

- **Rol.** Solo `RECEPTION_ROLE`; el endpoint devuelve 401/403 en otro caso (`route.ts:27`).
- **Estado.** `releaseRoom` es idempotente en un sentido benigno: si el estado previo no es
  `PENDING_CLEANING`, no muta y responde `released: false` con `previousStatus`
  (`packages/shared/src/db/repositories/reception.repository.ts:401`); el endpoint lo traduce a
  `400` con mensaje «La habitación está en estado X; no se puede liberar.» (`route.ts:42`).
- **Existencia.** Habitación inexistente o archivada ⇒ `HABITACION_NO_ENCONTRADA` ⇒ `404`
  (`route.ts:47`).
- **Número inválido.** `roomNumber` no entero o ≤ 0 ⇒ `400 HABITACION_INVALIDA` (`route.ts:30`).

### 2.3 Efectos on-chain / persistencia

- **Off-chain.** Escritura transaccional en `rooms` + traza de auditoría en
  `housekeeping_room_logs` (mismo modelo que el cambio de estado del check-out, CU-34).
- **On-chain.** Ninguna: la liberación no acuña, no quema ni toca `HotelNights`/`NightAuction`. La
  disponibilidad de la noche para nueva venta se gestiona en el nivel de reservas (CU-30 y
  publicación, bloque 7).

## 4. Contrato, API y datos

### 4.1 Funciones / endpoints

| Elemento | Dónde | Nota |
|----------|-------|------|
| `POST /api/reception/rooms/:roomNumber/release` | `route.ts:36` | Único punto de liberación |
| `requireRole("RECEPTION_ROLE")` | `route.ts:27` | Guardianía de rol |
| `ReceptionRepository.releaseRoom` | `reception.repository.ts:385` | Transacción + `FOR UPDATE` |
| `housekeeping_room_logs` | `reception.repository.ts:411` | Traza `PENDING_CLEANING → CLEAN` |

**Nota.** Existe además una acción masiva **Liberar** en el tablero Admin
(`POST /api/admin/rooms/bulk/release`, `apps/web/src/app/api/admin/rooms/bulk/release/route.ts:33`)
que libera **reservas** de un día concreto, no el estado de limpieza de la habitación; no es este
caso de uso (CU-38 lo cubre solo para recepción).

### 4.2 Eventos y errores canónicos

- Sin eventos de contrato. Errores: `HABITACION_INVALIDA` (400), 401/403 sin rol,
  `HABITACION_NO_ENCONTRADA` (404), `400 { released: false, previousStatus, message }` si el estado
  no es `PENDING_CLEANING`, `500 INTERNAL_SERVER_ERROR` (`route.ts:39`–`:59`).

### 4.3 Estructuras de datos y almacenamiento

- `rooms.operational_status`: `CLEAN | DIRTY | OCCUPIED | PENDING_CLEANING | IN_INSPECTION`
  (`RepoTecnico/diccionario_datos.md:389`; D-19, RF-50).
- `housekeeping_room_logs(room_id, from_value, to_value, changed_by)` — traza inmutable de cambios.

## 5. Casos límite y errores

| Situación | Error / respuesta | Dónde se comprueba |
|-----------|-------------------|--------------------|
| Habitación no en `PENDING_CLEANING` | `400 { released: false, previousStatus }` | `reception.repository.ts:401`; `route.ts:42` |
| Habitación archivada o inexistente | `404 HABITACION_NO_ENCONTRADA` | `reception.repository.ts:396`; `route.ts:47` |
| Sesión sin `RECEPTION_ROLE` | 401/403 del guard | `route.ts:27` |
| `roomNumber` inválido | `400 HABITACION_INVALIDA` | `route.ts:30` |
| Doble liberación concurrente | `FOR UPDATE` serializa; la segunda responde `released: false` | `reception.repository.ts:393` |
| Fallo de BD | `ROLLBACK` + `500` | `reception.repository.ts:417`; `route.ts:52` |

## 6. Pruebas y evidencia

- `packages/shared/src/db/repositories/reception.repository.test.ts:182` — aserción del `UPDATE` a
  `PENDING_CLEANING` en el flujo de check-out que alimenta este CU.
- Cobertura directa de `releaseRoom` (éxito, estado incorrecto, 404): **no hay suite específica
  localizada**; pendiente de confirmar si existe en la suite de integración del repo.
- No cubierto por la UI: no hay test de componente para el botón de liberación de
  `RoomDetailPanel`.

## 7. Pendiente de confirmar

- **Semántica de «Libre».** RF-50 habla de pasar a «LIBRE/DISPONIBLE» y la implementación escribe
  `CLEAN` (el panel lo traduce a «Libre», `day-board.ts:50`). Confirmar si se quiere un valor
  explícito `AVAILABLE` en el enum.
- **Test directo.** Confirmar existencia de test de integración para `releaseRoom` y del endpoint.
- **Evidencia en producción txbarlovento (worker v4-txblv-3, 2026-11-16):** el flujo de liberación
  de habitaciones no forma parte de la verificación del 2026-11-16 (que cubrió red, publicación,
  inventario y roles); pendiente de confirmar contra el entorno desplegado.
