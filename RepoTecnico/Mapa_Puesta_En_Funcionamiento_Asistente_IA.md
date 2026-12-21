# Análisis profundo y mapa de trabajo — Asistente IA del Hotel Marina del Sol

| Campo | Valor |
|---|---|
| **Fecha** | 2026-12-19 |
| **Base analizada** | `main` del monorepo `hotel-room-mcp-trazable` |
| **Alcance** | Asistente conversacional IA (`apps/web` + `apps/mcp`) y su puesta en funcionamiento |
| **Estado del código** | ✅ **Implementado y cubierto por tests** (v3 y v4 cerradas). Falta la **configuración de operación** y la verificación de punta a punta. |
| **Motor LLM** | 🟢 **Gateway freellmapi (Free LLM API) en GCP** — `https://llm-gateway-4xuv4pqhca-uc.a.run.app/v1` (cuenta **anlucorporationses** / Anlu Corporation ES). Verificado 2026-12-19: OpenAI-compatible · `us-central1` · `ghcr.io/tashfeenahmed/freellmapi:latest`. |
| **Documentos de referencia** | `RepoTecnico/propuesta_v3_asistente_ia.md`, `RepoTecnico/requerimientos.md`, `docs/SRS.md §9` |

---

## 1. Resumen ejecutivo

El asistente IA **ya está construido y probado**. No es una propuesta: los 17 módulos de
`apps/web/src/lib/assistant/`, el endpoint `/api/assistant`, la UI `/asistente` y las 7 herramientas
del MCP (incluido el RAG `searchHotelManuals`) existen, compilan y tienen cobertura de tests. El único
bloqueo real para que un huésped converse con él es **la configuración de operación** (proveedor de
LLM, URL y autenticación del gateway, presupuesto y el índice de conocimiento).

**Motor LLM elegido:** el gateway **freellmapi (Free LLM API)** desplegado en GCP bajo la cuenta
**anlucorporationses** (`https://llm-gateway-4xuv4pqhca-uc.a.run.app/v1`). El sufijo `/v1` y el nombre
indican una **API compatible con OpenAI** que sirve modelos de catálogo (típicamente *free*), no el
gateway OpenCode propietario.

**Consecuencias de esta elección:**

- **Nuevo proveedor de motor.** El conmutador `llm-provider.ts` hoy reconoce `vertex | anthropic |
  opencode`. El gateway freellmapi es **OpenAI-compatible**, así que se necesita **un adaptador nuevo**
  (o reconducir el existente) detrás del mismo puerto `LlmClient` — el orquestador y los guardrails
  **no se tocan**.
- El gateway es una URL **pública** de Cloud Run (`.a.run.app`): el servicio `web` la alcanza por la
  red pública con autenticación por clave (esquema a confirmar: `Bearer` vs `Basic`).
- **Modelo y coste por confirmar**: al ser un catálogo *free*, el modelo concreto, la tarifa (si la
  hay) y el límite de peticiones/tokens deben verificarse en la consola del gateway. El techo de
  **5 USD/mes** (RNF-22) se mantiene como red de seguridad.

---

## 2. Análisis profundo del asistente

### 2.1 Arquitectura y componentes

El asistente sigue la separación de **ADR-11**: **la web orquesta**, **el MCP expone herramientas de
solo lectura y nunca firma**, y el LLM es intercambiable tras el puerto `LlmClient`.

```
Huésped / Recepción
   │  /asistente  (Next.js App Router)
   ▼
AssistantChat / useAssistant  ──POST /api/assistant──▶  route.ts (server)
                                                          │  1) createLlmClient(env)  → LlmClient
                                                          │  2) rate-limit (IP + wallet)
                                                          │  3) sanitizePii (RNF-27)
                                                          │  4) runAssistant (orchestrator)
                                                          │       └─ gateway.listTools() → MCP
                                                          │  5) validatePreparedTx (precio on-chain)
                                                          │  6) prompt-leak-filter + auction-policy
                                                          ▼
                                  Gateway freellmapi (GCP · .a.run.app/v1)
                                      └─ API compatible con OpenAI · modelos free
```

#### Capa web (`apps/web`)

| Componente | Ruta | Papel |
|---|---|---|
| Puerto LLM (DIP) | `lib/assistant/llm.ts` | Abstracción `LlmClient.createMessage()`; el orquestador no conoce el proveedor. |
| **Adaptador freellmapi** | `lib/assistant/openai-compatible-client.ts` | ✅ **Implementado**: cliente OpenAI-compatible (`fetch`) con *tool calling* nativo contra `…/v1/chat/completions`. |
| Adaptador Vercel AI SDK | `lib/assistant/vercel-ai-client.ts` | `generateText` + `tools` sin `execute`; **base reutilizable** si el SDK soporta el endpoint. |
| Adaptador Anthropic | `lib/assistant/anthropic-client.ts` | Respaldo conmutable (~82 USD/mes). |
| Adaptador OpenCode | `lib/assistant/opencode-client.ts` | Gateway OpenCode propietario (solo texto, herramientas en prompt); queda como referencia/otro respaldo. |
| Conmutador | `lib/assistant/llm-provider.ts` | `ASSISTANT_PROVIDER`; añadir valor `freellmapi` (o `openai-compatible`). |
| Orquestador | `lib/assistant/orchestrator.ts` | Rondas de herramientas (máx. 2), validación server-side de tx, fallback determinista. |
| Prompt de sistema | `lib/assistant/prompt.ts` | Español, citas `manual §sección`, brevedad, guardrails anti-inyección, fecha inyectada. |
| Saneador PII | `lib/assistant/pii-sanitizer.ts` | Enmascara correo/teléfono/DNI/IBAN/nombre (RNF-27), en todo el historial. |
| Filtro anti-fuga | `lib/assistant/prompt-leak-filter.ts` | Redacta reproducción literal del system prompt. |
| Rate limit | `lib/assistant/rate-limit.ts` | Por IP y por wallet (en memoria; single-instance). |
| Presupuesto tokens | `lib/assistant/token-budget.ts` | Entrada ≤ 6 000 tokens, ventana deslizante de turnos (RNF-24). |
| Telemetría | `lib/assistant/metrics.ts` | Coste, latencia, tokens, redacciones (RNF-22/24/25). |
| Validación de tx | `lib/assistant/chain-pricing.ts`, `validate-tx.ts` | Contrasta precio on-chain + `to`/`chainId` antes de ofrecer la firma. |
| Endpoint | `app/api/assistant/route.ts` | `POST /api/assistant`; 503 ante configuración ausente, MCP/RPC caídos o presupuesto agotado. |
| UI | `app/asistente/page.tsx` + `components/assistant/*` | Chat, handoff de compra/estancia, estado 08e (navegación manual). JSON, sin streaming. |

#### Capa MCP (`apps/mcp`)

Servidor MCP **read-only** sobre transporte *Streamable HTTP* (`POST /mcp`, `/health`). 7 herramientas:

| Herramienta | Función | Toca cadena |
|---|---|---|
| `listAvailableNights` | Noches comprables en una ventana (filtro por tipo). | ✅ |
| `checkAvailability` | Existencia y precio de una noche (habitación + fecha). | ✅ |
| `getOwnedNights` | Noches (NFTs) que posee una wallet. | ✅ |
| `buildPurchaseTx` | Datos de la tx de compra **sin firmar** (to/data/value/chainId). | ✅ |
| `prepareStayTx` | Tx por cada noche de una estancia (todo o nada). | ✅ |
| `searchHotelManuals` | RAG: fragmentos relevantes con sección y fuente para citar. | ❌ (índice en memoria) |
| `getOperationalActions` | Acciones operativas ancladas en `HotelOperations` (solo lectura). | ✅ |

El MCP **nunca firma ni custodia claves**; la firma la hace el usuario en su wallet.

#### Capa conocimiento (RAG)

- **Índice BM25 en memoria** (`apps/mcp/src/knowledge/search.ts`): sin base vectorial, sin embeddings
  en runtime, sin acceso a BD. Ponderación por campo (título 3×, sección 2×, cuerpo 1×), normalización
  de plurales/acentos y sinónimos cerrados del dominio.
- **Generado en build** por `apps/mcp/scripts/build-knowledge-index.mjs` →
  `apps/mcp/src/knowledge/index.generated.ts`. Hoy: **21 manuales** (4 manuales principales + 17 casos
  de huésped), troceado por párrafos (~500 chars), con guardián de credenciales (D-04).
- **Escalera de audiencias** (`cliente → recepcion → propietario → interno`): el huésped solo ve
  fragmentos `cliente`; el contenido interno queda excluido por diseño (R12).

### 2.2 Flujo de una conversación (paso a paso)

1. El cliente envía `{ messages, walletAddress? }` a `POST /api/assistant`.
2. `createLlmClient(process.env)` compone el adaptador **freellmapi**. Si falta URL o clave → **503** (falla cerrada).
3. `sanitizeMessages` aplica topes (≤ 40 mensajes, ≤ 12 000 chars) y valida roles.
4. Rate limit por IP y wallet (corta antes de gastar tokens).
5. `sanitizeConversation` enmascara PII sobre **todo** el historial.
6. `runAssistant` descubre herramientas en el MCP, aplica el presupuesto de tokens y ejecuta hasta
   2 rondas de tool-calls.
7. Cada `buildPurchaseTx`/`prepareStayTx` se valida contra el **precio on-chain** antes de ofrecerse.
8. Se registra telemetría (coste, latencia, tokens) sin PII; en modo `hard`, si el mes está agotado,
   responde 503 `ASSISTANT_BUDGET_EXCEEDED`.
9. `redactPromptLeak` + `ensureHotelOnlyAuctionGuidance` aplican guardrails post-modelo.
10. La respuesta incluye `reply`, `preparedPurchases`, `highlights` y `pageAction`.

> **Nota del adaptador freellmapi:** si el endpoint es OpenAI-compatible (`/v1/chat/completions`), el
> camino natural es reutilizar `vercel-ai-client.ts` con el proveedor `@ai-sdk/openai-compatible`
> (function calling nativo, sin serializar herramientas en el prompt). Si el gateway **no** expone
> tools, se implementa el protocolo en el prompt como ya hace `opencode-client.ts`. En ambos casos el
> orquestador y `validatePreparedTx` **no cambian**.

### 2.3 Matriz de conformidad (estado contra requisitos)

| ID | Requisito | Estado real |
|---|---|---|
| RF-56 | Responder sobre el hotel vía `searchHotelManuals` | ✅ Implementado (H3). Pendiente **contenido del hotel** en `docs/manual-huesped.md`. |
| RF-57 | Flujo de reserva sobre MCP sin cambios de contrato | ✅ Implementado. |
| RF-58 | Español, búsqueda en español | ✅ Implementado (H3). |
| RF-59 | Cita `manual §sección`, no inventa | ✅ Implementado (H3). |
| RF-60 | MCP expone `searchHotelManuals` read-only | ✅ Implementado (H2). |
| RNF-22 | Coste ≤ 5 USD/mes (1 000 conv/mes) | ⚠️ **Por re-medir** con el gateway freellmapi. |
| RNF-23 | Cero recursos GCP nuevos | ⚠️ El gateway ya existe en la cuenta anlucorporationses; solo se consume (ver §2.4). |
| RNF-24 | Presupuesto de tokens por petición | ✅ Implementado (`token-budget.ts`). |
| RNF-25 | Latencia p95 ≤ 2,5 s (instancias calientes) | ⚠️ **Por re-verificar** contra el gateway (red pública). |
| RNF-26 | Sin PII en logs ni en el índice | ✅ Implementado (saneador + guardián). |
| RNF-27 | Sanitización de PII en el punto de salida | ✅ Implementado (`pii-sanitizer.ts`). |
| RT-13 | Índice generado en build, sin BD | ✅ Implementado. |
| RT-14 | Adaptador conmutable por `ASSISTANT_PROVIDER` | ⚠️ Implementado; **añadir el valor `freellmapi`**. |
| RT-15 | `pgvector` descartado | ✅ Por diseño. |

### 2.4 Configuración objetivo del motor (gateway freellmapi en GCP)

| Variable | Valor objetivo | Notas |
|---|---|---|
| `ASSISTANT_PROVIDER` | `freellmapi` (nuevo valor en `llm-provider.ts`) | Motor principal. |
| `FREELM_API_URL` (o `LLM_GATEWAY_URL`) | `https://llm-gateway-4xuv4pqhca-uc.a.run.app/v1` | Cloud Run público de la cuenta anlucorporationses. |
| `FREELM_API_KEY` (o `LLM_GATEWAY_API_KEY`) | *(unified key del dashboard, prefijo `freellmapi-…`)* | ✅ Verificado: `Authorization: Bearer <unified key>`. El secreto `freellm-api-key` actual está desactualizado (ver §2.4.1). |
| `FREELM_MODEL` | `auto` (modo router, por defecto y forzado) | El asistente usa `auto` y **no hereda `LLM_MODEL_ID`** (de OpenCode). Solo `FREELM_MODEL` puede fijar otro valor (`auto:smart`, etc.). |
| `OPENCODE_TIMEOUT_MS` / timeout | `60000` | El bucle de herramientas puede multiplicar el total. |
| `ASSISTANT_MONTHLY_BUDGET_USD` | `5` | Techo RNF-22. |
| `ASSISTANT_BUDGET_MODE` | `hard` | Corta con 503 al agotarse (decisión A3). |
| `ASSISTANT_PRICE_INPUT_PER_M` / `_OUTPUT_PER_M` | tarifa real del modelo (o `0` si es free) | El modelo free no está en `KNOWN_PRICES`; sin esto se estima con `FALLBACK_PRICE`. |

### 2.4.1 Resultado de la verificación contra el gateway (Fase 0, 2026-12-19)

| Verificación | Resultado |
|---|---|
| Forma de la API | ✅ **OpenAI-compatible**: `POST /v1/chat/completions`, `GET /v1/models` (y `/v1/docs`, `/v1/openapi.json`). `GET /v1/` responde 404 con el propio mensaje de guía del gateway. |
| Tool calling | ✅ **Nativo OpenAI-style** (`tools`, `tool_choice`, `tool_calls`); traduce a `functionDeclarations` de Gemini. Se puede reutilizar `vercel-ai-client.ts` con `@ai-sdk/openai-compatible`. |
| Autenticación | ✅ `Authorization: Bearer <unified key>`. La unified key válida (**prefijo `freellmapi-…`, 59 chars**, prefijo `freellma…`) se obtiene del dashboard con sesión admin (`GET /api/settings/api-key`). El secreto `freellm-api-key` de Secret Manager contiene una clave de **20 chars (`sk-fre…`) que devuelve 401**: está desactualizado. |
| Modelos `execution_status=ready` | `auto`, `fusion`, `claude-opus-4-5`, `claude-sonnet-4-5`, `claude-haiku-4-5`, `gemini-3.5-flash`, `gemini-3-flash-preview`, `gemini-3.1-flash-lite-preview`, `gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemma-4-31b-it`, `gemma-4-26b-it`. |
| Región | ⚠️ **`us-central1`** (no UE). |
| Imagen | `ghcr.io/tashfeenahmed/freellmapi:latest`. |
| **Bloqueo upstream** | ✅ **Resuelto (2026-12-19)**: se habilitó `generativelanguage.googleapis.com` en `plataforma-anlu-es` y se añadió ese target a la API key `dsh-anlu-es` (`--append`); la key ya responde **200**. Las 3 keys google del gateway siguen marcando `out_of_credits` en algunos modelos, pero el router hace *fallback* a otros proveedores (p. ej. `ovh/Qwen3.x`). `POST /v1/chat/completions` → **200** y *tool calling* → **200** (`finish_reason: tool_calls`) el 2026-12-19. |
| **Secreto** | ✅ **Resuelto (2026-12-19)**: `freellm-api-key` actualizado a la **versión 2** con la unified key (`freellmapi-…`); `GET /v1/models` con el secreto → **200**. |

**Comportamiento observado y decisiones pendientes:**

- El modelo `auto` enrutó a **`ovh/Qwen3.6-27B` / `Qwen3.8-27B`** y en una prueba devolvió el
  **razonamiento** dentro de `content` (no solo la respuesta): **calidad irregular de los modelos free**.
  Recomendación: fijar un modelo concreto con *tool calling* fiable y validar en Fase 1/3.
- El secreto ya está en Secret Manager; falta **montarlo en `web`** (`LLM_GATEWAY_API_KEY`) y fijar
  `ASSISTANT_PROVIDER=freellmapi`, URL y modelo en `anlu.yaml`.
- Coste: catálogo free → `ASSISTANT_PRICE_*_PER_M=0` (o tarifa real si algún modelo la tiene).
- Región: `us-central1` — decidir si se acepta (R10) o se redepliega en `europe-west1`.

### 2.4.2 Verificación de funcionamiento (2026-12-19)

**Implementación:** adaptador `apps/web/src/lib/assistant/openai-compatible-client.ts` (`fetch`,
formato OpenAI, sin dependencia nueva) + rama `freellmapi` en `llm-provider.ts` (`FREELM_API_URL`,
`FREELM_API_KEY`, `FREELM_MODEL`; con alternativa `LLM_GATEWAY_*`). El proveedor por defecto sigue
siendo `vertex` (los tests lo esperan); en `anlu.yaml` se fija `ASSISTANT_PROVIDER=freellmapi`.
El modelo de freellmapi es **`auto`** (modo router): por defecto y forzado; **no hereda `LLM_MODEL_ID`**
(que es de OpenCode), y `.env`/`.env.example` quedan con `ASSISTANT_PROVIDER=freellmapi` y
`FREELM_MODEL=auto`.

**Pruebas:**

- `vitest` del asistente: **247 passed** (2 skipped: los E2E en vivo sin `LIVE_E2E=1`).
- Typecheck limpio; lint 0 errores (avisos preexistentes).
- **E2E en vivo** (gateway freellmapi + MCP público + orquestador):
  - «¿Dónde está el hotel?» → `searchHotelManuals` → respuesta con «Fuente: Manual del huésped §1». ✅
  - «¿Qué noches disponibles?» → `listAvailableNights` → «no hay disponibilidad publicada» (catálogo
    vacío). ✅

**Despliegue:** `anlu.yaml` actualizado (`ASSISTANT_PROVIDER`, `FREELM_API_URL`, `FREELM_MODEL=auto`,
secreto `FREELM_API_KEY: freellm-api-key`); `anlu-deploy validate` OK; `anlu-deploy up` → **5 servicios
sanos**.

**Verificación desplegada** (`POST https://hotel.tail528be9.ts.net/api/assistant`):

- «¿Dónde está el hotel?» → **200**, cita de manual, `domainToolCalls=1`. ✅
- «¿Qué noches disponibles?» → **200**, `domainToolCalls=2`; en 2 de 3 llamadas la respuesta salió
  limpia y en 1 el modelo incluyó su **razonamiento** (riesgo R-H, intermitente). ⚠️

**Pendiente de verificar** (requiere datos de negocio): flujo de compra preparada, estancia y
`pageAction`, porque el catálogo aún no tiene habitaciones/noches publicadas.

---

## 3. Mapa de trabajo para la puesta en funcionamiento

El orden es deliberado: **primero lo que desbloquea sin depender de GCP**, después el gateway y el
despliegue, y por último la operación continua. Cada fase es un incremento verificable.

### Fase 0 — Puesta a punto local, adaptador y verificación de regresión (1–1,5 días)

**Objetivo:** confirmar que el asistente compila, pasa tests y responde contra el **gateway freellmapi**.

- [x] `pnpm install` y `pnpm verify`: **lint y typecheck en verde**; tests del asistente **237 passed** (1 skipped) y del MCP **88 passed**. `pnpm verify` se detiene en `@hotel/contracts` porque **`forge` no está instalado** en este entorno (`sh: 1: forge: not found`); los tests Foundry se corren donde haya Foundry.
- [x] `pnpm --filter @hotel/mcp run knowledge` → **317 fragmentos de 21 manuales** (cliente 254 ·
      recepción 28 · propietario 35); el guardián D-04 no abortó.
- [x] **Resolver las 4 verificaciones críticas de §2.4** → resultados en §2.4.1 (API OpenAI-compatible,
      auth `Bearer` con unified key, 12 modelos `ready`, región `us-central1`; **bloqueo upstream Google 403**).
- [x] **Implementar el adaptador freellmapi** (`openai-compatible-client.ts`, `fetch` + formato
      OpenAI, sin dependencia nueva) y añadir `freellmapi` al conmutador `llm-provider.ts`
      (`FREELM_API_URL`, `FREELM_API_KEY`, `FREELM_MODEL`; también acepta `LLM_GATEWAY_*`).
- [x] Tests del adaptador (7) + conmutador (20) + **E2E en vivo** contra gateway y MCP reales;
      `POST /api/assistant` → **200** con cita de manual. `pnpm --filter @hotel/web typecheck`
      limpio y lint sin errores.

**Entregable:** log de `pnpm verify` verde + adaptador implementado + respuesta real capturada +
conclusiones de las 4 verificaciones.

**Criterio de aceptación:** `/api/assistant` responde `200` con `reply` no vacío contra freellmapi.

### Fase 1 — Preparación y verificación del conocimiento (RAG) (0,5 día)

**Objetivo:** garantizar que `searchHotelManuals` devuelve la sección correcta para preguntas reales.

- [ ] Ejecutar la batería de recuperación (`apps/mcp/src/knowledge/search.test.ts`) en verde.
- [ ] Smoke manual: consultas representativas («¿cuál es la comisión de reventa?», «¿cómo hago el
      check-in?», «¿qué incluye la suite?») → verificar fragmento correcto en el top-3, con el dato.
- [ ] Confirmar el **corpus acotado** (B1): solo manuales dirigidos a personas; sin contenido interno.
- [ ] Registrar pendiente: **contenido del hotel** en `docs/manual-huesped.md` (7 marcas pendientes).

**Entregable:** matriz `consulta → fragmento esperado → posición en top-3` (mínimo 10 consultas).

**Criterio de aceptación:** ≥ 90 % de las consultas aciertan la sección en el top-3.

### Fase 2 — Configuración del gateway freellmapi en GCP (0,5 día)

**Objetivo:** dejar el gateway freellmapi operativo como motor, con presupuesto y telemetría correctos.

- [x] Confirmar en consola el **despliegue, la región y la imagen** del gateway
      (`llm-gateway`, `us-central1`, `ghcr.io/tashfeenahmed/freellmapi:latest`; ingress
      `internal-and-cloud-load-balancing`, alcanzable desde `web`).
- [x] **Desbloquear el upstream** (2026-12-19): `generativelanguage.googleapis.com` habilitada en
      `plataforma-anlu-es` + target añadido a la API key `dsh-anlu-es`; `/v1/chat/completions` → **200**.
- [x] **Sustituir el secreto `freellm-api-key`** por la unified key válida del dashboard: **versión 2**
      creada y verificada (`GET /v1/models` → **200**).
- [x] Montar el secreto en `web` y fijar `ASSISTANT_PROVIDER=freellmapi`, la URL del gateway, el
      modelo `auto` y `FREELM_API_KEY: freellm-api-key` en `anlu.yaml`; `anlu-deploy validate` OK
      y redesplegado.
- [ ] Fijar `ASSISTANT_BUDGET_MODE=hard` y `ASSISTANT_MONTHLY_BUDGET_USD=5` (decisión A3).
- [ ] Fijar `ASSISTANT_PRICE_INPUT_PER_M` / `ASSISTANT_PRICE_OUTPUT_PER_M` con la tarifa real
      (o `0` si el catálogo es gratuito), para no estimar con `FALLBACK_PRICE`.
- [ ] Crear (si se desea) un **presupuesto con alerta** en la cuenta de facturación de GCP.

**Entregable:** inventario de recursos GCP antes/después + valores finales de las variables `ASSISTANT_*`.

**Criterio de aceptación:** `createLlmClient` con `ASSISTANT_PROVIDER=freellmapi` devuelve `ok: true` y
el contador de tokens usa la tarifa correcta.

### Fase 3 — Despliegue y verificación funcional punta a punta (1–2 días)

**Objetivo:** asistente vivo en producción de prueba y validado end-to-end contra freellmapi.

- [x] Inyectar las variables de la Fase 2 en `anlu.yaml` / Secret Manager y desplegar con
      `anlu-deploy up` (procedimiento de Anlu ES) → **5 servicios sanos**.
- [x] Verificar salud de los 5 servicios (`web`, `worker`, `mcp`, `monitor`, `api`) en
      `anlu-deploy status`.
- [ ] Smoke público en `https://hotel.tail528be9.ts.net/hotel/asistente`:
  - [x] Pregunta de manual (cita de fuente) → 200.
  - [x] Consulta de disponibilidad → 200 (`listAvailableNights`), «no hay noches publicadas».
  - Flujo de compra preparada (llega `preparedPurchase` validado; el usuario firma en wallet).
  - Estancia de varias noches (`prepareStayTx`).
  - Rechazo fuera de dominio y anti-inyección.
- [ ] Medir latencia (p95) y coste sobre 20 conversaciones (RNF-22/RNF-25) contra freellmapi.
- [ ] Verificar el **cold start** documentado (min-instances=0) y, si procede, keep-warm solo en demo.

**Entregable:** informe de verificación E2E con capturas y métricas (coste, p95, tokens).

**Criterio de aceptación:** todos los flujos del checklist responden correctamente; coste de la
ventana dentro del techo; ninguna petición supera el presupuesto de tokens.

### Fase 4 — Operación, monitoreo y handoff al cliente (continuo)

**Objetivo:** mantener el asistente controlado y transferir su operación.

- [ ] Telemetría por petición (línea `metricsLogLine`) visible en los logs del servicio `web`.
- [ ] Revisión mensual de la **facturación GCP** (fuente de verdad del coste, no el contador en memoria).
- [ ] Procedimiento de **regeneración del índice** documentado (tras cambios en manuales).
- [ ] Procedimiento de **rollback** de proveedor (cambiar `ASSISTANT_PROVIDER` a `vertex`/`anthropic`/
      `opencode` sin reconstruir imagen).
- [ ] Cierre con el cliente: validación funcional **cuando llegue el contenido del hotel**
      (`docs/manual-huesped.md`); v3.1 (EN/RU) y streaming quedan fuera de este alcance.

**Entregable:** runbook de operación del asistente + registro de conformidad con RNF-22…RNF-27.

---

## 4. Riesgos y mitigaciones (relevantes para la operación)

| ID | Riesgo | Severidad | Mitigación |
|---|---|---|---|
| R-A | **Forma de la API en `/v1`** no coincide con el adaptador actual (`opencode-client.ts` apunta a otro dialecto) | ~~Alta~~ **Resuelta** | ✅ Verificado 2026-12-19: OpenAI-compatible. Se reutiliza `vercel-ai-client.ts` + `@ai-sdk/openai-compatible`. |
| R-B | **Tool-calling** del gateway freellmapi inexistente o poco fiable | ~~Media~~ **Resuelta** | ✅ Verificado: *tool calling* nativo OpenAI-style (`tools`/`tool_choice`/`tool_calls`). |
| R-C | Latencia del gateway por red pública supera el p95 | Media | Medir en Fase 3; timeout; keep-warm solo en demo. |
| R-D | Modelo/coste del catálogo free desconocido (no en `KNOWN_PRICES`) | Media | Fijar `ASSISTANT_PRICE_*_PER_M` con la tarifa real; presupuesto `hard` como red de seguridad. |
| R-E | **Límites del catálogo free** (RPM/RPD/tokens) del gateway | Media | Verificar cuotas en consola; el rate-limit local y el presupuesto de tokens amortiguan el impacto. |
| **R-F** | **Upstream Google bloqueado**: las 3 keys de proveedor daban `403 ACCESS_DENIED` en `generativelanguage.googleapis.com` → toda llamada acababa en `429 chain_exhausted` | ~~Alta~~ **Resuelta** | ✅ 2026-12-19: API habilitada en `plataforma-anlu-es` + target añadido a la key `dsh-anlu-es`; gateway responde 200 con *fallback* a `ovh/Qwen`. |
| **R-G** | **Secreto desactualizado**: `freellm-api-key` contenía una clave inválida (`sk-fre…`, 401); la unified key válida (`freellmapi-…`) solo estaba en el dashboard | ~~Alta~~ **Resuelta** | ✅ 2026-12-19: secreto actualizado a la **versión 2** con la unified key; `GET /v1/models` → 200. |
| **R-H** | **Calidad irregular de los modelos free**: el `auto` enrutó a Qwen y devolvió el *razonamiento* en `content` | Media | Fijar un modelo concreto con *tool calling* fiable; validar respuestas en Fase 1/3 (el prompt ya exige brevedad). |
| R2 | Calidad de recuperación léxica ante preguntas coloquiales | Media | Sinónimos calibrados; plan B de embeddings precalculados en build (0 USD runtime). |
| R3 | Doble *cold start* (web + MCP) supera el p95 | Media | keep-warm solo en demo; medir en Fase 3. |
| R6 | Citas inventadas / alucinación | Media | La herramienta devuelve `slug + sección`; el prompt solo permite citar de ahí. |
| R8 | Deriva de coste por bucles | Media | Tope de 2 rondas + presupuesto duro + modo `hard` (Fase 2). |
| R10 | GDPR / residencia del dato | **Media-Alta** | ⚠️ El gateway está en **`us-central1`**: confirmar si se acepta o se redepliega en `europe-west1`; PII saneada como defensa en profundidad. |
| R12 | Exfiltración por el parámetro `audience` del MCP | Alta | Corpus acotado a manuales de personas; test impide reintroducir contenido interno. |
| R13 | Guardián de secretos D-04 frena el build | Media | El generador del índice aborta si un fragmento contiene credenciales. |

---

## 5. Próximos pasos inmediatos (siguientes 5 días)

1. **Día 1** — ✅ Fase 0 (casi completa): `pnpm verify` + índice regenerado (317 fragmentos) + **4 verificaciones resueltas** (§2.4.1) + **bloqueos upstream y secreto resueltos** (gateway 200 con chat y tool calling). Pendiente: implementar el adaptador y montar el secreto en `web`.
2. **Día 2** — Fase 0: implementar el adaptador freellmapi (`@ai-sdk/openai-compatible`) + tests + smoke local contra el gateway.
3. **Día 3** — Fase 1 + Fase 2: batería de recuperación (10+ consultas) + fijar secreto, URL, modelo (`auto`/`gemini-2.5-flash-lite`), tarifa y modo `hard`.
4. **Día 4–5** — Fase 3: desplegar con `anlu-deploy` y validar E2E (5 flujos + métricas).

El único elemento **externo** que condiciona la validación funcional completa con el cliente es el
**contenido del hotel** en `docs/manual-huesped.md` (7 marcas pendientes); la ventana técnica puede
correr en paralelo desde ya.
