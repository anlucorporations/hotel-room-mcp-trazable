# Despliegue inicial completo — Hotel Marina del Sol

> **Versión de release:** `v4-txblv-12` (web, con la etiqueta de versión en las navbars — §10) · **Servicios sin cambios de código:** worker, mcp y monitor siguen en `v4-txblv-11`.
> **Base de código:** commit `aa0be7c` + cambios de despliegue sin confirmar (RPC público Funnel, `.env.example`, scripts E2E, etiqueta de versión, direcciones de los manuales).
> **Proyecto GCP:** `plataforma-txbarlovento` (nº 173076294289) · **Región:** `europe-west1` · **Fecha:** 2026-11-19
> **Contenido sensible:** la versión de git **no contiene credenciales en claro**. Las claves reales de los
> operadores (contraseñas, semillas TOTP, códigos de rescate) y de PostgreSQL están en la copia local
> **`RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md`**, que está en `.gitignore` y solo vive en el
> workspace (respaldo en Google Drive): tratar como confidencial y rotar tras la entrega.

## 1. Estado de la inicialización

| Paso | Resultado |
|---|---|
| Copia de seguridad previa de `hotel_nft` | `/srv/backups/hotel-pre-reinit/hotel_nft_20261119-202558.dump` en `vm-databases` (formato custom, 600) |
| Esquema `public` eliminado y recreado | ✅ (datos previos borrados: 56 NFT, 50 habitaciones, 49 ventas, 2 operadores, 3 checkpoints) |
| Migraciones y catálogo (`room_types`, amenities, espacios, limpieza, suministros, áreas, ajustes) | ✅ |
| Operador administrador `admin@hotel.es` | ✅ creado (`create-admin`) |
| Contratos desplegados en la cadena actual | ✅ `HotelNights` y `NightAuction` (la cadena se reinició; el contrato anterior ya no existe) |
| Registro `packages/shared/deployments/31337.json` | ✅ sincronizado (bloque 6803) |
| Imágenes Cloud Build (web, worker, mcp, monitor) | ✅ web `v4-txblv-12` (con metadatos de versión embebidos) · worker, mcp y monitor `v4-txblv-11` (su código no cambió en esta release) |
| Cloud Run: worker, mcp, web | ✅ desplegados; `/health/ready` web = READY (postgres, redis, polygonRPC UP) |
| Monitor (worker pool) | ✅ redesplegado con `monitor:v4-txblv-11` |
| Siembra `inject-data.ts` | ✅ operadores recepción, 50 habitaciones on-chain, 6 noches minteadas. ⚠️ **sin ventas ni reventa** (faltan cuentas de huésped con clave propia) |

## 2. Servicios y direcciones

### 2.1 Públicos (navegador)

| Servicio | URL |
|---|---|
| Web del hotel | https://hotel-mcp-web-173076294289.europe-west1.run.app |
| Worker (salud) | https://hotel-mcp-worker-173076294289.europe-west1.run.app/health |
| MCP (salud) | https://hotel-mcp-mcp-173076294289.europe-west1.run.app/health |
| RPC EVM (Anvil 31337) | https://vm-blockchain.tailb951ba.ts.net |
| pgAdmin (Funnel) | https://vm-databases.tailb951ba.ts.net |

### 2.2 Internos (VPC / tailnet, no públicos)

| Servicio | Dirección |
|---|---|
| PostgreSQL `hotel_nft` (contenedor `hotel-postgres`, PG 18) | `10.140.0.2:5433` (tailnet: `100.89.28.1` solo vía `postgres` 5432 compartido; **no** expuesto) |
| RPC interno para Cloud Run | `http://10.140.0.4:8546` |
| Gateway LLM OpenCode (alternativa) | `http://100.125.94.21:4090` · **no es la vía vigente** desde el 2026-11-20 (cuota semanal agotada); el asistente usa Vertex AI (§9) |
| Redis del hotel | `10.10.0.10:6379` (VM `hotel-mcp-redis`) |

### 2.3 Contratos (chainId 31337)

| Contrato | Dirección | Bloque |
|---|---|---|
| HotelNights | `0x3829e9ca6a17E3530233FF376F5DF3B1261373FC` | 6803 |
| NightAuction | `0x27f82c0a31FA30c827bd31d978c65e22B82D2f02` | (ver `packages/contracts/deployments/31337-auction.json`) |

## 3. Cuentas on-chain (mnemónico `blockchain-anvil-mnemonic`)

| Índice | Dirección | Papel |
|---|---|---|
| #0 | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | Desplegador y tesorería (fondos: ~9999 ETH) |
| #1 | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | Administrador con wallet (DEFAULT_ADMIN, MINTER, PAUSER, TREASURER) |
| #2 | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | Hot-wallet de quema (BURNER_ROLE) |
| #3 | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | Hot-wallet de recepción (RECEPTION_ROLE) |
| #4–#9 | `0xf100d7…2C828`, `0x2AeC7a…21f40`, `0xcE6E11…0C7EC`, `0x4d8479…08AE3a`, `0x63D6F5…0EbFe6`, `0x7fE1B8…EA51` | Huéspedes simulados |

Las claves privadas **no** se copian aquí: se derivan del mnemónico (`cast wallet private-key --mnemonic … --mnemonic-index N`). Referencia: `/home/lucci/workspace/PlataformaGlobal/CUENTAS_ANVIL.md`.

**Roles on-chain vigentes desde el 2026-11-20 (handover ejecutado):** #0 sin roles (solo `treasury()`, custodia de fondos) · #1 `DEFAULT_ADMIN`, `MINTER`, `PAUSER`, `TREASURER`, `ROYALTY_ADMIN` y `AUCTION_ADMIN`+`PAUSER` en `NightAuction` · #2 `BURNER` · #3 `RECEPTION`. Verificado con `hasRole` y con llamadas restringidas: `burnExpired` desde #2 y `markCheckedIn` desde #3 pasan el control de acceso, y ambas revierten con `AccessControlUnauthorizedAccount` desde #0. Pendiente: mover la administración a multisig 2-of-3.

## 4. Credenciales de usuarios (back-office)

| Usuario | Rol | Contraseña | Semilla TOTP | Códigos de rescate (un solo uso) |
|---|---|---|---|---|
| `admin@hotel.es` | DEFAULT_ADMIN_ROLE | 🔒 ver copia local | 🔒 ver copia local | 🔒 ver copia local |
| `recepcion@hotel.es` | RECEPTION_ROLE | 🔒 ver copia local | 🔒 ver copia local | 🔒 ver copia local |

- Alta del autenticador: `otpauth://totp/HotelMarinaDelSol:<usuario>?secret=<semilla>&issuer=HotelMarinaDelSol`.
- Cambiar la contraseña en el primer acceso y **rotar** tras la entrega.

## 5. Base de datos

### 5.1 Conexión (pgAdmin)

| Campo | Valor |
|---|---|
| Nombre del servidor | Hotel Marina del Sol (hotel_nft) |
| Host | `10.140.0.2` (desde la VPC) · acceso desde tailnet con túnel IAP/SSH a `vm-databases` |
| Puerto | `5433` |
| Base de datos | `hotel_nft` |
| Usuario | `hotel_admin` |
| Contraseña | 🔒 ver copia local (fuente: secreto `hotel-database-url` en Secret Manager) |
| SSL | desactivado (red privada) |

Login de pgAdmin: secretos `pgadmin-email` / `pgadmin-password` (Secret Manager).

### 5.2 Estructura

- Esquema `public`, propietario `hotel_admin`. Extensión `pgcrypto`.
- Tablas (61):
- `activities`
- `activity_bookings`
- `activity_schedules`
- `additional_charges`
- `admin_sessions`
- `admin_users`
- `checkin_contingency_logs`
- `checkout_incidents`
- `damage_charge_guest_notifications`
- `email_notifications`
- `folios`
- `hotel_images`
- `hotel_offers`
- `housekeeping_assignments`
- `housekeeping_damage_charges`
- `housekeeping_inspections`
- `housekeeping_room_logs`
- `housekeeping_shifts`
- `listings`
- `maintenance_area_logs`
- `maintenance_area_tasks`
- `maintenance_area_types`
- `maintenance_areas`
- `maintenance_incident_events`
- `maintenance_incidents`
- `mfa_recovery_codes`
- `nfts`
- `on_chain_signatures`
- `operator_audit_log`
- `operator_wallets`
- `platform_settings`
- `preventive_plans`
- `preventive_tasks`
- `push_subscriptions`
- `reservation_contacts`
- `reservation_nights`
- `reservation_status_history`
- `reservations`
- `reviews`
- `room_amenities`
- `room_amenity_links`
- `room_cleaning_checklist_items`
- `room_cleaning_checklists`
- `room_images`
- `room_mint_jobs`
- `room_publications`
- `room_space_types`
- `room_spaces`
- `room_status_history`
- `room_types`
- `rooms`
- `sale_events`
- `stay_checkouts`
- `supply_alerts`
- `supply_items`
- `supply_stock_movements`
- `terminal_operators`
- `worker_aggregate_counters`
- `worker_checkpoints`
- `worker_processed_logs`
- `worker_sale_history`
- Esquema generado por `packages/shared/src/db/migrator.ts` al arrancar (`runMigrations`).
- Catálogo sembrado: `room_types` (3), `room_amenities`, `room_space_types`, `room_cleaning_checklist_items`, `supply_items`, `maintenance_area_types` (10), `platform_settings`, `preventive_plans`.

### 5.3 Checkpoints del worker

- `worker_checkpoints` fijado a la cabeza de la cadena en el momento del despliegue (bloque 6822) para no reindexar datos antiguos.
- Hay dos filas para el mismo contrato (una en mayúsculas y otra en minúsculas, escrita por el worker). Sin efecto funcional; limpiar en una siguiente iteración.

## 6. Datos de prueba inyectados

| Elemento | Valor |
|---|---|
| Habitaciones | 50 (101–220: simples, dobles, suites) registradas on-chain y en `rooms` |
| Noches minteadas | 6 (hab. 101, 108, 118, 124, 202, 210) a la venta en catálogo |
| Ventas primarias / reventa | **0** — pendiente: requiere cuentas de huésped con clave propia en `inject-data.ts` |
| Log de la siembra | `~/.config/hotel-mcp/inject-data-run.txt` (600, fuera del repo) |

Re-ejecutar la siembra (idempotente):

```bash
cd packages/contracts && pnpm exec tsx scripts/inject-data.ts
```

## 7. Procedimiento de reproducción

```bash
# 1) Imágenes
GCP_IMAGE_TAG=v4-txblv-11 bash infra/gcp/f8-build-images.sh --execute
# 2) Contratos (desplegador = cuenta #0 del mnemónico)
cd packages/contracts
DEPLOYER_PRIVATE_KEY=… RPC_URL=https://vm-blockchain.tailb951ba.ts.net forge script script/Deploy.s.sol:Deploy --broadcast --slow --legacy
CONTRACT_ADDRESS=<HotelNights> DEPLOYER_PRIVATE_KEY=… forge script script/DeployAuction.s.sol:DeployAuction --broadcast --slow --legacy
pnpm sync
# 3) Esquema y operador admin
pnpm --filter @hotel/shared provision:admin -- --username admin@hotel.es --role DEFAULT_ADMIN_ROLE
# 4) Checkpoint del worker en la cabeza actual (ver §5.3)
# 5) Servicios
GCP_IMAGE_TAG=v4-txblv-11 GCP_SMTP_MODE=live GCP_SMTP_USER=api bash infra/gcp/70-deploy-apps.sh --only=worker,mcp
GCP_IMAGE_TAG=v4-txblv-11 GCP_SMTP_MODE=live GCP_SMTP_USER=api bash infra/gcp/70-deploy-apps.sh --only=web
# 6) Siembra
cd packages/contracts && pnpm exec tsx scripts/inject-data.ts
```

## 8. Incidencias y pendientes

1. **Cadena reiniciada**: el Anvil de `vm-blockchain` estaba en el bloque 2388 sin el contrato `0xC28A…`; se redespliegan contratos en la cadena actual.
2. **SMTP**: el modo `sandbox` no tiene secreto `hotel-smtp-sandbox-password`; se usa `live` (`reservas@demomailtrap.co`, solo entrega al dueño de la cuenta Mailtrap).
3. Monitor redesplegado (ver §1).
4. **Ventas/reventa** de prueba pendientes (ver §6).
4.bis. ~~Roles on-chain sin separar~~: **resuelto el 2026-11-20** (§3).
5. **Credenciales en claro** en este documento: rotarlas tras la entrega.

---

## 9. LLM del Asistente Virtual (auditoría 2026-11-20)

### 9.1 Qué había en la cuenta

| Comprobación | Resultado |
|---|---|
| APIs de IA del proyecto `plataforma-txbarlovento` | `aiplatform` y `generativelanguage` **no estaban habilitadas** (0 de 45 servicios) |
| Modelos/endpoints desplegados en Vertex AI | **ninguno** (sin endpoints ni modelos) |
| Infraestructura de LLM existente | solo el **gateway OpenCode autoalojado** en `vm-dsh-dev:4090`, que agrega APIs externas; no aloja un modelo propio |
| Credenciales de proveedores | **ninguna operativa** para el asistente (tabla 9.2) |

### 9.2 Estado de las credenciales de IA (verificado el 2026-11-20, sin exponer valores)

| Secreto | Proveedor | Resultado de la prueba |
|---|---|---|
| `opcode-gateway-api-key` | OpenCode (gateway) | Autentica, pero **cuota semanal de OpenCode Go agotada** (`429`, reinicio ~2 días); modelos gratuitos con «Free usage limit reached» |
| `dsh-deepseek-key` | DeepSeek | Clave **válida** (`/models` 200) pero **saldo cero** (`insufficient_balance`) |
| `anthropic-key` | Anthropic | `401 invalid x-api-key` |
| `openai-key` | OpenAI | `401` clave **caducada** |
| `gemini-token-txblv`, `antigravity-gemini-key` | Gemini API | `400 API key not valid` (tokens caducados) |
| `openrouter-key-1/2` | OpenRouter | clave 1 inválida; clave 2 sin crédito |

Conclusión: **el asistente no tenía ningún LLM operativo**; sus rutas respondían `503` por el gateway.

### 9.3 Vertex AI: Gemini alojado en la propia cuenta (alternativa operativa)

| Elemento | Valor |
|---|---|
| API habilitada | `aiplatform.googleapis.com` (Vertex AI) |
| Modelo | **`gemini-3-flash-preview`** (el único que responde en este proyecto) |
| Ubicación | **`global`** — `gemini-2.5-*` y `gemini-3-pro-preview` devuelven `404 NOT_FOUND`, también en `europe-west1` |
| Autenticación | **cuenta de servicio de Cloud Run** (`hotel-mcp-run`, ya tenía `roles/aiplatform.user`); sin claves ni secretos nuevos |
| Configuración del servicio | `ASSISTANT_PROVIDER=vertex`, `VERTEX_MODEL=gemini-3-flash-preview`, `VERTEX_LOCATION=global`, `VERTEX_THINKING_BUDGET=0`, `VERTEX_MAX_OUTPUT_TOKENS=512` |
| Presupuesto | `ASSISTANT_MONTHLY_BUDGET_USD=5` en modo `hard` (sin cambios) |
| Cambio en el repositorio | `infra/gcp/70-deploy-apps.sh` parametriza ahora `GCP_VERTEX_MODEL` y `GCP_VERTEX_LOCATION` |

Verificación real (tras redesplegar `web:v4-txblv-11`):

| Prueba | Resultado |
|---|---|
| `POST /api/assistant` («¿qué puedes hacer por un huésped?») | **HTTP 200 en 3,8 s**, respuesta coherente en español |
| `POST /api/assistant` («¿cómo reservo y qué necesito para el check-in?») | **HTTP 200 en 3,5 s**, 1 llamada a herramienta del MCP |
| Vertex `generateContent` directo | `200`, `modelVersion: gemini-3-flash-preview` |

El razonamiento de Gemini 3 debe ir desactivado (`VERTEX_THINKING_BUDGET=0`): con el valor por defecto consume todos los tokens en `thoughtsTokenCount` y devuelve texto vacío (`finishReason: MAX_TOKENS`).

### 9.4 Modelos Gemini 4: ¿hay opción gratuita?

Catálogo de Vertex AI del proyecto (`gcloud ai model-garden models list`): los cuatro modelos Gemini 4
aparecen con `CAN_PREDICT = Yes`.

| Modelo | `global` | `europe-west1` / `us-central1` |
|---|---|---|
| `gemini-4-hydrogen` | **429** `RESOURCE_EXHAUSTED` (se observó **un único 200** al inicio) | `404 NOT_FOUND` |
| `gemini-4-neon` | **429** `RESOURCE_EXHAUSTED` | — |
| `gemini-4-argon` | **429** `RESOURCE_EXHAUSTED` | — |
| `gemini-4-carbon` | **429** `RESOURCE_EXHAUSTED` | — |

Lectura: **el proyecto no tiene cuota efectiva para la familia Gemini 4** (los cuatro devuelven
`RESOURCE_EXHAUSTED` de forma consistente; no es un límite gratuito por modelo, porque los cuatro se agotan a
la vez). El único `200` aislado de `hydrogen` confirma que el modelo es accesible, pero no que sea utilizable
con tráfico real.

Prueba adicional con una **clave de API de Google AI Studio** facilitada por el responsable (proyecto
`746030972700`, al que esta cuenta de servicio no tiene acceso):

| Prueba con esa clave (`x-goog-api-key`) | Resultado |
|---|---|
| `GET /v1beta/models` | **200** — 50 modelos, incluidos `gemini-4-hydrogen`, `neon`, `argon`, `carbon` |
| `GET /v1beta/models/gemini-4-hydrogen` | **200** — `inputTokenLimit` 1.048.576 · `outputTokenLimit` 65.536 · `thinking: true` |
| `generateContent` con `gemini-4-hydrogen` | 1 vez `503 UNAVAILABLE` («high demand») y 2 veces sin respuesta (timeout 100–150 s) |
| `generateContent` con `neon` / `argon` / `carbon` | **429 RESOURCE_EXHAUSTED** (cuota) |
| `generateContent` con `gemini-3-flash-preview`, `3.5-flash-lite`, `3.8-flash`, `3.1-flash-lite` | 1 éxito inicial (`3-flash-preview`, 9,7 s) y después **402 RESOURCE_EXHAUSTED: «Your prepayment credits are depleted»** en todos |
| Vertex con `?key=` (modo express) | **403**: la API `aiplatform` no está habilitada en el proyecto `746030972700` |

Conclusión de la prueba: la clave **es válida** (lista modelos y sus metadatos) pero **la cuenta no tiene créditos**,
y en el proyecto de la clave tampoco está habilitada la API de Vertex. La clave **no se ha guardado** en el
repositorio ni en Secret Manager; si el responsable quiere usarla, debe recargar créditos en AI Studio, habilitar
`aiplatform` en `746030972700` o guardarla como secreto `gemini-api-key` y añadir un proveedor `gemini` al código.

Por tanto, **`gemini-4-hydrogen` no es una opción operativa hoy** para el asistente: haría fallar la mayoría de
las conversaciones. Para habilitarlo hay que solicitar cuota de la familia Gemini 4 en `aiplatform.googleapis.com`
(consola de cuotas o soporte de GCP) y validar después con una prueba de carga corta. Mientras tanto, el motor
de producción sigue siendo **`gemini-3-flash-preview`**, que responde de forma estable (verificado: 4 de 4
llamadas con `200` desde el asistente).

### 9.5 Motor alternativo: NVIDIA NIM a través del servidor OpenCode (2026-11-20)

El servidor OpenCode de `vm-dsh-dev:4090` se amplió con **NVIDIA NIM** como proveedor, y el asistente
pasó a usarlo. Es la vía más rápida para incorporar un LLM nuevo sin tocar el código de la aplicación.

| Elemento | Valor |
|---|---|
| Proveedor en OpenCode | `nvidia` (`@ai-sdk/openai-compatible`, `baseURL` `https://integrate.api.nvidia.com/v1`) |
| Configuración | **`/root/.config/opencode/opencode.json`** (el servicio corre como `root`; `~/.config/opencode/` del usuario no se lee) — copia de seguridad con fecha en el mismo directorio |
| Clave | secreto **`nvidia-api-key`** en Secret Manager; `oc_start.sh` la exporta como `NVIDIA_API_KEY` y el config la consume con `{env:NVIDIA_API_KEY}` (cumple RS-2: sin la clave en el fichero) |
| Modelos registrados | `minimaxai/minimax-m3.1-flash`, `z-ai/glm-5.3-flash`, `nvidia/nemotron-3.5-lightning-30b-a3b`, `google/gemma-4-31b-it`, `moonshotai/kimi-k3.1-pro` (la clave expone 33 modelos) |
| Motor del asistente (vigente) | `ASSISTANT_PROVIDER=opencode` · `LLM_MODEL_PROVIDER=nvidia` · `LLM_MODEL_ID=minimaxai/minimax-m3.1-flash` — **decisión del responsable (2026-11-20): MiniMax queda como motor definitivo**, pese a los ~21 s de latencia |
| Reversión a Vertex | `GCP_ASSISTANT_PROVIDER=vertex GCP_VERTEX_MODEL=gemini-3-flash-preview GCP_VERTEX_LOCATION=global bash infra/gcp/70-deploy-apps.sh --only=web` |

Pruebas reales:

| Comprobación | Resultado |
|---|---|
| Clave NVIDIA (`GET /v1/models`) | **200** — 33 modelos |
| Gateway OpenCode → `nvidia/nemotron-3.5-lightning-30b-a3b` | **200** en 1,4–4,0 s |
| Gateway OpenCode → `nvidia/minimaxai/minimax-m3.1-flash` | **200** en 5,1 s (34,9 s con prompt largo) |
| Gateway OpenCode → `nvidia/z-ai/glm-5.3-flash` | sin respuesta (timeout 90 s) |
| `POST /api/assistant` con **nemotron-3.5-lightning** | 4 pruebas: **2 correctas y 2 devolvieron el protocolo `tool_calls` en crudo** → descartado como motor |
| `POST /api/assistant` con **minimax-m3.1-flash** | **3/3 correctas**, ~21 s por respuesta, con 1 llamada al MCP y datos reales (mascotas ≤10 kg, 15 €/noche) |
| `POST /api/assistant` con **Vertex `gemini-3-flash-preview`** | **4/4 correctas**, 2,6–3,8 s |

Lectura: `nemotron-3.5-lightning` no respeta de forma consistente el protocolo de herramientas que el cliente
OpenCode envía en el prompt (50 % de respuestas crudas), así que **se descartó**. `minimax-m3.1-flash` es
fiable pero **lento (~21 s)**. Vertex es fiable y **~6 veces más rápido**.

**Decisión del responsable (2026-11-20):** se mantiene **`minimaxai/minimax-m3.1-flash` vía NVIDIA NIM** como
motor definitivo del asistente, aceptando la latencia de ~21 s a cambio de usar la credencial NVIDIA ya
disponible. Vertex AI queda **configurado y listo como alternativa** para revertir con una sola orden
(ver tabla anterior). Medidas de acompañamiento recomendadas: timeout por encima de los 30 s en el cliente,
avisos de «respuesta en curso» en la interfaz y, si el volumen crece, evaluating de nuevo Vertex.

Hallazgo colateral: el proveedor `qwencloud` que ya existía en el servidor OpenCode devuelve **502
`Incorrect API key provided`**; su clave (guardada en el config de root) está caducada.

### 9.6 Consideraciones

- **Residencia de datos**: `global` no garantiza procesamiento en la UE y es la única ubicación disponible en este proyecto.
- **Coste**: modelo *preview* facturado por token; el tope de 5 USD/mes acota el riesgo.
- **Reversión**: `GCP_ASSISTANT_PROVIDER=opencode bash infra/gcp/70-deploy-apps.sh --only=web` vuelve al gateway cuando su cuota se renueve.
- **Alternativa de coste**: recargar saldo en DeepSeek (la clave ya es válida) y añadir el proveedor al gateway o al código.

## 10. Versión desplegada visible en la interfaz (2026-11-20)

Petición del responsable: saber **qué versión está en uso** sin entrar en la consola de GCP. Todas las
suites muestran ahora una etiqueta con la versión y la fecha del build.

| Elemento | Detalle |
|---|---|
| Visible en | suite pública (incluye terminal), back-office, Front Office (recepción), Mantenimiento, Ama de llaves y la cabecera de Housekeeping |
| Texto | `v4-txblv-12 · 20/11/2026` (versión + fecha **DD/MM/AAAA**) |
| Origen de la versión | `NEXT_PUBLIC_APP_VERSION`, inyectada en el **build** con el tag de la imagen (`f8-build-images.sh` → Cloud Build → Dockerfile) |
| Origen de la fecha | `NEXT_PUBLIC_BUILD_DATE`, generada en el build (`date +%d/%m/%Y`): identifica el artefacto, no el momento de mirar la pantalla |
| Componente | `apps/web/src/components/ui/VersionBadge.tsx` (+ `apps/web/src/config/version.ts`) |
| Verificación HTTP | `GET /api/health` → `{"status":"ok","service":"web","version":"v4-txblv-12","builtAt":"20/11/2026"}` |
| Responsive | por debajo de `tablet` solo se muestra la versión (la fecha cabe en el `title`/`aria-label` para no desbordar la cabecera en 320–390 px) |
| En desarrollo | no se pinta etiqueta (sin metadatos de build): una etiqueta `dev` sería ruido, no información |

Coherencia: el despliegue fija además `APP_VERSION=${IMAGE_TAG}` en Cloud Run, de modo que la navbar y
`/api/health` cuentan la misma versión. El guardián `apps/web/src/components/ui/version-badge.test.ts`
impide que una suite se quede sin etiqueta o que el pipeline deje de inyectar los metadatos.

### 10.1 Corrección de direcciones en los manuales (misma fecha)

La ayuda en pantalla (generada desde `docs/Manuales/`) seguía citando las direcciones de la cadena
**anterior al reinicio** (`0xC28A…`, `0x74Cf…`, `0x25C1…`), lo que rompía el guardián
`legacy-target-guardian.test.ts` y hacía que la Ayuda publicara un contrato inexistente. Se actualizaron
los manuales a las direcciones vigentes (`HotelNights` `0x3829…` bloque 6803 · `NightAuction` `0x27f8…`
bloque 6812) y se regeneró `manuals.generated.ts`. El grifo de pruebas **no está desplegado** en la
cadena vigente (RF-19 pendiente): los manuales ya lo dicen en lugar de citar una dirección fantasma.
