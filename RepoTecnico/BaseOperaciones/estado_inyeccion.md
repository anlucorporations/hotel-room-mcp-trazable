# Estado de la inyección de datos · @InyectaDatos

> Memoria de avance del skill. **Última actualización: 2026-12-20** (redespliegue Anlu ES en
 > staging con `anlu-deploy up`). **Última operación: redespliegue 2026-12-22** (`anlu-deploy up`,
 > commit `7f05289`). El estado vigente está en este documento; los hitos anteriores se resumen al final.
> Evidencias: [`verificacion_datos.md`](verificacion_datos.md).

## Avance vigente

| Paso | Estado | Notas |
|---|---|---|
| 1. Análisis / `estructura_datos.md` | ✅ actualizado 2026-12-18 | Maestro de 50 habitaciones (101–115 simple, 116–130 doble, 201–220 suite), 2 plantas; 0 registros |
| 2. Casos de uso / `casos_uso_inyeccion.md` | ✅ actualizado 2026-12-18 | CU-INJ-1 a CU-INJ-7; roles y saldos reales del entorno Anlu ES |
| 3. Cuentas / `cuentas_anvil.md` | ✅ actualizado 2026-12-20 | Anvil global `10.20.0.11:8545`; contratos redeployados y 6 hot-wallets de Secret Manager |
| 4. Asignación de roles | ✅ verificado 2026-12-20 | Roles atómicos por wallet; desplegador tiene todos los roles; varias hot-wallets sin gas ni roles (GAP) |
| 5. Plan de inyección | ⏸ no ejecutado en Anlu ES | El responsable indicó **solo operador**; no se inyectaron habitaciones/noches |
| 6. Script | ⏸ existente, no ejecutado en Anlu ES | `scripts/planta.ts` e `inject-data.ts`; requieren operador y gas en las hot-wallets |

---

## Estado vigente · 2026-12-20 (Anlu ES staging)

### Despliegue

| Elemento | Valor |
|---|---|
| Proyecto / GCP | `hotel-room-mcp-trazable` · `plataforma-anlu-es` |
| Procedimiento | `anlu-deploy up` (Docker Compose en `vm-dev-es`; estado en `vm-stateful-es`) |
| Estado local | `/srv/dev/anlu/state/hotel.json` · `status ok` · actualizado `2026-12-22T01:10:46Z` |
| Servicios | `web` :4300, `worker` :4310, `mcp` :4320, `monitor` :4330, `api` :4340 (5/5 health `ok`) |
| Web pública | `https://hotel.tail528be9.ts.net/hotel/` |
| API pública | `https://hotel.tail528be9.ts.net/api/` |
| MCP público | `https://hotel.tail528be9.ts.net/mcp/` (allowlist de Host/Origin) |
| RPC público | `https://rpc.tail528be9.ts.net/eth?api_key=<key>` · `/sol` |
| Redis | `10.20.0.12:6379`, con autenticación; `REDIS_URL` desde secreto `hotel-redis-url` |
| PostgreSQL | `17.12` en `10.20.0.6:5432`, BD `hotel_nft`, usuario `hotel_app` |
| Commit desplegado | `7f05289` (`v0.1.3-2-g7f05289-dirty`) |

### Cadena y contratos

| Elemento | Valor verificado |
|---|---|
| Anvil global | `http://10.20.0.11:8545`, `chainId 31337`, cabeza `4` |
| `HotelNights` | `0x12F4f5fBda81E032d2d63DABB43472f82004814a` (bloque 2); `owner`/`treasury` `0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3`; `paused=false`; `minListingPrice=0,01 ETH`; `burnBatchMax=50` |
| `HotelOperations` | `0x8631c3d1d45e9E2762a37F3a01570C8be8d95287` (bloque 3) |
| `NightAuction` | `0x5bA8198f780a6B3F56Eb24E7e6404537B245Ef9A` (bloque 4); `hotel()` apunta a `HotelNights` |
| Habitaciones registradas on-chain | **0** (las 50 del maestro: `isRoomRegistered=false`) |
| Noches/ventas/check-ins | **0 / 0 / 0** |

### Base de datos `hotel_nft`

| Tabla | Valor |
|---|---:|
| Tablas públicas | **61** |
| `rooms`, `nfts`, `sale_events`, `listings`, `reservations` | **0** |
| `room_images`, `room_publications`, `room_mint_jobs` | **0 / 0 / 0** |
| `admin_users` | **1** · `admin@hotel.es` (`DEFAULT_ADMIN_ROLE`, activo) |
| `mfa_recovery_codes` | **8** |
| `operator_wallets` / `terminal_operators` | **0 / 0** |
| `room_types` / `room_amenities` / `room_space_types` | **3 / 8 / 6** |
| `platform_settings` | **1** |
| `worker_checkpoints` | **1** fila · `last_block 4`, contrato `0x12f4…4814a` |
| `worker_aggregate_counters` | **1** fila · contadores a 0, `last_block 4` |

### Operadores y credenciales

- **Solo** `admin@hotel.es` (`DEFAULT_ADMIN_ROLE`, activo), con 8 códigos de rescate.
- No existe `recepcion@hotel.es`; no hay cuentas `HOUSEKEEPING` ni `MAINTENANCE`.
- No hay `operator_wallets` ni `terminal_operators`.
- Credenciales del operador en `~/.config/hotel-mcp/operador-admin-hotel.txt` (permisos `600`),
  fuera del repositorio. No se copian valores a este documento.
- Se verificó login + TOTP + sesión por la API pública el 2026-12-18. Hay 8 códigos de rescate
  del operador.

### Wallets candidatas a inyección

- Desplegador/admin (`0xC00Bf4aafa565D1E1D7Fe81578CE3B046cdd5Af3`): **0.1533 ETH**, nonce 10;
  `DEFAULT_ADMIN`, `MINTER`, `RECEPTION`, `PAUSER`, `BURNER`, `TREASURER`, `ROYALTY_ADMIN`
  en `HotelNights`; admin/head en `HotelOperations`; admin en `NightAuction`.
- `hotel-minter-relayer-private-key`: `MINTER_ROLE` (pendiente de asignar en nuevos contratos), **0 ETH**.
- `hotel-anchor-relayer-private-key`: relayer EIP-712, **0 ETH**.
- `hotel-relayer-private-key`: `BURNER_ROLE` (pendiente de asignar en nuevos contratos), **0 ETH**.
- `hotel-reception-private-key`: `RECEPTION_ROLE` (pendiente de asignar en nuevos contratos), **0 ETH**.
- `hotel-burner-private-key`: `BURNER_ROLE` (pendiente de asignar en nuevos contratos), **0 ETH**.
- Las cuentas clásicas de Anvil no tienen roles y no son operadores del proyecto.
- La wallet admin anterior (`0x5Ed920c8…DD49`) quedó con **0 ETH** tras el redespliegue.

> ⚠️ Antes de inyectar: asignar roles y fondear las hot-wallets que firmarán las operaciones
> (minter, reception, burner, anchor). El desplegador es la única wallet con saldo y roles
> en los nuevos contratos.

---

## Decisiones vigentes (2026-12-20)

1. El despliegue activo es **staging** con `anlu-deploy`; no se prepara producción 24×7.
2. Se publica **web + API + MCP** en el nodo `hotel.tail528be9.ts.net`; `worker` y `monitor` quedan
   internos.
3. En esta ronda se provisionó **solo el operador de administración**; **no** se ejecutó la
   inyección de datos de demostración.
4. El CI de GitLab/Cloud Build quedó retirado; los remotos GitLab/GitHub son solo versionado y el
   gate es local (`pnpm verify`).
5. Se añadieron grants en la ACL de Tailscale para que los dispositivos del tailnet resuelvan los
   nodos Funnel por MagicDNS (ver `verificacion_datos.md` §E).
6. Los contratos fueron redeployados el 2026-12-20 con nuevas direcciones en Anvil; los datos de
   despliegue en `anlu.yaml` y `packages/shared/deployments/31337.json` se sincronizaron.

---

## Pendientes

1. **Roles y gas de las hot-wallets**: asignar roles y fondear minter, reception, burner, relayer
   y anchor antes de operaciones on-chain (`registerRoom`, `mint`, check-in, quema, anclaje).
2. **Datos de negocio**: decidir si se ejecuta `inject-data.ts` o `planta.ts`; hoy 0 habitaciones y
   0 noches.
3. **Personal**: provisionar recepción/housekeeping/mantenimiento cuando se necesite; hoy solo
   existe `admin@hotel.es`.
4. **Tarifas de arranque**: `scripts/planta.ts` declara 0,06/0,10/0,80 ETH y el maestro
   `buildRoomSeed()` de `packages/shared` declara 0,05/0,09/0,25 ETH; unificar antes de inyectar.
5. **Redis**: la dependencia `redis` del deployer no inyecta contraseña; se usa el secreto
   `hotel-redis-url`. Corregir en plataforma si se quiere dejar de depender del secreto.
6. **Correo/push/WalletConnect**: `EMAIL_ENABLED=false`, sin VAPID y sin projectId de
   WalletConnect en el manifiesto.
7. **Autorización de MCP**: es de solo lectura y está publicado con allowlist de Host/Origin;
   revisar rate limiting/autenticación si se expone a terceros.
8. **Auth key de Funnel**: caduca a 90 días; renovar para crear nodos nuevos.
9. **Multisig Gnosis Safe (B-7)**: fuera de alcance; sin desplegar.

---

## Historial resumido

| Fecha | Hito | Estado actual |
|---|---|---|
| 2026-02-27 | Inyección local sobre Anvil desechable: 50 habitaciones, 6 noches, ventas y reventa; check-ins | **Histórico**: entorno local retirado; no aplica a Anlu ES |
| 2026-10-05 | `@planta` ejecutada en el entorno anterior (40 habitaciones) | **Histórico**: el maestro vigente tiene 50 habitaciones |
| 2026-11-23/27 | Redeploy/reset v1 (Cloud Run/Anvil local) y estado virgen | **Histórico**: camino v1 retirado |
| 2026-12-01 | Certificación de BaseOperaciones sobre Anvil/PostgreSQL locales | **Sustituido** por la verificación 2026-12-18/19 |
| 2026-12-18/19 | Despliegue Anlu ES (`hotel`), operador admin, 5 servicios sanos, 0 datos de negocio | **Sustituido** por el redespliegue 2026-12-20 |
| 2026-12-20 | Redespliegue Anlu ES: contratos redeployados, nuevas direcciones, 5 servicios sanos, 0 datos de negocio | **Vigente** |

### Próximos pasos si se decide inyectar

1. Asignar roles y fondear las hot-wallets con gas desde la tesorería/admin.
2. Unificar las tarifas de arranque (`planta.ts` vs `buildRoomSeed()`) y revisar las imágenes
   fuente (existen `101-Simple-2026-09-28-1.jpg`, `116-Doble-2026-09-28-1.jpg`,
   `201-Suite-2026-09-28-1.jpg`).
3. Ejecutar el script en modo seco y revisar el plan; después `--apply` con confirmación.
4. Al terminar, re-ejecutar la verificación de `rooms`, `nfts`, eventos on-chain, `worker_checkpoints`
   y los agregados.
5. No reiniciar ni resetear el Anvil global de la plataforma.
