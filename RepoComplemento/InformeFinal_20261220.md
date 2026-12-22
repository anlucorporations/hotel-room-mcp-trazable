# Informe Final de Entrega — Hotel Marina del Sol

> **Proyecto**: `hotel-room-mcp-trazable` · **Versión**: `v0.1.3-dirty` · **Commit**: `939a380`
> **Fecha de entrega**: 2026-12-20 · **Fecha serial**: `20261220`
> **Entorno**: staging de Anlu ES (`vm-dev-es` + `vm-stateful-es`, GCP `plataforma-anlu-es`)

---

## 1. Datos técnicos de desarrollo y despliegue

### Stack tecnológico

| Componente | Tecnología | Versión | Rol |
|---|---|---|---|
| Monorepo | pnpm + Turborepo | pnpm 10.32.1 | Gestión de dependencias y build |
| Runtime | Node.js | ≥ 24 | Ejecución de servicios |
| Web | Next.js (App Router) | 15.5.x | Tienda pública, back-office, recepción, suites, terminal, ayuda, asistente IA |
| Worker | Node + tsup | — | Listener on-chain, colas BullMQ, anclaje, quema, emails, retención |
| MCP | Node + tsup | — | Servidor MCP de solo lectura (`/health`, `/mcp`) |
| Monitor | Node + tsup | — | Sondeo de `worker` y `mcp`, vigilancia de cadena y gas |
| Sidecar API | Node (`node:24-bookworm-slim`) | — | Alias público `/api` → `web:3000/hotel/api` |
| Contratos | Foundry (Solidity) | 0.8.24 | `HotelNights`, `HotelOperations`, `NightAuction` |
| Base de datos | PostgreSQL | 17.12 | `hotel_nft`, 61 tablas, rol `hotel_app` |
| Cola / estado | Redis | 7.4.12 | BullMQ, locks distribuidos, blocklist JWT |
| Cadena | Anvil global | `chainId 31337` | `10.20.0.11:8545` |

### Coordenadas de red y despliegue

| Elemento | Valor |
|---|---|
| Proyecto GCP | `plataforma-anlu-es` (`231532956579`) |
| VMs | `vm-dev-es` (aplicación) + `vm-stateful-es` (estado), `us-central1-a` |
| RPC interno | `http://10.20.0.11:8545` |
| RPC público | `https://rpc.tail528be9.ts.net/eth?api_key=<key>` y `/sol` |
| Web pública | `https://hotel.tail528be9.ts.net/hotel/` |
| API pública | `https://hotel.tail528be9.ts.net/api/` |
| MCP público | `https://hotel.tail528be9.ts.net/mcp/` |
| Nodo edge | `anlu-edge-hotel` (Tailscale + Funnel) |
| Puertos locales | `web:4300`, `worker:4310`, `mcp:4320`, `monitor:4330`, `api:4340` |
| Base de datos | `hotel_nft` en `10.20.0.6:5432`, usuario `hotel_app` |

### Direcciones de contratos (Anvil, chainId 31337)

| Contrato | Dirección | Bloque | Estado |
|---|---|---|---|
| `HotelNights` | `0x12F4…4814a` | 2 | Desplegado, código verificado |
| `HotelOperations` | `0x8631…5287` | 3 | Desplegado, código verificado |
| `NightAuction` | `0x5bA8…Ef9A` | 4 | Desplegado, código verificado |

> Nota: las direcciones anteriores (`0xc4D4…ED575`, `0x4Dd5…Bb71`, `0x1377…70a`) fueron reemplazadas por el redespliegue del 2026-12-20.

### Procedimiento de despliegue

El despliegue usa el procedimiento local de Anlu ES (`anlu-deploy`), sin GitLab CI/CD, Cloud Run, Artifact Registry ni `docker push`:

```bash
/srv/dev/anlu/bin/anlu-deploy validate /home/anlucorporationses/workspace/hotel-room-mcp-trazable
/srv/dev/anlu/bin/anlu-deploy up       /home/anlucorporationses/workspace/hotel-room-mcp-trazable
/srv/dev/anlu/bin/anlu-deploy status   /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

Resultado del último `anlu-deploy up` (2026-12-20T19:26:56Z): `status: ok`, 5/5 health endpoints en `ok`, rutas públicas `/hotel`, `/api` y `/mcp` activas.

---

## 2. Estructura lógica y flujo de trabajo

### Árbol de directorios comentado

```
hotel-room-mcp-trazable/
├── apps/
│   ├── web/          Next.js 15 (App Router) — tienda pública, back-office, recepción, suites, terminal, ayuda, asistente IA
│   ├── worker/       Node/tsup — listener on-chain, colas BullMQ, anclaje, quema, emails, retención, agregados
│   ├── mcp/          Node/tsup — servidor MCP de solo lectura (/health, /mcp)
│   └── monitor/      Node/tsup — sondeo de salud de worker y mcp, vigilancia de cadena y gas
├── packages/
│   ├── contracts/    Foundry — HotelNights (ERC-721/2981), HotelOperations, NightAuction, Faucet; scripts de despliegue
│   ├── shared/       TypeScript — dominio, entorno, BD, Redis, ABI, auth, pases, push, deployments, logger
│   └── config/       Presets — tsconfig, ESLint y Tailwind compartidos
├── scripts/          Node/shell — migraciones, proxy de prefijo, backup/DR, carga, E2E, operación
├── docs/             PRD, SRS, requisitos, arquitectura, operación, ADR, manuales
├── RepoTecnico/      Documentación técnica, propuestas, manuales, evidencias, BaseOperaciones
├── RepoPrueba/       Batería de pruebas de cartera y resultados
├── Viejo/            Archivo histórico (documentación v1, propuestas descartadas)
├── ANLUesGCP/        Evaluación histórica del camino v1 (sustituida)
├── anlu.yaml         Manifiesto de despliegue Anlu ES (servicios, puertos, rutas públicas, secretos, base de datos)
├── docker-compose.yml Compose de aplicación (web, worker, mcp, monitor, api); sin servicios de estado locales
├── Dockerfile        Imagen única del monorepo; componente por ARG APP (web|worker|mcp|monitor)
└── package.json      Workspace pnpm + Turborepo
```

### Flujo de trabajo operativo

```mermaid
flowchart TD
    A[Visitante: https://hotel.tail528be9.ts.net/hotel/] --> B[Nodo edge anlu-edge-hotel]
    B --> C[web :4300 — Next.js basePath=/hotel]
    B --> D[api :4340 — alias /api → web:3000/hotel/api]
    B --> E[mcp :4320 — servidor MCP de solo lectura]
    C --> F[PostgreSQL hotel_nft @ 10.20.0.6:5432]
    C --> G[Redis 10.20.0.12:6379]
    C --> H[Anvil 10.20.0.11:8545 vía RPC interno]
    G --> I[worker :4310 — listener on-chain, colas BullMQ]
    I --> F
    I --> H
    E --> H
    J[monitor :4330 — sondea worker y mcp] --> I
    J --> E
    K[Wallet: https://rpc.tail528be9.ts.net/eth] --> H
```

### Rutas públicas

| Ruta pública | Destino local | Servicio | Autenticación |
|---|---|---|---|
| `/hotel/` | `http://127.0.0.1:4300` | web | Pública (catálogo, ayuda) |
| `/hotel/api/health` | `http://127.0.0.1:4300/api/health` | web | Pública |
| `/api/` | `http://127.0.0.1:4340` | api (sidecar) | Misma auth que `/hotel/api` |
| `/api/health` | `http://127.0.0.1:4340/health` | api | Pública |
| `/mcp/` | `http://127.0.0.1:4320` | mcp | Allowlist de Host/Origin |

> `worker` y `monitor` permanecen internos (no expuestos públicamente).

---

## 3. Estructura de base de datos y contratos inteligentes

### Contratos inteligentes (Anvil, chainId 31337)

| Contrato | Dirección | Bloque | Función principal |
|---|---|---|---|
| `HotelNights` | `0x12F4…4814a` | 2 | NFT ERC-721/2981: tokeniza noches de habitación, compra primaria, reventa con royalty, check-in, quema, caducidad |
| `HotelOperations` | `0x8631…5287` | 3 | Operaciones auxiliares, roles de mantenimiento y tesorería |
| `NightAuction` | `0x5bA8…Ef9A` | 4 | Subastas de noches premium, cierre de venta primaria |

### Propiedades clave de `HotelNights`

| Propiedad | Valor |
|---|---|
| `name()` | `Hotel Marina del Sol Nights` |
| `symbol()` | `HMSN` |
| `owner()` / `treasury()` | `0xC00B…` (desplegador/admin) |
| `paused()` | `false` |
| `minListingPrice()` | 10000000000000000 wei (0,01 ETH) |
| `burnBatchMax()` | 50 |
| `totalSupply()` | revierte (sin contador global; se recuenta de eventos `Mint`/`Burn`) |
| Habitaciones registradas on-chain | 0 |
| Noches acuñadas / vivas / quemadas | 0 / 0 / 0 |
| Ventas | 0 |

### Base de datos PostgreSQL (`hotel_nft`)

| Elemento | Valor |
|---|---|
| Versión | PostgreSQL 17.12 |
| Host | `10.20.0.6:5432` |
| Base | `hotel_nft` |
| Usuario de aplicación | `hotel_app` |
| Tablas públicas | 61 |
| `rooms` / `nfts` / `sale_events` / `listings` / `reservations` | 0 / 0 / 0 / 0 / 0 |
| `admin_users` | 1 (`admin@hotel.es`, `DEFAULT_ADMIN_ROLE`, activo) |
| `mfa_recovery_codes` | 8 |
| `operator_wallets` / `terminal_operators` | 0 / 0 |
| `room_types` / `room_amenities` / `room_space_types` | 3 / 8 / 6 |
| `worker_checkpoints` | 1 fila (`contract_address = 0x12f4…4814a`, `last_block = 4`) |

### Dominios de la base de datos

| Dominio | Tablas principales | Qué guarda |
|---|---|---|
| Espejo de cadena | `nfts`, `listings`, `sale_events`, `worker_checkpoints`, `on_chain_signatures` | Copia legible de noches, listados, ventas y progreso del worker |
| Catálogo de habitaciones | `rooms`, `room_types`, `room_amenities`, `room_images`, `room_publications` | Ficha de cada habitación, fotos, publicación |
| Reservas y estancias | `reservations`, `folios`, `additional_charges`, `checkin_contingency_logs` | Lo que compra y consume el huésped |
| Operación (housekeeping) | `housekeeping_shifts`, `housekeeping_assignments`, `housekeeping_inspections` | Turnos, asignaciones y limpiezas |
| Mantenimiento | `maintenance_areas`, `preventive_plans`, `preventive_tasks` | Incidencias y planes preventivos |
| Suministros | `supply_items`, `supply_stock_movements`, `supply_alerts` | Stock y alertas de reposición |
| Personal y acceso | `admin_users`, `mfa_recovery_codes`, `admin_sessions`, `operator_audit_log` | Operadores, MFA, sesiones y auditoría |
| Notificaciones | `email_notifications`, `push_subscriptions` | Cola de correo y web push |
| Configuración | `platform_settings` | Parámetros de plataforma |

### Flujo principal de una noche

```mermaid
flowchart TD
    A[Alta habitación: rooms + amenities + spaces] --> B[registerRoom on-chain]
    B --> C[Fotos: room_images]
    C --> D[Publicar: TOTP + publishRoom]
    D --> E[room_mint_jobs → mint por relayer]
    E --> F[(nfts AVAILABLE)]
    F -->|buy| G[(sale_events SOLD)]
    G -->|buyResale| G
    G --> H[Reserva / check-in: markCheckedIn por recepción]
    F -->|burnExpired programado| I[(nfts BURNED)]
    H --> I
```

---

## 4. Cuentas principales de operación

### Cuenta de administración web

| Dato | Valor |
|---|---|
| Usuario | `admin@hotel.es` |
| Rol | `DEFAULT_ADMIN_ROLE` |
| Estado | Activo |
| Códigos de rescate | 8 |
| Acceso | `POST /api/auth/login` + `POST /api/auth/mfa/verify` (TOTP o código de rescate); sesión JWT + cookies |
| Credenciales | En `~/.config/hotel-mcp/operador-admin-hotel.txt` (permisos `600`), fuera del repositorio |

> No existe `recepcion@hotel.es`. No hay cuentas `HOUSEKEEPING` ni `MAINTENANCE`. No hay `operator_wallets` ni `terminal_operators`.

### Wallets on-chain (Anvil)

| Secreto | Dirección abreviada | Saldo ETH | Roles en `HotelNights` | Uso |
|---|---|---:|---|---|
| `hotel-admin-private-key` | `0xC00B…` | 0.1533 | `DEFAULT_ADMIN`, `MINTER`, `RECEPTION`, `PAUSER`, `BURNER`, `TREASURER`, `ROYALTY_ADMIN` | Owner, treasury, admin de contratos; todas las roles en `HotelNights` |
| `hotel-minter-relayer-private-key` | `0xeCd1…` | 0 | — (sin roles aún) | Registro de habitaciones y acuñación (pendiente de asignar rol y fondear) |
| `hotel-anchor-relayer-private-key` | `0x9cAa…` | 0 | — (relayer EIP-712) | Anclaje de operaciones (pendiente de rol y fondeo) |
| `hotel-relayer-private-key` | `0x059C…` | 0 | — | Quema manual (pendiente de rol y fondeo) |
| `hotel-reception-private-key` | `0x850B…` | 0 | — | Anclaje de check-in (pendiente de rol y fondeo) |
| `hotel-burner-private-key` | `0x78d4…` | 0 | — | Quema programada (pendiente de rol y fondeo) |

> **GAP operativo**: todas las hot-wallets salvo la del desplegador están a 0 ETH y sin roles asignados en los nuevos contratos. Hasta asignarles roles y fondearlas, las operaciones on-chain (`registerRoom`, `mint`, check-in, quema, anclaje) fallarán por gas.

### Redacción de datos sensibles

Ninguna clave privada, token, contraseña ni cadena de conexión aparece literalmente en este documento. Los valores reales residen en Secret Manager de GCP (`plataforma-anlu-es`) y en el archivo `~/.config/hotel-mcp/operador-admin-hotel.txt` fuera del repositorio.

---

## 5. Inyección de datos y semillas (Seeds)

### Scripts disponibles

| Script | Ruta | Propósito | Estado |
|---|---|---|---|
| `planta.ts` | `scripts/planta.ts` | Alta de 50 habitaciones (101–115 simple, 116–130 doble, 201–220 suite), fotos y publicación opcional | Existe; no ejecutado en Anlu ES |
| `inject-data.ts` | `packages/contracts/scripts/inject-data.ts` | Usa `buildRoomSeed()` y provisiona operadores | Existe; no ejecutado en Anlu ES |

### Maestro de habitaciones (planta)

| Planta | Habitaciones | Tipo | Precio (planta.ts) | Precio (buildRoomSeed) |
|---|---|---|---|---|
| 0 | 101–115 | SIMPLE | 0,06 ETH | 0,05 ETH |
| 0 | 116–130 | DOBLE | 0,10 ETH | 0,09 ETH |
| 1 | 201–220 | SUITE | 0,80 ETH | 0,25 ETH |

> ⚠️ Divergencia: los precios de arranque difieren entre `planta.ts` y `buildRoomSeed()`. Deben unificarse antes de una inyección real.

### Imágenes fuente

| Tipo | Archivo en `docs/imagenes/` | Estado |
|---|---|---|
| Simple | `101-Simple-2026-09-28-1.jpg` | ✅ Existe |
| Doble | `116-Doble-2026-09-28-1.jpg` | ✅ Existe |
| Suite | `201-Suite-2026-09-28-1.jpg` | ✅ Existe |

### Estado actual de datos

La plataforma está en **estado virgen**: 0 habitaciones, 0 noches, 0 ventas, 0 listados, 0 check-ins. El responsable decidió no ejecutar la inyección de datos en esta ronda.

---

## 6. Casos de uso principales

| ID | Caso de uso | Actor | Descripción |
|---|---|---|---|
| CU-W-19 | Acceder al back-office (password + TOTP) | Operador | Login con contraseña + código TOTP de 6 dígitos; sesión JWT de 15 min |
| CU-INJ-1 | Alta de planta de habitaciones | Owner | Crear 50 fichas de habitación con fotos y publicación opcional |
| CU-INJ-2 | Registro on-chain de habitaciones | Minter (relayer) | `registerRoom` en `HotelNights` |
| CU-INJ-3 | Acuñación de noches | Minter (relayer) | Ventana de 90 noches por habitación como tokens ERC-721 |
| CU-05 | Compra primaria | Comprador (wallet) | Comprar una noche directamente del hotel |
| CU-06 | Listar reventa | Propietario de NFT | Poner una noche en reventa con royalty EIP-2981 |
| CU-07 | Compra secundaria | Comprador (wallet) | Comprar una noche en reventa |
| CU-42 | Gestionar usuarios de plataforma | Owner | Listar, crear/rotar credenciales, activar/desactivar operadores |
| CU-46 | Seguridad de mi cuenta (MFA/contraseña) | Cualquier operador | Rotar MFA y cambiar contraseña propia |

---

## 7. Batería de pruebas y resultados

### Resultados de `pnpm verify` (2026-12-18)

| Paquete | Suite | Pruebas | Cobertura | Estado |
|---|---|---|---|---|
| `packages/shared` | Vitest | 78 | 78 / 74 / 79 / 78 | ✅ 782 pasadas |
| `apps/web` | Vitest | 145 | 23 / 52 / 71 / 23 | ✅ 1292 pasadas + 1 skip |
| `apps/worker` | Vitest | 27 | 79 / 84 / 87 / 79 | ✅ 239 pasadas |
| `apps/mcp` | Vitest | 7 | — | ✅ 88 pasadas |
| `apps/monitor` | Vitest | 5 | — | ✅ 45 pasadas |
| `packages/contracts` | Foundry | 20 suites | — | ✅ 202 tests |

**Total Vitest**: 2.446 pasadas + 1 skip (2.447 ejecuciones). **Contratos**: 202 tests en 20 suites.

> Resultado global: **7/7 tareas OK** (lint, typecheck y tests). No se usa CI de GitLab/Cloud Build; el gate local es `pnpm verify`.

### Pruebas no re-ejecutadas en esta verificación

- E2E de navegador (Playwright): `apps/web/e2e/` (home, a11y con axe, asistente, observabilidad)
- E2E de contrato (tsx): ciclos on-chain sobre Anvil (`m4|m5|m6|m7|f8`)
- Carga (k6): `scripts/load-tests/`
- Recuperación ante desastres: `scripts/backup/restore-verify.ts`
- Batería de cartera: `RepoPrueba/04_script_automatizacion/` (1009 ejecuciones planificadas; 12 features)

### Estado de `RepoPrueba/`

Existe como directorio de batería de pruebas de cartera y resultados. No se re-ejecutó en la verificación del 2026-12-18/19.

---

## 8. Mejoras y recomendaciones

### Deuda técnica identificada

| # | Área | Problema | Impacto | Recomendación |
|---|---|---|---|---|
| 1 | Hot-wallets | 0 ETH y sin roles en nuevos contratos | Bloquea operaciones on-chain | Asignar roles y fondear desde tesorería |
| 2 | Precios de arranque | Divergencia `planta.ts` vs `buildRoomSeed()` | Inyección inconsistente | Unificar tarifas antes de inyectar |
| 3 | Redis | Dependencia no inyecta contraseña | Worker entra en bucle `NOAUTH` sin secreto | Soportar `admin_secret` en `platform.yaml` |
| 4 | Correo/push | `EMAIL_ENABLED=false`, sin VAPID | Sin avisos por email ni push | Configurar SMTP y VAPID para producción |
| 5 | WalletConnect | Sin `projectId` | No hay conector WalletConnect | Configurar Project ID de WalletConnect |
| 6 | Auth key Funnel | Caduca a 90 días | No se pueden crear nodos nuevos tras caducidad | Renovar `anlu-project-funnel-authkey` |
| 7 | Datos de negocio | 0 habitaciones, 0 noches | Catálogo vacío | Decidir y ejecutar inyección de datos |
| 8 | Personal | Solo `admin@hotel.es` | Sin recepción/housekeeping/mantenimiento | Provisionar operadores según necesidad |
| 9 | MCP autenticación | Solo allowlist Host/Origin | Superficie expuesta sin auth de app | Revisar rate limiting/autenticación para terceros |
| 10 | HA | Single host Compose | Sin HA; fallo de `vm-dev-es` tumba la app | Diseño HA para producción 24×7 |

### Hoja de ruta sugerida

1. **Inmediato**: asignar roles y fondear hot-wallets; ejecutar `pnpm verify` antes de cada redeploy.
2. **Corto plazo**: unificar precios de arranque; ejecutar inyección de datos (`planta.ts` o `inject-data.ts`).
3. **Medio plazo**: configurar correo SMTP, VAPID y WalletConnect; renovar auth key de Funnel.
4. **Largo plazo**: arquitectura HA, multisig Gnosis Safe para `DEFAULT_ADMIN_ROLE`, despliegue 24×7 en producción.

---

**Fin del Informe Final.** Todos los datos fueron extraídos del repositorio y verificados contra el entorno real de staging el 2026-12-20.
