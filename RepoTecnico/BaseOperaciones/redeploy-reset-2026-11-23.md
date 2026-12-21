# Redeploy completo + borrado total de BD — 2026-11-23

> **DOCUMENTO HISTÓRICO (v1, 2026-11-23).** El camino Cloud Run/GitLab y este procedimiento están
> retirados. El despliegue vigente es `anlu-deploy up` y el estado actual está en
> [`estado_inyeccion.md`](estado_inyeccion.md) y
> [`verificacion_datos.md`](verificacion_datos.md). No ejecutar los comandos `infra/gcp/...` de
> este documento (la carpeta ya no existe en el repositorio operativo).

> **Proyecto**: `hotel-room-mcp-trazable` · **Entorno**: GCP `plataforma-txbarlovento` · **Fecha**: 2026-11-23
> **Objetivo**: redesplegar todas las aplicaciones (web, worker, mcp, monitor) contra el **Anvil global en GCP Cloud Run**
> (`https://vm-blockchain.tailb951ba.ts.net`, chainId 31337) y **borrar todos los registros de la base de datos** (off-chain),
> dejando la plataforma en estado inicial para un nuevo recorrido de casos de uso.

---

## 0. Resumen de la operación

| Paso | Acción | Script / comando | Estado |
|------|--------|------------------|--------|
| 1 | Verificar entorno y variables | `infra/gcp/gcp-env.sh` | Documentado |
| 2 | Construir imágenes (web, worker, mcp, monitor) | `infra/gcp/f8-build-images.sh --execute` | Documentado |
| 3 | Desplegar aplicaciones en Cloud Run | `infra/gcp/70-deploy-apps.sh --execute` | Documentado |
| 4 | Borrar todos los registros de la BD | `packages/shared/scripts/reset-all.ts --apply` | Documentado |
| 5 | Volver a siembrar habitaciones (50) | `packages/contracts/scripts/inject-data.ts` | Documentado |
| 6 | Verificar estado on-chain y BD | `cast` + `GET /api/health` | Documentado |

**Cadena**: Anvil global en GCP Cloud Run (sin proxy en `vm-blockchain`).
**Contrato**: `HotelNights` `0x3829e9ca6a17E3530233FF376F5DF3B1261373FC` (bloque 6803).
**BD**: todos los registros borrados (incluidos operadores, catálogos, sesiones, auditoría, etc.).

---

## 1. Preparación del entorno

```bash
cd /home/lucci/workspace/hotel-room-mcp-trazable
source infra/gcp/gcp-env.sh
export GCP_PROJECT_ID=plataforma-txbarlovento
export GCP_REGION=europe-west1
export GCP_IMAGE_TAG=redeploy-2026-11-23
```

Comprobar que el Anvil global responde:

```bash
cast chain-id --rpc-url https://vm-blockchain.tailb951ba.ts.net
# Debe devolver 31337 (0x7a69)

cast block-number --rpc-url https://vm-blockchain.tailb951ba.ts.net
# Debe devolver el bloque actual (cabeza de cadena)
```

---

## 2. Construir imágenes de release

```bash
bash infra/gcp/f8-build-images.sh --execute --tag=v4-txblv-14 --only=web,worker,mcp,monitor
```

Esto inyecta en el bundle de la web:
- `NEXT_PUBLIC_RPC_URL=https://vm-blockchain.tailb951ba.ts.net`
- `NEXT_PUBLIC_CHAIN_ID=31337`
- `NEXT_PUBLIC_CONTRACT_ADDRESS` (desde `deployments/31337.json`)
- `NEXT_PUBLIC_DEPLOYMENT_BLOCK` (desde `deployments/31337.json`)

---

## 3. Desplegar aplicaciones en Cloud Run

```bash
bash infra/gcp/70-deploy-apps.sh --execute --only=web,worker,mcp
```

El despliegue configura:
- `RPC_URL=https://vm-blockchain.tailb951ba.ts.net` (Anvil global GCP, sin proxy en `vm-blockchain`)
- `CHAIN_ID=31337`
- `CONTRACT_ADDRESS` desde el registro de despliegue
- Secretos de Secret Manager (`DATABASE_URL`, `REDIS_URL`, `AES_SECRET_KEY`, `JWT_SECRET`, etc.)
- `MINTER_RELAYER_PRIVATE_KEY`, `RECEPTION_WALLET_PRIVATE_KEY`, `BURNER_WALLET_PRIVATE_KEY`, `RELAYER_WALLET_PRIVATE_KEY`

**Nota**: el servicio `hotel-anvil-proxy` (proxy sobre `vm-blockchain`) **ya no se usa**. Tanto el navegador como los servicios de Cloud Run se conectan directamente a `https://vm-blockchain.tailb951ba.ts.net`.

---

## 4. Borrado total de la base de datos

El script `reset-all.ts` vacía **todas las tablas operativas** excepto los catálogos de semilla (tipos de habitación, servicios, espacios, artículos de lencería, planes preventivos, áreas comunes, ajustes de plataforma) y los operadores (`admin_users`, `mfa_recovery_codes`).

### Ejecución (modo seco primero)

```bash
RPC_URL=https://vm-blockchain.tailb951ba.ts.net \
CONTRACT_ADDRESS=0x3829e9ca6a17E3530233FF376F5DF3B1261373FC \
DATABASE_URL=postgresql://... \
AES_SECRET_KEY=... \
node --import tsx packages/shared/scripts/reset-all.ts
```

### Ejecución real (borra todo)

```bash
RPC_URL=https://vm-blockchain.tailb951ba.ts.net \
CONTRACT_ADDRESS=0x3829e9ca6a17E3530233FF376F5DF3B1261373FC \
DATABASE_URL=postgresql://... \
AES_SECRET_KEY=... \
node --import tsx packages/shared/scripts/reset-all.ts --apply
```

### Qué se borra (orden seguro, hijos antes que padres)

Todas las tablas de `WIPE_ORDER` en `packages/shared/src/db/reset-plan.ts`, entre ellas:
- `rooms`, `room_images`, `room_publications`, `room_mint_jobs`, `room_status_history`
- `nfts`, `listings`, `sale_events`, `reviews`
- `reservations`, `reservation_nights`, `reservation_contacts`, `folios`, `additional_charges`, `stay_checkouts`, `checkout_incidents`
- `housekeeping_shifts`, `housekeeping_assignments`, `housekeeping_room_logs`, `housekeeping_inspections`
- `maintenance_incidents`, `maintenance_incident_events`, `preventive_tasks`
- `supply_items`, `supply_stock_movements`, `supply_alerts`
- `activities`, `activity_schedules`, `activity_bookings`
- `operator_wallets`, `terminal_operators`, `operator_audit_log`, `on_chain_signatures`
- `admin_sessions`, `email_notifications`, `push_subscriptions`
- `hotel_offers`, `hotel_images`

### Qué se conserva (catálogos de semilla + operadores)

- `room_types`, `room_amenities`, `room_space_types`, `room_cleaning_checklist_items`
- `supply_items`, `preventive_plans`, `maintenance_area_types`, `platform_settings`
- `admin_users`, `mfa_recovery_codes`

### Qué se reescribe (no se borra)

- `worker_checkpoints` y `worker_aggregate_counters`: se fijan a la cabeza de la cadena actual con contadores en 0.

> Si se requiere **borrar absolutamente todo** (incluyendo `admin_users` y los catálogos de semilla), ejecutar primero `TRUNCATE` manual sobre esas tablas y luego volver a crear el operador owner con `provision:admin`. Véase §6.

---

## 5. Re-siembra de habitaciones y registro on-chain

Tras el borrado, volver a crear las 50 habitaciones y registrarlas en el contrato:

```bash
# 1. Crear fichas de habitación en la BD (rooms)
pnpm --filter @hotel/shared exec tsx ../../scripts/planta.ts --apply --yes

# 2. Registrar on-chain e inyectar datos (registerRoom + mint de noches de demo)
RPC_URL=https://vm-blockchain.tailb951ba.ts.net \
CHAIN_ID=31337 \
CONTRACT_ADDRESS=0x3829e9ca6a17E3530233FF376F5DF3B1261373FC \
DATABASE_URL=postgresql://... \
DEPLOYER_PRIVATE_KEY=... \
ADMIN_PRIVATE_KEY=... \
RECEPTION_PRIVATE_KEY=... \
BURNER_PRIVATE_KEY=... \
pnpm --filter @hotel/contracts inject:data
```

El paso de inject-data:
- Registra las 50 habitaciones on-chain (`registerRoom`)
- Mintea noches de demostración
- Crea publicaciones y ventas de validación

---

## 6. (Opcional) Borrado absoluto incluyendo operadores

Si el responsable exige que **no quede ningún registro** en la BD (incluyendo operadores y catálogos):

```bash
# Conectar a la BD y truncar todo
psql "$DATABASE_URL" -c "TRUNCATE TABLE admin_users, mfa_recovery_codes, room_types, room_amenities, room_space_types, room_cleaning_checklist_items, supply_items, preventive_plans, maintenance_area_types, platform_settings CASCADE;"
```

Luego volver a crear el operador owner:

```bash
pnpm --filter @hotel/shared provision:admin -- --username admin@hotel.es --role DEFAULT_ADMIN_ROLE --password '<clave>'
```

> **Advertencia**: tras un borrado absoluto no hay operadores activos en el panel. Debe recrearse al menos un `DEFAULT_ADMIN_ROLE` antes de poder usar `scripts/planta.ts --apply --publish` (requiere TOTP del owner).

---

## 7. Verificación post-redeploy

```bash
# Salud de los servicios
curl https://hotel-mcp-web-173076294289.europe-west1.run.app/api/health
curl https://hotel-mcp-worker-173076294289.europe-west1.run.app/health
curl https://hotel-mcp-mcp-173076294289.europe-west1.run.app/health

# Cadena
cast chain-id --rpc-url https://vm-blockchain.tailb951ba.ts.net
cast block-number --rpc-url https://vm-blockchain.tailb951ba.ts.net

# BD: conteo de tablas clave (tras reset-all, sin re-siembra)
# rooms = 0, nfts = 0, sale_events = 0, reservations = 0, admin_users = 2 (o 0 si se hizo borrado absoluto)
```

---

## 8. Registro de ejecución

| Fecha | Operador | Acción | Resultado | Log |
|-------|----------|--------|-----------|-----|
| 2026-11-23 | responsable | Redeploy completo local + borrado BD + reinyección | **Completado** | `.deploy-logs/redeploy-2026-11-23.log` |
| 2026-11-24 | responsable | Redeploy completo local + borrado BD (estado virgen, sin inyección) | **Completado** | `.deploy-logs/redeploy-2026-11-23.log` |

### Ejecución real (resumen 2026-11-24)

1. **Infraestructura local**: PostgreSQL y Redis iniciados vía Docker Compose.
2. **Contratos desplegados (limpios)**: `HotelNights` `0x5fbdb2315678afecb367f032d93f642f64180aa3` (bloque 14), `HotelOperations` `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853` (bloque 23).
3. **Artefactos sincronizados**: `packages/shared/deployments/31337.json` actualizado.
4. **BD borrada**: `reset-all.ts --apply` — 49 tablas vaciadas, catálogos y operadores conservados (sin rotar).
5. **Inyección de datos**: **NO ejecutada** por decisión del usuario — estado virgen.

> Este documento fue actualizado tras la segunda ejecución completa del redeploy el 2026-11-24. La plataforma queda en estado virgen, lista para pruebas finales de funcionalidad y operación.
