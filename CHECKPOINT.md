## Primary Request and Intent
- User: "sin inyección de datos (virgen)" → plataforma funcional desde 0 con BD y contratos limpios para pruebas finales de funcionalidad y operación
- Último ciclo completado: push a github + entrega de prototipos visuales + evidencias archify + pruebas de verificación
- Despliegue vigente: **Anlu ES** (`anlu-deploy`, `vm-stateful-es`), NO Cloud Run/Artifact Registry (ruta v1 retirada; ver README.md)

## Key Technical Concepts
- Rama activa: `Hotel-DSH-GCP-v4` (HEAD `96b6902`); `main`/`origin` ya al día; `github` sincronizado tras `git push github Hotel-DSH-GCP-v4`
- Monorepo: pnpm + turbo; packages: `contracts` (Foundry/Solidity), `shared` (TypeScript/tsup), `apps/web` (Next.js 14), `apps/worker` (tsup, HTTP health server), `apps/mcp`, `apps/monitor`
- Chain: Anvil global (`chainId 31337`); contratos: `HotelNights` (ERC-721), `HotelOperations` (EIP-712), `NightAuction`
- DB: PostgreSQL 16/18 (`hotel_nft`), Redis; virgin state (0 nfts, 0 sale_events, 0 rooms; 2 admin_users, 16 mfa_recovery_codes conservados)
- Infra: Anlu ES staging sobre `vm-stateful-es`; Tailscale+Funnel `https://hotel.tail528be9.ts.net/hotel/`; API `/hotel/api/`; MCP `/hotel/mcp`
- Registro de despliegues: `RepoTecnico/BaseOperaciones/bitacora_despliegue.md`

## Files and Code
- `packages/shared/deployments/31337.json`: deployment registry (HotelNights, HotelOperations direcciones)
- `apps/web/src/lib/wallet-connectors.ts`: **H-1 fix** — `DECLARED_IDS` `"coinbaseWallet"` → `"coinbaseWalletSDK"`; `visibleWalletConnectors` filtra correctamente
- `apps/worker/src/config.ts`: **PORT fix** — `resolveWorkerPort()` lee `process.env.PORT` (Cloud Run/anlu inyecta 8080) con fallback `WORKER_PORT` (8787)
- Commit `6db9026`: fix(publicacion) bulk/publish acepta firmas por habitación (`signatures`)
- Commit `96b6902`: feat — prototipos visuales Bootstrap 5.3 (`RepoTecnico/visual/`) + evidencias archify (`.archify/`) + `archify-tool/`

## Errors and Fixes
- **H-1 resolved**: `visibleWalletConnectors` muestra solo `wallet-option-injected` sin carteras EIP-6963. 14/14 tests passing.
- **Worker PORT fix**: `resolveWorkerPort()` lee `process.env.PORT` primero; fallback `WORKER_PORT` 8787.
- E2E REQ-WALLET-03: wallet chooser extra options (stale bundle); primeros 7/8 pasos pasan, paso 8 `wallet-connected` por depurar aparte.
- Anvil: deployer funded via `anvil_setBalance` a 100,000 ETH.
- Next.js stale cache: múltiples purges de `.next` requeridas.

## Pending Jobs
- Ejecutar batería E2E contra Anvil global (requiere forge/Foundry no disponible en este entorno)
- Desplegar/verificar en entorno final si el usuario lo solicita

## Current Work
- Push a github completado: commits `93eece1..ee5b56a` (rama `Hotel-DSH-GCP-v4`)
- Commit `96b6902`: entregas visuales + archify (41 archivos)
- Database: virgin state conservada
- Git: todo commiteado y pushed; sin archivos sin trackear relevantes

## Next Step
- Ninguna acción de despliegue pendiente: despliegue #7 (bitácora) reporta 5/5 health OK en `vm-stateful-es`
- Si se requiere, ejecutar E2E contra Anvil global (necesita forge instalado)

## Critical Context
- Despliegue #7: 2026-12-23, commit `6db9026`, 5/5 health OK; web y `/hotel/api/health` responden 200 (evidencia: `/srv/dev/anlu/state/hotel.json`)
- URL pública: `https://hotel.tail528be9.ts.net/hotel/`; API `https://hotel.tail528be9.ts.net/api/`; MCP `https://hotel.tail528be9.ts.net/mcp`
- Anvil global RPC: `https://vm-blockchain.tailb951ba.ts.net`
- pnpm verify: lint OK (0 errores, solo warnings en scripts/test), typecheck OK (0 errores en 7 paquetes)
- pnpm visual:test: **163/163 OK, 0 fallos** (Playwright PC/Tablet/Teléfono, 3 layouts)
- tests de contratos (`forge test`): no ejecutables en este entorno (forge no instalado) — límite de entorno, no de código
- E2E approval: extension-chrome ✓, desktop ✓
