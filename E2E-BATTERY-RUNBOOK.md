# Runbook — Batería de Pruebas End-to-End (E2E)

Hotel Marina del Sol — Plataforma NFT de Reservas
Generado: 2026-12-20 (post-redespliegue local, Anvil chainId 31337)

---

## 1. Propósito

Ejecutar, de forma ordenada y consolidada, todos los scripts E2E reales del proyecto contra **Anvil local** (`127.0.0.1:8545`, chainId `31337`) con contratos recién desplegados y base de datos limpia. Cada script firma y envía transacciones reales, escribe evidencia en `RepoTecnico/evidencias/` y termina con código de salida ≠ 0 si cualquier aserción falla.

## 2. Scripts incluidos (orden de ejecución)

| ID | Script | Hito | Qué verifica |
|----|--------|------|--------------|
| E2E-M4 | `packages/contracts/scripts/e2e/m4-buy-resale.ts` | D-07 | Compra primaria + reventa con royalty, calldata verificado byte a byte, `claim()` del vendedor |
| E2E-F2 | `packages/contracts/scripts/e2e/f2-operations.ts` | F2 | Operaciones firmadas EIP-712: relayer ≠ firmante, consumo de nonce, separación de funciones |
| E2E-M5 | `packages/contracts/scripts/e2e/m5-checkin.ts` | M5 | Check-in con resguardo JWS, `consumeOnce` en Redis, `markCheckedIn` on-chain, anti-replay |
| E2E-M6 | `packages/contracts/scripts/e2e/m6-automations.ts` | M6 | Quemador de noches expiradas, eventos on-chain, notificaciones, colas |
| E2E-M7 | `packages/contracts/scripts/e2e/m7-dashboard.ts` | M7 | Métricas del dashboard, agregados de ventas, royalties |
| E2E-F8 | `packages/contracts/scripts/e2e/f8-mint-window.ts` | F8 | Barrido global multi-habitación de ventanas de acuñación |

## 3. Precondiciones

Antes de ejecutar la batería, verificar:

1. **Anvil levantado** en `127.0.0.1:8545`, chainId `31337`:
   ```bash
   anvil --host 127.0.0.1 --port 8545 --chain-id 31337 --block-time 1
   ```

2. **Contratos desplegados** (ver `packages/shared/deployments/31337.json`):
   - `HotelNights`: `0x5fbdb2315678afecb367f032d93f642f64180aa3`
   - `HotelOperations`: `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853`
   - `NightAuction`: `0x2279b7a0a67db372996a5fab50d91eaa73d2ebe6`

3. **PostgreSQL** en `127.0.0.1:5432`, base `hotel_nft_dev`, migraciones ejecutadas.

4. **Redis** en `127.0.0.1:6379/0`.

5. **`.env`** con las variables actualizadas (ver §4).

## 4. Variables de entorno clave (`.env`)

| Variable | Valor (despliegue local actual) |
|----------|---------------------------------|
| `RPC_URL` | `http://127.0.0.1:8545` |
| `CONTRACT_ADDRESS` | `0x5fbdb2315678afecb367f032d93f642f64180aa3` |
| `DEPLOYER_PRIVATE_KEY` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` (Anvil cuenta #0) |
| `MINTER_RELAYER_PRIVATE_KEY` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| `RECEPTION_WALLET_PRIVATE_KEY` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| `BURNER_WALLET_PRIVATE_KEY` | `0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc` (Anvil cuenta #2) |
| `HOTEL_OPERATIONS_CONTRACT_ADDRESS` | `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853` |
| `DATABASE_URL` | `postgresql://hotel_admin:hotel_secret_2026@127.0.0.1:5432/hotel_nft_dev` |
| `REDIS_URL` | `redis://127.0.0.1:6379/0` |

> **Importante:** Los scripts E2E asumen una configuración de roles específica en los contratos. En un despliegue virgen con `Deploy.s.sol` (sin `HEAD_MAINTENANCE_ADDRESS` ni gobernanza transferida), algunos tests (M4, F2, M5) pueden fallar por aserciones de rol que no coinciden con el despliegue actual. Esto es una cuestión de configuración de entorno, no un defecto del contrato.

## 5. Cómo ejecutar

Desde la raíz del monorepo:

```bash
# Opción A: script directo
npx tsx scripts/e2e/run-battery.ts

# Opción Vía pnpm (package.json de @hotel/contracts)
pnpm --filter @hotel/contracts e2e:battery
```

La batería verifica precondiciones automáticamente antes de arrancar. Si alguna falla, se aborta con código de salida 1 y enumera lo que falta.

## 6. Salida

- **Consola**: resumen por prueba (OK / FALLO / SALTADO) con duración.
- **Informe consolidado**: `RepoTecnico/evidencias/e2e-battery-informe.json`
- **Evidencias individuales**: cada script escribe su propio JSON en `RepoTecnico/evidencias/` (p. ej. `f8-mint-window-sweep.json`, `m4-e2e-anvil.json`).

## 7. Códigos de salida

| Código | Significado |
|--------|-------------|
| 0 | Todas las pruebas OK o saltadas |
| 1 | Al menos una prueba falló o precondiciones no cumplidas |

## 8. Resultado de la primera corrida (2026-12-20)

| ID | Estado | Duración | Observación |
|----|--------|----------|-------------|
| E2E-M4 | FALLO | ~203 s | Aserción de gobernanza: deployer sigue siendo admin (no se hizo handover en despliegue virgen) |
| E2E-F2 | FALLO | ~3 s | `HEAD_MAINTENANCE_ROLE` no otorgado en despliegue virgen (faltó `HEAD_MAINTENANCE_ADDRESS`) |
| E2E-M5 | FALLO | ~2 s | Recepción tiene DEFAULT_ADMIN_ROLE en despliegue virgen (se espera separación de funciones) |
| E2E-M6 | FALLO | ~2 s | `BURNER_WALLET_PRIVATE_KEY` faltante (ya corregido en `.env`) |
| E2E-M7 | FALLO | ~64 s | Noche quemada residual en cadena de corrida previa |
| E2E-F8 | **OK** | ~152 s | Barrido de ventanas de acuñación completado |

**Resumen:** 1/6 OK, 5/6 FALLO (todos por configuración de entorno/roles, no por defecto de contrato).

## 9. Próximos pasos

1. Desplegar `HotelOperations` con `HEAD_MAINTENANCE_ADDRESS` configurado para que E2E-F2 pase.
2. Configurar `RECEPTION_ADDRESS` distinto del deployer para que E2E-M5 pase (separación de funciones).
3. Transferir gobernanza (renunciar `DEFAULT_ADMIN_ROLE` del deployer) para que E2E-M4 pase.
4. Limpiar estado de Anvil (`anvil` reiniciado) entre corridas para evitar residuos (E2E-M7).
5. Re-ejecutar la batería tras ajustes y verificar 6/6 OK.

---

**Credenciales de admin:** ver `CREDENCIALES_ADMIN_Y_ANVIL.txt` en la raíz del repositorio.
**Cuentas Anvil:** ver `CREDENCIALES_ADMIN_Y_ANVIL.txt` (§4).
