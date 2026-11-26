## Primary Request and Intent
- User chose: "sin inyección de datos (virgen)" → deploy handlers FASE 4, fix H-1 bug, push to main, deploy to GCP Cloud Run
- Latest explicit request: `/push tambien en main y despliegue en gcp` — ✅ push a main completado (commit `610f835`), build `v4-txblv-16` SUCCESS, build `v4-txblv-17` con fix PORT SUCCESS
- Goal: plataforma funcional desde 0 con BD y contratos limpios para pruebas finales de funcionalidad y operación

## Key Technical Concepts
- Monorepo: pnpm + turbo; packages: `contracts` (Foundry/Solidity), `shared` (TypeScript/tsup), `apps/web` (Next.js 14), `apps/worker` (tsup, HTTP health server), `apps/mcp`, `apps/monitor`
- Chain: Anvil global on GCP Cloud Run (`vm-blockchain.tailb951ba.ts.net`, chainId 31337)
- Contracts: `HotelNights` (ERC-721), `HotelOperations` (EIP-712), `NightAuction`
- DB: PostgreSQL 16/18 (`hotel_nft`), Redis; virgin state (0 nfts, 0 sale_events, 0 rooms)
- Infra: GCP Cloud Build, Artifact Registry (`europe-west1-docker.pkg.dev/plataforma-txbarlovento/hotel-mcp`), Cloud Run, Cloud SQL, Secret Manager
- Testing: Gherkin E2E, Playwright + Chromium, viem EIP-1193 bridge
- Image tags: `v4-txblv-15` (web live), `v4-txblv-16` (all 4 built), `v4-txblv-17` (all 4 built with PORT fix)
- GCP project: `plataforma-txbarlovento` (173076294289), region `europe-west1`

## Files and Code
- `packages/shared/deployments/31337.json`: deployment registry — HotelNights at `0x5fbdb2315678afecb367f032d93f642f64180aa3`, HotelOperations at `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853`
- `apps/web/src/lib/wallet-connectors.ts`: **H-1 fix** — changed `DECLARED_IDS` from `"coinbaseWallet"` to `"coinbaseWalletSDK"` so `visibleWalletConnectors` filters correctly. 14/14 tests passing.
- `apps/worker/src/config.ts`: **PORT fix** — added `resolveWorkerPort()` que lee `process.env.PORT` (inyectado por Cloud Run = 8080) con fallback a `WORKER_PORT` (default 8787)
- `Dockerfile`: `--build-arg APP=<web|worker|mcp|monitor>`; CMD `pnpm --filter @hotel/${APP} start`
- Commit `610f835`: "chore: checkpoint despliegue completo + fix H-1 + contratos limpios" — pushed to main
- Build results: `v4-txblv-16` all 4 SUCCESS; `v4-txblv-17` all 4 SUCCESS (con fix PORT)
- Web live: `https://hotel-mcp-web-szrmcf2hja-ew.a.run.app` (production, H-1 corrected, HTTP 200)

## Errors and Fixes
- **H-1 resolved**: `visibleWalletConnectors` ahora muestra solo `wallet-option-injected` cuando no hay carteras EIP-6963 descubiertas. 14/14 tests passing.
- **Worker Cloud Run failure (v4-txblv-16)**: container failed to listen on PORT=8080; root cause: `config.ts` usaba `WORKER_PORT` (default 8787) pero Cloud Run inyecta `PORT=8080`
- **Fix aplicado en v4-txblv-17**: `apps/worker/src/config.ts` → `resolveWorkerPort()` lee `process.env.PORT` primero
- E2E REQ-WALLET-03: wallet chooser shows extra options (stale bundle issue); first 7/8 steps pass, step 8 `wallet-connected` needs separate debugging
- Anvil: deployer funded via `anvil_setBalance` to 100,000 ETH
- Next.js stale cache: multiple `.next` purges needed

## Pending Jobs
- Desplegar `v4-txblv-17` en Cloud Run (worker + web + mcp + monitor) y verificar que worker escucha en PORT=8080
- Verificar H-1 fix en bundle de producción web
- Ejecutar batería E2E contra Anvil global

## Current Work
- Push a main completado (commit `610f835`)
- Build `v4-txblv-16` completado (todas SUCCESS)
- Fix PORT aplicado en `apps/worker/src/config.ts`
- Build `v4-txblv-17` completado (todas SUCCESS)
- Deploy `v4-txblv-17` falló en worker: "failed to start and listen on the port defined provided by the PORT=8080 environment variable"
- Database: virgin state conserved (0 nfts, 0 sale_events, 0 rooms; 2 admin_users, 16 mfa_recovery_codes conserved)
- Git: 5 files committed and pushed; test artifacts excluded
- E2E approval: extension-chrome ✓, desktop ✓

## Next Step
- Revisar logs del worker en Cloud Run (URL en error) para diagnosticar por qué no escucha en 0.0.0.0:8080
- Posibles causas: crash antes de `server.listen()`, host incorrecto, timeout de salud, variable `PORT` no disponible al evaluar módulo
- Redesplegar tras corrección

## Critical Context
- GCP project: `plataforma-txbarlovento` (173076294289), region `europe-west1`
- Anvil global RPC: `https://vm-blockchain.tailb951ba.ts.net` (also `https://mcc-foundry-anvil-slzlptbcla-ew.a.run.app`)
- Image tags: `v4-txblv-15` (web live), `v4-txblv-16` (built), `v4-txblv-17` (built con fix PORT)
- Worker entrypoint: `pnpm --filter @hotel/worker start` → `node dist/main.js`; necesita leer `PORT` env (Cloud Run inyecta PORT=8080)
- Database: virgin state conserved (0 nfts, 0 sale_events, 0 rooms)
- E2E approval: extension-chrome ✓, desktop ✓
- Push to main: ✅ completado (commit `610f835`, push a `gitlab.com/anlucorporations/hotel-room-mcp-trazable.git`)