# Despliegue inicial completo — Hotel Marina del Sol

> **Versión de release:** `v4-global` — **las cuatro imágenes** (web, worker, mcp y monitor) construidas y desplegadas el 2026-12-01 con el mismo tag y la misma fecha de build.
> **Base de código:** commit `1690150` + cambios de despliegue confirmados (contrato HotelNights en Anvil global, .env adaptado a servicios globales, BD limpiada).
> **Proyecto GCP:** `plataforma-txbarlovento` (nº 173076294289) · **Región:** `europe-west1` · **Fecha:** 2026-12-01
> **Contenido sensible:** la versión de git **no contiene credenciales en claro**. Las claves reales de los
> operadores (contraseñas, semillas TOTP, códigos de rescate) y de PostgreSQL están en la copia local
> **`RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md`**, que está en `.gitignore` y solo vive en el
> workspace (respaldo en Google Drive): tratar como confidencial y rotar tras la entrega.

## 1. Estado de la inicialización

| Paso | Resultado |
|---|---|
| Copia de seguridad previa de `hotel_nft` | `gcloud sql backups create` (fase A del corte F8) en `hotel-mcp-pg` |
| Esquema `public` limpiado (reset D-15) | ✅ tablas operativas vaciadas (`rooms`, `nfts`, `sale_events`, `listings`, `reservations`, etc.); `admin_users` y `mfa_recovery_codes` conservados |
| Migraciones y catálogo (`room_types`, amenities, espacios, limpieza, suministros, áreas, ajustes) | ✅ sembrados y conservados (`room_types`: 3, `room_amenities`: 8, `room_space_types`: 6) |
| Operador administrador `admin@hotel.es` | ✅ existe (`DEFAULT_ADMIN_ROLE`, active) |
| Operador `recepcion@hotel.es` | ✅ existe (`RECEPTION_ROLE`, active) |
| Contratos desplegados en la cadena actual | ✅ `HotelNights` desplegado en Anvil global (la cadena se reinició; el contrato anterior ya no existe) |
| Registro `packages/shared/deployments/31337.json` | ✅ sincronizado (bloque 36818) |
| Imágenes Cloud Build (web, worker, mcp, monitor) | ✅ **`v4-global` las cuatro** (web con metadatos de versión embebidos: `v4-global · 01/12/2026`) |
| Cloud Run: worker, mcp, web, monitor | ✅ desplegados; `/api/health` web = OK (postgres, redis, RPC UP) |
| Siembra `inject-data.ts` | ⏳ pendiente — BD en estado virgen (0 habitaciones, 0 noches, 0 ventas); ejecutar solo si se desea poblar con datos de demostración |

## 2. Servicios y direcciones

### 2.1 Públicos (navegador)

| Servicio | URL |
|---|---|
| Web del hotel | https://hotel-mcp-web-173076294289.europe-west1.run.app |
| Worker (salud) | https://hotel-mcp-worker-szrmcf2hja-ew.a.run.app/health |
| MCP (salud) | https://hotel-mcp-mcp-szrmcf2hja-ew.a.run.app/health |
| Monitor (salud) | https://hotel-mcp-monitor-173076294289.europe-west1.run.app/health |
| RPC EVM (Anvil 31337) | https://vm-blockchain.tailb951ba.ts.net |
| Preview | https://vm-preview.tailb951ba.ts.net (redirige a /login) |

### 2.2 Internos (VPC / tailnet, no públicos)

| Servicio | Dirección |
|---|---|
| PostgreSQL `hotel_nft` (Cloud SQL `hotel-mcp-pg`) | `10.223.0.3:5432` (IP privada de la VPC, no expuesta públicamente) |
| Redis del hotel | `10.10.0.10:6379` (VM `hotel-mcp-redis`) |
| RPC interno para Cloud Run | `https://vm-blockchain.tailb951ba.ts.net` (Anvil global en Cloud Run, sin proxy en vm-blockchain) |
| Gateway LLM OpenCode (alternativa) | `http://100.125.94.21:4090` · **no es la vía vigente**; el asistente usa Vertex AI |

### 2.3 Contratos (chainId 31337)

| Contrato | Dirección | Bloque |
|---|---|---|
| HotelNights | `0x64b1ab5883875da132588cdc892cb30a42df8d2a` | 36818 |
| HotelOperations | `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853` | 40035 |
| NightAuction | `0x27f82c0a31FA30c827bd31d978c65e22B82D2f02` | (ver `packages/contracts/deployments/31337-auction.json`) |
| Faucet | `0x3fAD05677e8e9F1B9375FBff88695aA501eaA3da` | — |

## 3. Cuentas on-chain (mnemónico `blockchain-anvil-mnemonic`)

| Índice | Dirección | Papel |
|---|---|---|
| #0 | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | Desplegador y tesorería (fondos: ~9999 ETH) · **todos los roles operativos** (DEFAULT_ADMIN, MINTER, PAUSER, TREASURER, ROYALTY_ADMIN, BURNER, RECEPTION) |
| #1 | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | Huésped simulado · 10000 ETH · `MINTER_RELAYER_PRIVATE_KEY` deriva aquí (sin rol on-chain asignado) |
| #2 | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | Huésped simulado · 10000 ETH · `RECEPTION_WALLET_PRIVATE_KEY` deriva aquí (sin rol on-chain asignado) · `BURNER_WALLET_PRIVATE_KEY` declara esta dirección |
| #3 | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | Huésped simulado · 10000 ETH · `RECEPTION_PRIVATE_KEY` declara esta dirección |
| #4–#9 | `0xf100d7…2C828`, `0x2AeC7a…21f40`, `0xcE6E11…0C7EC`, `0x4d8479…08AE3a`, `0x63D6F5…0EbFe6`, `0x7fE1B8…EA51` | Huéspedes simulados · **0 ETH** (requieren faucet previo para operar) |

Las claves privadas **no** se copian aquí: se derivan del mnemónico (`cast wallet private-key --mnemonic … --mnemonic-index N`). Referencia: `/home/lucci/.config/hotel-mcp/anvil-accounts.txt` (600, fuera del repo).

**Roles on-chain vigentes (verificado 2026-12-01):** cuenta #0 concentra **todos** los roles operativos excepto `AUCTION_ADMIN_ROLE` (no existe subasta desplegada). Las cuentas #1–#3 no tienen roles asignados en cadena aunque sus claves se declaren en `.env`. Verificado con `cast call hasRole`.

## 4. Credenciales de usuarios (back-office)

| Usuario | Rol | Contraseña | Semilla TOTP | Códigos de rescate (un solo uso) |
|---|---|---|---|---|
| `admin@hotel.es` | DEFAULT_ADMIN_ROLE | 🔒 ver copia local | 🔒 ver copia local | 🔒 ver copia local |
| `recepcion@hotel.es` | RECEPTION_ROLE | 🔒 ver copia local | 🔒 ver copia local | 🔒 ver copia local |

- Alta del autenticador: `otpauth://totp/HotelMarinaDelSol:<usuario>?secret=<semilla>&issuer=HotelMarinaDelSol`.
- Cambiar la contraseña en el primer acceso y **rotar** tras la entrega.
- Ambos operadores existen en BD (`admin_users`: 2 filas, `active = true`) y no han sido rotados desde el redeploy.

## 5. Base de datos

### 5.1 Conexión

| Campo | Valor |
|---|---|
| Nombre del servidor | Hotel Marina del Sol (hotel_nft) |
| Host | `10.223.0.3` (desde la VPC, IP privada de Cloud SQL `hotel-mcp-pg`) |
| Puerto | `5432` |
| Base de datos | `hotel_nft` |
| Usuario | `hotel_admin` |
| Contraseña | 🔒 ver copia local (fuente: secreto `hotel-database-url` en Secret Manager) |
| SSL | desactivado (red privada) |

Login de pgAdmin: secretos `pgadmin-email` / `pgadmin-password` (Secret Manager).

### 5.2 Estado tras reset (2026-12-01)

| Tabla | Registros | Nota |
|---|---|---|
| `rooms` | 0 | vaciado (reset D-15) |
| `nfts` | 0 | vaciado |
| `sale_events` | 0 | vaciado |
| `listings` | 0 | vaciado |
| `reservations` | 0 | vaciado |
| `admin_users` | 2 | **conservados** (`admin@hotel.es`, `recepcion@hotel.es`) |
| `mfa_recovery_codes` | 16 | **conservados** |
| `room_types` | 3 | catálogo de semilla conservado |
| `room_amenities` | 8 | catálogo de semilla conservado |
| `room_space_types` | 6 | catálogo de semilla conservado |
| `worker_checkpoints` | 1 | reescrito a cabeza de cadena (bloque 37798) |
| `worker_aggregate_counters` | 1 | contadores a 0 |

- Esquema `public`, propietario `hotel_admin`. Extensión `pgcrypto`.
- Tablas (61): misma estructura que el despliegue anterior.
- Esquema generado por `packages/shared/src/db/migrator.ts` al arrancar (`runMigrations`).
- Checkpoints del worker fijados a la cabeza de la cadena (bloque 37798) para no reindexar datos antiguos.

### 5.3 Checkpoints del worker

- `worker_checkpoints` fijado a la cabeza de la cadena en el momento del despliegue (bloque 37798) para no reindexar datos antiguos.

## 6. Datos de prueba inyectados

| Elemento | Valor |
|---|---|
| Habitaciones | 0 — BD en estado virgen |
| Noches minteadas | 0 |
| Ventas primarias / reventa | 0 |
| Log de la siembra | no ejecutado |

La plataforma queda en **estado virgen** para pruebas finales de funcionalidad y operación. Para poblar con datos de demostración:

```bash
cd packages/contracts && pnpm exec tsx scripts/inject-data.ts
```

## 7. Procedimiento de reproducción

```bash
# 1) Imágenes (usar el registro vigente de packages/shared/deployments/31337.json)
GCP_IMAGE_TAG=v4-global bash infra/gcp/f8-build-images.sh --execute

# 2) Contratos (desplegador = cuenta #0 del mnemónimo)
cd packages/contracts
DEPLOYER_PRIVATE_KEY=… RPC_URL=https://vm-blockchain.tailb951ba.ts.net forge script script/Deploy.s.sol:Deploy --broadcast --slow --legacy --with-gas-price 1000
pnpm sync

# 3) Esquema y operador admin (ya existen, no rotados)
pnpm --filter @hotel/shared provision:admin -- --username admin@hotel.es --role DEFAULT_ADMIN_ROLE

# 4) Checkpoint del worker en la cabeza actual (ver §5.3)
# 5) Servicios
GCP_IMAGE_TAG=v4-global bash infra/gcp/70-deploy-apps.sh --only=worker,mcp,web

# 6) Siembra (opcional, solo si se desea poblar con datos de demostración)
cd packages/contracts && pnpm exec tsx scripts/inject-data.ts
```

## 8. Incidencias y pendientes

1. **Cadena reiniciada**: el Anvil de `vm-blockchain` se reinició desde el despliegue anterior; se redesplegaron contratos en la cadena actual (`0x64b1ab58…8d2a`, bloque 36818).
2. **Roles on-chain no separados**: la cuenta #0 concentra todos los roles operativos. Para separar funciones hay que conceder `MINTER_ROLE`, `BURNER_ROLE` y `RECEPTION_ROLE` a sus respectivas hot-wallets (#1, #2, #3 según `.env`) o aceptar que #0 firme todo.
3. **Huéspedes sin fondo**: las cuentas #4–#9 tienen 0 ETH; requieren faucet previo para operar como compradores.
4. **SMTP sandbox sin secreto**: `hotel-smtp-sandbox-password` no configurado; los avisos de venta fallarán en modo sandbox.
5. **Quema programada desactivada**: `ENABLE_BURN_SCHEDULER` no activado; requiere secreto `hotel-burner-private-key`.
6. **Check-in por API sin hot-wallet de recepción asignada**: `hotel-reception-private-key` configurado como secreto pero `RECEPTION_ROLE` en cadena está en cuenta #0; verificar coherencia antes de usar `markCheckedIn`.
7. **Credenciales en claro** en `DESPLIEGUE_INICIAL.con-credenciales.md`: rotarlas tras la entrega.
8. **Worker en puerto 8787 local**: no responde en el entorno local; verificar si el servicio se inició con otra ruta/puerto.

## 9. LLM del Asistente Virtual

El asistente usa **Vertex AI** con `gemini-3-flash-preview` en ubicación `global`, autenticado mediante la cuenta de servicio de Cloud Run (`hotel-mcp-run` con `roles/aiplatform.user`). Configuración: `ASSISTANT_PROVIDER=vertex`, `VERTEX_MODEL=gemini-3-flash-preview`, `VERTEX_LOCATION=global`, `VERTEX_THINKING_BUDGET=0`, `VERTEX_MAX_OUTPUT_TOKENS=512`, `ASSISTANT_MONTHLY_BUDGET_USD=5` (modo `hard`).

Verificación real:
| Prueba | Resultado |
|---|---|
| `POST /api/assistant` | HTTP 200, respuesta coherente en español |
| Vertex `generateContent` directo | 200, `modelVersion: gemini-3-flash-preview` |

## 10. Versión desplegada visible en la interfaz

| Elemento | Detalle |
|---|---|
| Visible en | suite pública, back-office, Front Office, Mantenimiento, Ama de llaves, Housekeeping |
| Texto | `v4-global · 01/12/2026` (versión + fecha **DD/MM/AAAA**) |
| Origen de la versión | `NEXT_PUBLIC_APP_VERSION`, inyectada en el build con el tag de la imagen |
| Origen de la fecha | `NEXT_PUBLIC_BUILD_DATE`, generada en el build (`date +%d/%m/%Y`) |
| Componente | `apps/web/src/components/ui/VersionBadge.tsx` |
| Verificación HTTP | `GET /api/health` → `{"status":"ok","service":"web","version":"v4-global","builtAt":"01/12/2026"}` |
