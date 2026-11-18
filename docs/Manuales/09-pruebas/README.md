# 09 · Pruebas: todas las pruebas del sistema (versión fácil)

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/09-pruebas/README.md`](../../../RepoTecnico/Manuales/09-pruebas/README.md).
> **Idea central del proyecto**: si alguien dice «esto funciona», tiene que mostrar **cómo se
> midió** y **dónde queda guardado el resultado** (esa es la regla ADR-23 del sistema).

## Empezar en 5 minutos

Si solo quieres saber «¿está el sistema bien probado?», la respuesta corta a fecha 2026-11-18
(release `v4-txblv-9`) es esta:

1. **Pruebas del web**: 1254 pruebas automáticas, todas en verde.
2. **Pruebas de punta a punta con la cadena real**: 5 guiones (M4–M7 y F8) que comprueban comprar,
   revender, hacer check-in, quemar noches caducadas y calcular el panel de cifras. Todos pasan.
3. **Accesibilidad**: se revisan unas 50 páginas de la web (incluidas 13 nuevas del back-office)
   sin fallos graves.
4. **Batería de cartera** (lo NUEVO): 1009 comprobaciones de cómo la web conecta con carteras de
   fuera (MetaMask, Rabby, Trust, Phantom…). Corrida completa: **1 problema real detectado en la
   web** (la opción de conectar ciertas carteras no aparece) y el resto **pendiente de
   herramientas**, no de la plataforma. Detalle: [02 · Corrida y hallazgos](02-corrida-hallazgos.md).

## Qué suites hay y para quién es cada una

| Prueba | Dónde vive | Qué demuestra | Para quién |
|---|---|---|---|
| **E2E on-chain** (M4, M5, M6, M7, F8) | `packages/contracts/scripts/e2e/` | Comprar, revender, check-in, automatismos y acuñación — con firmas de verdad | Ingeniería, auditoría |
| **Prueba de carga** | `scripts/load-tests/` | Que el sistema contesta rápido (objetivo: menos de medio segundo) y sin errores | Ingeniería |
| **Recuperación ante desastres** | `scripts/dr/` | Copiar la base de datos y restaurarla funciona de verdad | Operación |
| **Accesibilidad** | `apps/web/e2e/a11y.spec.ts` | Las páginas se pueden usar sin barreras graves | Producto, soporte |
| **Batería de pruebas de cartera** | [`RepoPrueba/`](../../../RepoPrueba) | Que la web funciona con las carteras del mercado, **desde un navegador de verdad** | QA Web3, ingeniería |

Las cuatro primeras están explicadas paso a paso en
[03 · E2E y verificación](../03-operacion/02-e2e-y-verificacion.md).
La batería de cartera es la **quinta suite**, nueva en esta entrega, y tiene su propia carpeta:

| Documento | Qué contiene |
|---|---|
| [01 · Batería de cartera](01-bateria-cartera.md) | Qué es la batería, qué se probó exactamente, cómo está montada y sus reglas de seguridad |
| [02 · Corrida y hallazgos](02-corrida-hallazgos.md) | Qué pasó en la corrida del 2026-11-18 (1009/1009), qué significa cada resultado y el hallazgo abierto de la plataforma |

![Mapa de las suites de pruebas](../../imagenes/doc-pruebas-cartera.svg)
<!-- GENERAR_IMAGEN: doc-pruebas-cartera.svg -->
```mermaid
flowchart TD
  A[¿Qué se quiere demostrar?] --> B{¿Es una prueba del sistema<br/>o de la web con carteras?}
  B -- Sistema --> C[E2E on-chain · carga ·<br/>recuperación · accesibilidad]
  B -- Carteras --> D[Batería de RepoPrueba:<br/>1009 comprobaciones]
  C --> E[Evidencia en<br/>RepoTecnico/evidencias/]
  D --> F[Evidencia en RepoPrueba:<br/>1 captura + 1 línea por caso]
  E --> G[Manuales: 03 · E2E y verificación]
  F --> H[Manuales: 09 · Pruebas]
  D -- detecta problema --> I[Informe de anomalías:<br/>severidad + recomendación]
```

## Reglas que protegen la cadena (importantísimas)

La cadena de pruebas es **la misma que usa la plataforma en producción**. Por eso la batería tiene
reglas duras (explicadas sin jerga en
[01 · Batería de cartera](01-bateria-cartera.md)):

1. **Nunca se borra la cadena** (prohibido `anvil_reset`): solo se puede tomar una "foto" del
   estado y volver a ella, y recargar ETH de prueba en cuentas cuando hace falta.
2. **Sin permiso, no corre.** Un responsable tiene que marcar la casilla "Autorizo ejecutar" en el
   plan maestro. Sin casilla, el programa de pruebas se niega a arrancar.
3. **Cada prueba deja prueba escrita**: una captura de pantalla y una línea de registro.
4. **Nada se disfraza**: si falta una herramienta, el resultado es "BLOCKED" (bloqueado) y se
   explica por qué; nunca se cuenta como fallo del sistema.

## Fuentes vivas (fuera de los manuales)

- [`RepoPrueba/00_PLAN_MAESTRO.md`](../../../RepoPrueba/00_PLAN_MAESTRO.md) — plan de ejecución con
  las casillas de autorización y los resultados vivos.
- [`05_informe_anomalias.md`](../../../05_informe_anomalias.md) (raíz del repo) — informe no
  técnico de lo que salió raro en la corrida.
- [`06_estado_ejecucion.md`](../../../06_estado_ejecucion.md) (raíz del repo) — estado de la
  ejecución, siempre al día.
- [`RepoPrueba/05_resultados/resultados.ndjson`](../../../RepoPrueba/05_resultados/resultados.ndjson)
  — una línea por ejecución (los ficheros `resultados.parcal-*.ndjson` son de depuración y **no
  cuentan**).

---

*Volver a [Manuales](../README.md) · Pruebas heredadas:
[03 · E2E y verificación](../03-operacion/02-e2e-y-verificacion.md) ·
Síntesis de la entrega: [`docs/INFORME-ENTREGA.md`](../../../docs/INFORME-ENTREGA.md)*
