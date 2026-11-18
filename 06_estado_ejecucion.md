# Estado de ejecución (estado viviente) — Batería de pruebas de cartera

> Última actualización: **2026-11-18 12:05 (UTC-4)** · la corrida **sigue en curso**.
> Regla del contrato: los escenarios no corridos se marcan `NOT_RUN` y **nunca se borran**;
> dependencia faltante = `BLOCKED` (no FAIL).
> Total planificado: **1009** ejecuciones · 518 ejecutables · 476 BLOCKED por dependencias declaradas · 15 N/A por diseño.

## Contadores por plataforma × cartera (a corte)

| Plataforma × Cartera | PASS | FAIL | BLOCKED | N/A |
|---|---:|---:|---:|---:|
| desktop × injected-headless | 0 | 1 | 0 | 0 |
| desktop × metamask | 0 | 0 | 2 | 0 |
| desktop × phantom | 0 | 1 | 0 | 0 |
| desktop × proyecto-dapp | 0 | 2 | 0 | 0 |
| desktop × rabby | 0 | 0 | 2 | 0 |
| desktop × trust | 0 | 2 | 0 | 0 |
| extension-chrome × injected-headless | 0 | 1 | 0 | 0 |
| extension-chrome × metamask | 0 | 0 | 6 | 0 |
| extension-chrome × phantom | 0 | 1 | 4 | 0 |
| extension-chrome × proyecto-dapp | 0 | 2 | 0 | 0 |
| extension-chrome × rabby | 0 | 0 | 6 | 0 |
| extension-chrome × trust | 0 | 2 | 4 | 0 |

## Totales

| Estado | Valor |
|---|---:|
| PASS | 0 |
| FAIL | 12 |
| BLOCKED | 24 |
| N/A | 0 |
| NOT_RUN (aún en cola) | 973 |
| Ejecuciones registradas | 36 |

## Casos FAIL (a corte) — todos por el hallazgo H-1

- `REQ-WALLET-03_E1` (proyecto-dapp/desktop) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-03_E1` (proyecto-dapp/extension-chrome) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-03_E1` (injected-headless/desktop) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-03_E1` (injected-headless/extension-chrome) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-04_E1` (trust/extension-chrome) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-04_E1` (trust/desktop) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-04_E1` (phantom/extension-chrome) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-04_E1` (phantom/desktop) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-04_E1` (proyecto-dapp/extension-chrome) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-04_E1` (proyecto-dapp/desktop) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-04_E2` (trust/extension-chrome) — la opción de cartera inyectada no se ofrece en el chooser
- `REQ-WALLET-04_E2` (trust/desktop) — la opción de cartera inyectada no se ofrece en el chooser

## Historial de corridas

| Corrida | Fichero | Nota |
|---|---|---|
| 1–6 (parciales) | `resultados.parcal-1..6.ndjson` | depuración del runner (4 defectos corregidos: `CSS.escape`, handlers de indagación EIP-6963, inyección para la cartera del proyecto, cuentas operativas del entorno) — NO cuentan para el estado |
| 7 (vigente) | `resultados.ndjson` | corrida completa autorizada 2026-11-18, en curso |
