# Presentación Técnica — Hotel Marina del Sol

> **Proyecto**: `hotel-room-mcp-trazable` · **Versión**: `v0.1.3-dirty` · **Commit**: `939a380`
> **Audiencia**: arquitectos, desarrolladores, auditores e integradores
> **Fecha serial**: 20261220 · **Formato**: Marp / Slidev

---

<!-- 
title: Hotel Marina del Sol — Arquitectura Técnica
subtitle: Plataforma NFT de Reservas · v0.1.3
author: Equipo Técnico Anlu ES
date: 2026-12-20
-->

---

## 1. Portada y resumen ejecutivo

**Hotel Marina del Sol** — Plataforma NFT de Reservas

- Tokeniza cada noche de habitación como NFT ERC-721 con royalty (EIP-2981)
- Compra primaria, reventa, subastas, check-in con resguardo QR/JWS
- Back-office con MFA/TOTP, suites de mantenimiento, terminal con PIN, asistente IA
- Observabilidad con worker, monitor y MCP de solo lectura

```bash
# Despliegue vigente
/srv/dev/anlu/bin/anlu-deploy up /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

> Estado: 5/5 servicios con health `ok` · URL pública: `https://hotel.tail528be9.ts.net/hotel/`

---

## 2. Arquitectura general y stack real

```mermaid
flowchart TB
    subgraph Internet["INTERNET (HTTPS 443)"]
        H1[hotel.tail528be9.ts.net]
        H2[rpc.tail528be9.ts.net]
    end
    
    subgraph Edge["Nodo edge anlu-edge-hotel"]
        E1[/hotel → web :4300]
        E2[/api → api :4340]
        E3[/mcp → mcp :4320]
    end
    
    subgraph Compose["vm-dev-es · Docker Compose"]
        W[web · Next.js :3000 basePath=/hotel]
        K[worker :8080]
        M[mcp :8080]
        N[monitor :8080]
        A[api sidecar :8080]
    end
    
    subgraph State["vm-stateful-es · 10.20.0.0/24"]
        PG[(PostgreSQL 10.20.0.6:5432<br/>hotel_nft)]
        RD[(Redis 10.20.0.12:6379)]
        AV[(Anvil 10.20.0.11:8545<br/>chainId 31337)]
    end
    
    H1 --> E1 & E2 & E3
    E1 --> W
    E2 --> A
    E3 --> M
    W --> PG & RD & AV
    K --> PG & RD & AV
    M --> AV
    N --> K & M
```

**Stack técnico real extraído del código:**

| Capa | Tecnología | Versión |
|---|---|---|
| Monorepo | pnpm + Turborepo | pnpm 10.32.1 |
| Runtime | Node.js | ≥ 24 |
| Web | Next.js (App Router) | 15.5.x |
| Worker/MCP/Monitor | Node + tsup | — |
| Contratos | Foundry / Solidity | 0.8.24 |
| Base de datos | PostgreSQL | 17.12 |
| Cola / estado | Redis | 7.4.12 |
| Cadena | Anvil global | chainId 31337 |

---

## 3. Flujo de datos y ciclo de vida de operaciones

```mermaid
flowchart TD
    A[Alta habitación: rooms + amenities + spaces] --> B[registerRoom on-chain]
    B --> C[Fotos: room_images]
    C --> D[Publicar: TOTP + publishRoom]
    D --> E[room_mint_jobs → mint por relayer]
    E --> F[(nfts AVAILABLE)]
    F -->|buy| G[(sale_events SOLD)]
    G -->|buyResale| G
    G --> H[Reserva / check-in: markCheckedIn]
    F -->|burnExpired programado| I[(nfts BURNED)]
    H --> I
    
    subgraph Worker["worker :4310"]
        W1[Listener on-chain]
        W2[Colas BullMQ]
        W3[Anclaje / quema / retención]
    end
    
    F --> W1
    G --> W2
    I --> W3
```

**Puntos clave del ciclo:**

1. El alta crea la ficha en `DRAFT`; publicar requiere TOTP y acuña la ventana de noches
2. Cada noche es un token ERC-721 único (habitación + fecha)
3. La quema programada quema noches caducadas (máximo 50 por lote)
4. El check-in usa resguardo QR/JWS firmado por recepción

---

## 4. Modelo de datos: entidades y relaciones

```mermaid
erDiagram
    ROOM_TYPES ||--o{ ROOMS : clasifica
    ROOMS ||--o{ ROOM_AMENITY_LINKS : ofrece
    ROOM_AMENITIES ||--o{ ROOM_AMENITY_LINKS : se asigna
    ROOMS ||--o{ ROOM_SPACES : tiene
    ROOM_SPACE_TYPES ||--o{ ROOM_SPACE_TYPES : tipifica
    ROOMS ||--o{ ROOM_IMAGES : ilustra
    ROOMS ||--o{ ROOM_PUBLICATIONS : se publica
    ROOMS ||--o{ NFTs : mintea noches
    NFTs ||--o{ SALE_EVENTS : vende
    NFTs ||--o{ RESERVATIONS : reserva
```

**Dominios de la base de datos (`hotel_nft`, 61 tablas):**

| Dominio | Tablas principales |
|---|---|
| Espejo de cadena | `nfts`, `listings`, `sale_events`, `worker_checkpoints`, `on_chain_signatures` |
| Catálogo de habitaciones | `rooms`, `room_types`, `room_amenities`, `room_images`, `room_publications` |
| Reservas y estancias | `reservations`, `folios`, `additional_charges`, `checkin_contingency_logs` |
| Operación (housekeeping) | `housekeeping_shifts`, `housekeeping_assignments`, `housekeeping_inspections` |
| Mantenimiento | `maintenance_areas`, `preventive_plans`, `preventive_tasks` |
| Personal y acceso | `admin_users`, `mfa_recovery_codes`, `admin_sessions`, `operator_audit_log` |

---

## 5. Contratos y endpoints clave

### Contratos desplegados (Anvil, chainId 31337)

```solidity
// HotelNights — ERC-721/2981
address public constant HOTEL_NIGHTS = 0x12F4f5fBda81E032d2d63DABB43472f82004814a;
// Funciones: registerRoom, publishRoom, mint, buy, buyResale, burnExpired, markCheckedIn
// Roles: DEFAULT_ADMIN, MINTER, RECEPTION, PAUSER, BURNER, TREASURER, ROYALTY_ADMIN, AUCTION

// HotelOperations
address public constant HOTEL_OPERATIONS = 0x8631c3d1d45e9E2762a37F3a01570C8be8d95287;

// NightAuction
address public constant NIGHT_AUCTION = 0x5bA8198f780a6B3F56Eb24E7e6404537B245Ef9A;
```

### Endpoints públicos

| Endpoint | Servicio | Descripción |
|---|---|---|
| `GET /hotel/api/health` | web | Health check con versión |
| `GET /api/health` | api sidecar | Alias de salud pública |
| `GET /mcp/health` | mcp | Health del servidor MCP |
| `POST /mcp` | mcp | Endpoint MCP (JSON-RPC) |
| `GET /rpc.tail528be9.ts.net/health` | RPC proxy | Salud del gateway RPC |

---

## 6. Decisiones de diseño (ADRs resumidas)

| ADR | Decisión | Estado |
|---|---|---|
| ADR-04 | Autenticación: contraseña + TOTP obligatorio + JWT 15 min con rotación y blocklist | Vigente |
| ADR-06 | Roles OZ AccessControl + Ownable2Step; despliegue → Safe → revocar EOA | Vigente |
| ADR-11 | Nunca firmar transacción no verificada; el usuario firma en su wallet | Vigente |
| ADR-32 | Publicación con minteo on-chain; hot wallet con MINTER_ROLE | Vigente |
| D-04 | Sin credenciales en código; `requireSecret` falla en cerrado | Vigente |
| D-03 | Cola única de correo con reconciliación de PENDING | Vigente |

> El camino v1 (GitLab CI/CD → Cloud Run/Artifact Registry) fue retirado. El gate local es `pnpm verify`.

---

## 7. Manejo de errores y resiliencia

```typescript
// Ejemplo real: worker con fail-closed en migraciones
try {
  await runMigrations(pool);
} catch (error) {
  logger.error({ error }, "MIGRATION_FAILED");
  await closeDbPool();
  throw new Error("esquema PostgreSQL no disponible al arrancar");
}
```

| Situación | Comportamiento |
|---|---|
| Migración falla | El worker no arranca (fail-closed) |
| Redis caído | Schedulers omiten el ciclo y reintentan (degradado, no cae el worker) |
| RPC falla | Contador de fallos consecutivos; tras umbral marca `down` en `/health` |
| Email falla | Se marca `emailDegraded` pero el worker sigue operativo |
| Worker sin BURNER_ROLE | Se reporta `disabled` en `/health` y se avisa a DevOps |

---

## 8. Seguridad y control de acceso

### Autenticación

- **Back-office / recepción**: contraseña (bcrypt) + TOTP obligatorio + JWT de 15 min
- **Blocklist JWT**: tokens revocados se bloquean en Redis
- **Rate limiting**: ventana deslizante por IP + usuario (intento fallido)
- **Consumo de un solo uso**: JTI de check-in y nonce EIP-712 con `SET NX EX`

### Control de roles

| Rol | ¿Quién lo tiene? | Función |
|---|---|---|
| `DEFAULT_ADMIN_ROLE` | `admin@hotel.es` (web) + desplegador (on-chain) | Gobernanza completa |
| `MINTER_ROLE` | Desplegador (on-chain) | Registrar habitaciones, acuñar noches |
| `RECEPTION_ROLE` | Pendiente de asignar | Anclaje de check-in |
| `BURNER_ROLE` | Pendiente de asignar | Quema programada |
| `PAUSER_ROLE` | Desplegador | Pausar contrato |
| `TREASURER_ROLE` | Desplegador | Retirar fondos |

### Datos sensibles

Ninguna clave privada, token o contraseña está en el repositorio. Los secretos residen en Secret Manager de GCP (`plataforma-anlu-es`) e `anlu-deploy` los inyecta sin exponerlos.

---

## 9. Requisitos de despliegue e infraestructura

```bash
# Requisitos del entorno
Node.js ≥ 24
pnpm 10.32.1
Docker (para compose local)
Foundry (forge, cast) — solo para contratos

# Procedimiento de despliegue
/srv/dev/anlu/bin/anlu-deploy validate <ruta-proyecto>
/srv/dev/anlu/bin/anlu-deploy up <ruta-proyecto>
/srv/dev/anlu/bin/anlu-deploy status <ruta-proyecto>
```

| Recurso | Estado |
|---|---|
| vm-dev-es / vm-stateful-es | RUNNING (us-central1-a) |
| PostgreSQL hotel_nft | 10.20.0.6:5432 |
| Redis | 10.20.0.12:6379 (con auth) |
| Anvil global | 10.20.0.11:8545 |
| Nodo edge | anlu-edge-hotel (Tailscale + Funnel) |
| RPC público | rpc.tail528be9.ts.net |

> No se usa GitLab CI/CD, Cloud Run, Artifact Registry ni `docker push`.

---

## 10. Observabilidad y operación

```json
{
  "status": "ok",
  "component": "worker",
  "details": {
    "lastBlock": 4,
    "headBlock": 4,
    "lag": 0,
    "burn": { "scheduler": "enabled", "lastRun": null },
    "anchor": { "scheduler": "enabled", "lastCycle": null }
  }
}
```

| Servicio | Endpoint de salud | Estado |
|---|---|---|
| web | `http://127.0.0.1:4300/api/health` | `ok` |
| worker | `http://127.0.0.1:4310/health` | `ok` |
| mcp | `http://127.0.0.1:4320/health` | `ok` |
| monitor | `http://127.0.0.1:4330/health` | `ok` |
| api | `http://127.0.0.1:4340/health` | `ok` |

- El monitor sondea `worker` y `mcp` cada intervalo configurado
- El worker registra `lag` (bloques pendientes) y `aggregateLag`
- Señal de vida de quema (`burn.scheduler`) y anclaje (`anchor.lastCycle`) en `/health`

---

## 11. Deuda técnica

| # | Problema | Impacto | Mitigación |
|---|---|---|---|
| 1 | Hot-wallets a 0 ETH y sin roles en nuevos contratos | Bloquea operaciones on-chain | Asignar roles y fondear desde tesorería |
| 2 | Divergencia precios `planta.ts` vs `buildRoomSeed()` | Inyección inconsistente | Unificar tarifas antes de inyectar |
| 3 | Redis sin inyección de contraseña | Worker en bucle `NOAUTH` sin secreto | Soportar `admin_secret` en `platform.yaml` |
| 4 | `EMAIL_ENABLED=false`, sin VAPID | Sin correo ni push | Configurar SMTP y VAPID |
| 5 | Sin `WALLETCONNECT_PROJECT_ID` | Sin conector WalletConnect | Configurar Project ID |
| 6 | Auth key Funnel caduca a 90 días | No se crean nodos nuevos | Renovar antes de la caducidad |
| 7 | Datos de negocio en 0 | Catálogo vacío | Ejecutar inyección de datos |
| 8 | Single host Compose | Sin HA | Diseño HA para producción 24×7 |

---

## 12. Mejoras futuras y hoja de ruta

1. **Inmediato**: asignar roles y fondear hot-wallets; ejecutar `pnpm verify` antes de cada redeploy
2. **Corto plazo**: unificar precios de arranque; ejecutar inyección de datos (`planta.ts`)
3. **Medio plazo**: configurar correo SMTP, VAPID y WalletConnect; renovar auth key de Funnel
4. **Largo plazo**: arquitectura HA, multisig Gnosis Safe para `DEFAULT_ADMIN_ROLE`, despliegue 24×7 en producción

---

**Fin de la presentación técnica.** Renderizar con: `marp PresentacionTecnica_20261220.md --pdf --html`
