# 09 · Pruebas — índice del tema

> **Regla del proyecto**: ninguna afirmación de calidad sin instrumento ni artefacto (ADR-23).
> Este tema reúne TODAS las suites de pruebas del sistema, quién las usa y dónde vive su evidencia.
> **Estado a 2026-11-18 (release `v4-txblv-9`)**: 1254 tests web en verde · 5 guiones E2E on-chain
> (M4–M7 y F8) · a11y ampliada (~50 rutas) · **batería de cartera de `RepoPrueba/` corrida completa
> (1009/1009)** con su informe de anomalías.

## Qué suites hay y para quién es cada una

| Suite | Dónde está | Qué demuestra | Evidencia | Para quién |
|---|---|---|---|---|
| **E2E on-chain (M4, M5, M6, M7, F8)** | `packages/contracts/scripts/e2e/` | Compra/reventa, check-in anclado, automatismos con viaje en el tiempo, dashboard, barrido de acuñación — con firmas reales | [`RepoTecnico/evidencias/`](../../evidencias) | Ingeniería, auditoría |
| **Prueba de carga** | `scripts/load-tests/` | SLA `p95 < 500 ms` y error `< 1 %` con contenido validado | `evidencias/load-test.json` | Ingeniería, dirección técnica |
| **Recuperación ante desastre** | `scripts/dr/` | `pg_dump` + restauración real comparada tabla a tabla | `evidencias/dr-verify.json` | Operación, responsable técnico |
| **Accesibilidad (axe + Playwright)** | `apps/web/e2e/a11y.spec.ts` | Sin violaciones critical/serious en ~50 rutas (incl. 13 admin de `v4-txblv-8`) | salida de Playwright | Ingeniería, producto |
| **Batería de pruebas de cartera** | [`RepoPrueba/`](../../../RepoPrueba) | 44 REQ-WALLET de interacción con carteras (MetaMask/Rabby/Trust/Phantom/WalletConnect/cartera del proyecto) contra la dApp real | `05_resultados/resultados.ndjson` + `capturas/` | QA Web3, ingeniería, responsable |

Las cuatro primeras están documentadas en [03 · Operación — E2E y verificación](../03-operacion/02-e2e-y-verificacion.md).
La batería de cartera es la **quinta suite**, nueva en esta entrega, y es la única que prueba la
dApp *desde el navegador* con carteras del mercado; tiene tema propio:

| Documento | Contenido |
|---|---|
| [01 · Batería de cartera](01-bateria-cartera.md) | Estructura completa de `RepoPrueba/`: fases 0–5, los 44 REQ-WALLET con su oráculo, las 12 `.feature` y la trazabilidad 44/44, el runner con puerta de aprobación y cartera EIP-1193 inyectable (viem), la matriz plataformas × carteras con `@modo:real/simulada` y N/A, capturas PNG obligatorias y NDJSON |
| [02 · Corrida y hallazgos](02-corrida-hallazgos.md) | La corrida final 2026-11-18 (1009/1009: 34 FAIL por H-1, 960 BLOCKED declarados, 15 N/A, 0 NOT_RUN), el hallazgo H-1 con ruta:línea y recomendación, H-2 (dependencias) y H-3 (límites del runner), los defectos del runner corregidos durante la corrida y cómo re-ejecutar |

## Fuentes vivientes de la batería (fuera de los manuales)

- [`RepoPrueba/00_PLAN_MAESTRO.md`](../../../RepoPrueba/00_PLAN_MAESTRO.md) — plan de FASE 4 con la
  **puerta de aprobación bloqueante** de FASE 5 (§6) y los resultados vivientes (§7).
- [`05_informe_anomalias.md`](../../../05_informe_anomalias.md) (raíz del repo) — informe no técnico
  de anomalías de la corrida (H-1/H-2/H-3).
- [`06_estado_ejecucion.md`](../../../06_estado_ejecucion.md) (raíz del repo) — estado viviente de
  la ejecución (totales y tabla plataforma × cartera; los históricos no se borran).
- [`05_resultados/resultados.ndjson`](../../../RepoPrueba/05_resultados/resultados.ndjson) — una
  línea por ejecución (los `resultados.parcal-*.ndjson` son depuración y NO cuentan).

## Reglas duras de la batería (resumen)

1. **El nodo Anvil global es compartido con producción**: **prohibido `anvil_reset`**; solo
   snapshots (`anvil_snapshot`/`anvil_revert`) y `anvil_setBalance`. Ver
   [01 · Batería](01-bateria-cartera.md) § Reglas duras.
2. Dependencia faltante ⇒ **BLOCKED** (nunca FAIL); paso sin handler ⇒ BLOCKED con el paso literal
   en el `detalle`; lo server-side por diseño ⇒ N/A.
3. **Captura PNG obligatoria por escenario** en `RepoPrueba/capturas/` y una línea NDJSON por
   ejecución.
4. Sin casilla `[x] Autorizo ejecutar` marcada en el plan maestro, el runner **se niega a ejecutar**
   (salida 3); solo `--dry-run` es válido sin aprobación.

---

*Volver a [Manuales](../README.md) · Suites heredadas: [03 · E2E y verificación](../03-operacion/02-e2e-y-verificacion.md)*
