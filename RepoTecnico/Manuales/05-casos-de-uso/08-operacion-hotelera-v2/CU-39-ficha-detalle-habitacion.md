# CU-39 · Ficha detalle de una habitación — Manual técnico

> Bloque 8 · Operación hotelera v2 · Actor: Recepcionista · Requisitos: RF-51, RF-52, RF-53, RF-54, RF-55

## 1. Ficha y trazabilidad

- **Objetivo.** Desplegar, al seleccionar una casilla de la rejilla «Estado de las habitaciones» del
  panel de recepción, una ficha con dos zonas —**Zona Habitación** y **Zona Huésped**— cuyo
  contenido depende del estado de la habitación (RF-51…RF-55,
  `RepoTecnico/requerimientos.md:143`–`:147`).
- **Actor primario.** Recepcionista (`RECEPTION_ROLE`); el guard de los endpoints es exclusivamente
  `RECEPTION_ROLE` (`apps/web/src/app/api/reception/rooms/[roomNumber]/route.ts:27`), por lo que el
  acceso del owner es indirecto (vía roles/sesión administrativa; ver §7).
- **Requisitos que cubre.** RF-51 (ficha con dos zonas), RF-52 (Reservada: checklist previo +
  ocupación del huésped), RF-53 (Ocupada: calendario de la estancia con iconos por día), RF-54
  (Mantenimiento: descripción del incidente abierto), RF-55 (Libre: resumen del último checklist).
- **Precondición.** Sesión de recepción activa y habitación no archivada en el maestro `rooms`.
- **Disparador.** Clic/tap sobre la casilla de la habitación en la rejilla de la pestaña **Hoy**
  (`apps/web/src/components/reception/ReceptionDashboard.tsx:136`).
- **Postcondición.** Ninguna mutación: es un CU de solo lectura. La única escritura posible desde la
  ficha es la liberación (CU-38, `RoomDetailPanel.tsx:110`).
- **Dónde vive.**
  - UI: `apps/web/src/components/reception/RoomDetailPanel.tsx` (montado en
    `apps/web/src/components/reception/ReceptionDashboard.tsx:10`, `:136`).
  - Endpoint: `GET /api/reception/rooms/:roomNumber`
    (`apps/web/src/app/api/reception/rooms/[roomNumber]/route.ts:34`).
  - Estado/parseo: `resolveRoomDetailState` de `@hotel/shared`
    (`apps/web/src/app/api/reception/rooms/[roomNumber]/route.ts:3`).
  - Contrato: **no interviene**; la ficha no lee la cadena, trabaja sobre BD operativa.

## 2. Recorrido técnico

### 2.1 Camino principal

1. Recepción entra en `/recepcion`, pestaña **Hoy**; el dashboard mantiene
   `selectedRoom: number | null` (`ReceptionDashboard.tsx:41`) y montando el panel lo rellena con el
   número de casilla pulsada (`:136`–`:138`).
2. `RoomDetailPanel` hace `apiFetch('/api/reception/rooms/{roomNumber}')`
   (`apps/web/src/components/reception/RoomDetailPanel.tsx:93`) al cambiar el `roomNumber`
   (`useEffect`, `:108`).
3. El endpoint valida rol (`requireRole("RECEPTION_ROLE")`, `route.ts:27`) y número (`:30`).
4. Consulta la habitación no archivada (número, tipo, planta, capacidad, camas, m²,
   `publication_status`, `operational_status`, accesibilidad, vistas, balcón) (`route.ts:44`–`:50`);
   `404 HABITACION_NO_ENCONTRADA` si no existe (`:52`).
5. Resuelve `state` con `resolveRoomDetailState(...)`: `RESERVADA | OCUPADA | MANTENIMIENTO |
   LIBRE | PENDIENTE_LIMPIEZA` (docstring `route.ts:10`–`:16`).
6. Carga las piezas por estado: checklist de preparación (último registro por ítem, RF-51/RF-55,
   `route.ts:62`), datos de reserva y ocupación (RF-52), calendario de la estancia con eventos de
   limpieza/mantenimiento/cargos/novedades (RF-53), incidente de mantenimiento abierto (RF-54).
   Respuesta: `200 { room, state, checklist, reservation, maintenance, calendar }`
   (docstring `route.ts:18`).
7. La ficha pinta la cabecera (número, tipo, estado) y la **Zona Habitación** según `state`; la
   **Zona Huésped** (adultos, niños, bebés, mascotas, acceso PMR, wallet del titular) se muestra
   cuando hay estancia en curso o reserva vigente. La wallet se muestra **recortada** y solo en este
   panel de recepción, nunca en superficie pública (RF-52).
8. Cierre con el botón **Cerrar** o al seleccionar otra casilla; el dashboard desmonta el panel
   (`selectedRoom = null`).

### 2.2 Validaciones

- **Rol.** Solo `RECEPTION_ROLE` (401/403 en otro caso, `route.ts:27`).
- **Número.** Entero positivo obligatorio (`400 HABITACION_INVALIDA`, `route.ts:30`).
- **Existencia.** Habitación archivada o inexistente ⇒ `404` (`route.ts:52`).
- **Privacidad.** La wallet del titular solo se expone en este endpoint autenticado por rol; los
  endpoints públicos de catálogo no devuelven titular (verificado en el modelo de datos: la
  superficie pública usa `rooms`/nights sin identidad de huésped).

### 2.3 Efectos on-chain / persistencia

- **Lectura pura.** No escribe en BD ni firma transacciones. On-chain no se consulta: el estado
  procede de `rooms.operational_status`, `nfts.status` y tablas operativas. El token acuñado del
  titular es referencia, no fuente de verdad de la ficha.

## 4. Contrato, API y datos

### 4.1 Funciones / endpoints

| Elemento | Dónde | Nota |
|----------|-------|------|
| `GET /api/reception/rooms/:roomNumber` | `route.ts:34` | Ficha completa por habitación |
| `requireRole("RECEPTION_ROLE")` | `route.ts:27` | Guardianía de rol |
| `resolveRoomDetailState` | `@hotel/shared` (import en `route.ts:3`) | Decide el `state` y el contenido por zona |
| `RoomDetailPanel` | `RoomDetailPanel.tsx` | Zonas Habitación y Huésped + pie con liberar/cerrar (`:69`) |
| `POST .../release` (botón de la ficha) | `RoomDetailPanel.tsx:113` | Única acción mutadora; es el CU-38 |

### 4.2 Eventos y errores canónicos

- Sin eventos de contrato. Errores: `HABITACION_INVALIDA` (400), 401/403 sin rol,
  `HABITACION_NO_ENCONTRADA` (404), `500` ante fallo de BD.

### 4.3 Estructuras de datos y almacenamiento

- `rooms` (maestro): `operational_status` CLEAN·DIRTY·OCCUPIED·PENDING_CLEANING·IN_INSPECTION
  (`RepoTecnico/diccionario_datos.md:389`; D-19, RF-50).
- Checklists: `room_cleaning_checklists` + `room_cleaning_checklist_items` (RF-52/RF-55).
- Ocupación: columnas `adult_count`, `child_count`, `baby_count`, `pet_count`,
  `accessibility_count` en `reservations` (RF-52).
- Calendario (RF-53): agregación de `housekeeping_room_logs`, `maintenance_incident_events`,
  `additional_charges` e incidencias/novedades por fecha.
- Mantenimiento (RF-54): `maintenance_incidents` con `status` `OPEN`/`IN_PROGRESS`.

## 5. Casos límite y errores

| Situación | Respuesta | Dónde |
|-----------|-----------|-------|
| Sesión sin rol de recepción | 401/403 | `route.ts:27` |
| Habitación no existe / archivada | `404 HABITACION_NO_ENCONTRADA` | `route.ts:52` |
| `roomNumber` inválido | `400 HABITACION_INVALIDA` | `route.ts:30` |
| Sin reserva activa | Zona Huésped vacía/oculta | `resolveRoomDetailState` |
| Reserva sin token acuñado | Zona Huésped sin wallet (acuñación pendiente del flujo de compra, D-85) | datos de reserva |
| Fallo de BD | `500` | `route.ts` (catch) |

## 6. Pruebas y evidencia

- Los estados de la ficha y su contenido por zona están especificados en RF-51…RF-55 y en el
  manual literal (CU-39 en `docs/Manuales/05-casos-de-uso/08-operacion-hotelera-v2/`).
- Cobertura automatizada del endpoint `GET /api/reception/rooms/:roomNumber` y del componente
  `RoomDetailPanel`: **no localizada en este análisis**; pendiente de confirmar.
- Evidencia en producción txbarlovento (web v4-txblv-4, 2026-11-16): la verificación del
  2026-11-16 no cubrió la ficha detalle; pendiente de confirmar contra el entorno desplegado.

## 7. Pendiente de confirmar

- **Acceso del owner.** El guard de ambos endpoints es `RECEPTION_ROLE`; el manual literal afirma
  que el dueño también ve la ficha. Confirmar si el owner recibe ese rol en su sesión administrativa
  o si hace falta un guard adicional (se refleja también en CU-38 §7).
- **Nombre del componente.** RF-51 menciona `RoomDetailCard`; la implementación es
  `RoomDetailPanel` (`ReceptionDashboard.tsx:10`). Equivalentes en función; confirmar si se
  actualiza el requerimiento.
- **Wallet del titular.** Confirmar que la ofuscación (recorte) se aplica en el endpoint y no solo
  en la UI, para que no viaje la dirección completa en la respuesta.
- **Estados adicionales.** `IN_INSPECTION` (D-19, vNext) aún no tiene contenido propio en la ficha;
  confirmar comportamiento previsto.
