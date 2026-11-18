# Estado de ejecución (estado viviente) — Batería de pruebas de cartera

> **Corrida COMPLETADA**: 2026-11-18 17:36 (UTC-4) · **1009/1009 ejecuciones** (0 NOT_RUN).
> Regla del contrato: dependencia faltante = `BLOCKED` (no FAIL); los estados históricos no se borran.
> Registro vivo: `05_resultados/resultados.ndjson` · parciales de depuración: `resultados.parcal-1..6.ndjson`.

## Totales finales

| Estado | Valor |
|---|---:|
| PASS | 0 |
| FAIL | 34 |
| BLOCKED | 960 |
| N/A | 15 |
| NOT_RUN | 0 |
| **Total** | **1009** |

## Por plataforma × cartera

| Plataforma × Cartera | PASS | FAIL | BLOCKED | N/A |
|---|---:|---:|---:|---:|
| android × metamask-movil | 0 | 0 | 4 | 0 |
| android × phantom-movil | 0 | 0 | 4 | 0 |
| android × rabby-movil | 0 | 0 | 4 | 0 |
| android × trust-movil | 0 | 0 | 4 | 0 |
| android × walletconnect | 0 | 0 | 5 | 0 |
| desktop × burner-hot-server-side | 0 | 0 | 0 | 1 |
| desktop × escritorio-o-headless | 0 | 0 | 3 | 0 |
| desktop × injected-headless | 0 | 1 | 0 | 0 |
| desktop × metamask | 0 | 0 | 126 | 0 |
| desktop × ninguna | 0 | 0 | 3 | 0 |
| desktop × phantom | 0 | 5 | 43 | 0 |
| desktop × phantom-movil | 0 | 0 | 3 | 0 |
| desktop × proyecto-dapp | 0 | 6 | 151 | 0 |
| desktop × rabby | 0 | 0 | 96 | 0 |
| desktop × rabby-movil | 0 | 0 | 3 | 0 |
| desktop × recepcion-hot-server-side | 0 | 0 | 0 | 4 |
| desktop × relayer-admin | 0 | 0 | 0 | 1 |
| desktop × relayer-server-side | 0 | 0 | 0 | 7 |
| desktop × trust | 0 | 5 | 43 | 0 |
| desktop × trust-movil | 0 | 0 | 3 | 0 |
| desktop × walletconnect | 0 | 0 | 8 | 0 |
| extension-chrome × injected-headless | 0 | 1 | 0 | 0 |
| extension-chrome × metamask | 0 | 0 | 126 | 0 |
| extension-chrome × ninguna | 0 | 0 | 3 | 0 |
| extension-chrome × phantom | 0 | 5 | 47 | 0 |
| extension-chrome × phantom-movil | 0 | 0 | 3 | 0 |
| extension-chrome × proyecto-dapp | 0 | 6 | 116 | 0 |
| extension-chrome × rabby | 0 | 0 | 101 | 0 |
| extension-chrome × rabby-movil | 0 | 0 | 3 | 0 |
| extension-chrome × relayer-admin | 0 | 0 | 0 | 1 |
| extension-chrome × relayer-server-side | 0 | 0 | 0 | 1 |
| extension-chrome × trust | 0 | 5 | 47 | 0 |
| extension-chrome × trust-movil | 0 | 0 | 3 | 0 |
| extension-chrome × walletconnect | 0 | 0 | 8 | 0 |

## Casos FAIL (34 ejecuciones) — todos por H-1

- `REQ-WALLET-03_E1`
- `REQ-WALLET-04_E1`
- `REQ-WALLET-04_E2`
- `REQ-WALLET-04_E3`
- `REQ-WALLET-04_E4`
- `REQ-WALLET-04_E5`

## Historial de corridas

| Corrida | Fichero | Resultado |
|---|---|---|
| 1–6 (parciales) | `resultados.parcal-1..6.ndjson` | depuración del runner (4 defectos corregidos + reuso de navegador) — NO cuentan |
| 7 (final) | `resultados.ndjson` | **1009/1009** · 34 FAIL (H-1) · 960 BLOCKED · 15 N/A |
