# 09 · Pruebas — 01 · Qué es la batería de pruebas de cartera

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/09-pruebas/01-bateria-cartera.md`](../../../RepoTecnico/Manuales/09-pruebas/01-bateria-cartera.md).
> **Qué es**: un conjunto de pruebas que abre **la web del hotel en un navegador de verdad** y
> comprueba que funciona con **carteras digitales de fuera** (MetaMask, Rabby, Trust, Phantom,
> WalletConnect y la cartera interna del proyecto). Vive en
> [`RepoPrueba/`](../../../RepoPrueba), en la raíz del proyecto.
> **Fecha de referencia**: 2026-11-18. Lo que se cita fue verificado leyendo el código y los
> artefactos; lo no confirmable va marcado *pendiente de confirmar*.

## Empezar en 5 minutos

1. La batería prueba **la web real de producción** (`v4-txblv-9`) contra **la cadena real de
   pruebas** (Anvil 31337).
2. Comprueba **44 requisitos** con nombre propio (los `REQ-WALLET`), escritos en un formato
   que cualquiera puede leer (Gherkin: "Dado… cuando… entonces…").
3. Esos 44 requisitos se convierten en **182 casos concretos** repartidos en **12 ficheros de
   escenarios**.
4. Un programa (el **runner**) los ejecuta uno a uno con un navegador y guarda **una captura de
   pantalla y una línea de registro por caso**.
5. Resultado de la última corrida: ver
   [02 · Corrida y hallazgos](02-corrida-hallazgos.md).

## Las 5 fases, contadas fácil

| Fase | Qué se hizo | Dónde está |
|---|---|---|
| **FASE 0** — análisis | Estudiar el sistema: qué es, qué contratos hay, quién usa qué | [`RepoPrueba/01_analisis_proyecto.md`](../../../RepoPrueba/01_analisis_proyecto.md) |
| **FASE 1** — requisitos | Escribir los **44 requisitos** con su "oráculo" (ver abajo) | [`RepoPrueba/02_requisitos_ears.md`](../../../RepoPrueba/02_requisitos_ears.md) |
| **FASE 2/3** — escenarios + runner | Los 12 ficheros de escenarios y el programa que los ejecuta | [`RepoPrueba/03_features/`](../../../RepoPrueba/03_features) · [`RepoPrueba/04_script_automatizacion/`](../../../RepoPrueba/04_script_automatizacion) |
| **FASE 4** — plan maestro | El plan de ejecución con **casillas de autorización** | [`RepoPrueba/00_PLAN_MAESTRO.md`](../../../RepoPrueba/00_PLAN_MAESTRO.md) |
| **FASE 5** — ejecución | La corrida de verdad + resultados + informe | `RepoPrueba/05_resultados/` · [`05_informe_anomalias.md`](../../../05_informe_anomalias.md) |

## ¿Qué significa "oráculo"?

Es la **observación concreta** que distingue un "pasó" de un "falló". Ejemplos reales de los
requisitos:

- «La opción de cartera anunciada por el estándar EIP-6963 aparece en el selector con su propio
  identificador».
- «El recibo de la quema confirma y preguntar por la noche (ownerOf) ya no la devuelve».
- «Si el usuario rechaza en la cartera (código 4001), la web queda desconectada pero puedes
  volver a intentar conectar».

Sin oráculo, "funciona" sería una opinión. Con oráculo, es un hecho comprobable.

## ¿Qué se probó exactamente?

Los 44 requisitos cubren (verificado contra el código de la web y de los contratos):

- **Conectar la cartera**: descubrimiento de carteras (EIP-6963), opción de cartera inyectada,
  conexión explícita, rechazo y reintento, desconexión.
- **Red**: cambiar a la red 31337, añadirla si no existe y reintentar.
- **WalletConnect**: conectar por QR con una cartera de móvil.
- **Firmas**: firmar mensajes (check-in, publicación) y transacciones.
- **Flujos de negocio**: compra primaria, reventa con royalty y cobro, subastas (pujar, retirar,
  liquidar), check-in y check-out, quema de noches, mint del administrador.
- **Saldo, gas y grifo**: ver el saldo, el gas y pedir ETH de prueba on-chain.
- **Respaldo**: el sistema **no custodia claves** del usuario.

**Fuera de alcance** (no se promete): pago con dinero normal (fiat) y pases para
Apple/Google Wallet *pendiente de confirmar*.

## Números de la batería (FASE 2/3)

| Cosa | Cantidad |
|---|---|
| Ficheros de escenarios (`.feature`) | **12** (01-conexión … 12-grifo-y-respaldo) |
| Escenarios declarados | **72** |
| Casos tras expandir los ejemplos | **182** |
| Prioridad | alta 101 · media 70 · baja 15 |
| Trazabilidad | **44 de 44** requisitos con al menos un caso, y cada caso apunta a su requisito (matriz viva en [`RepoPrueba/03_features/matriz_trazabilidad.md`](../../../RepoPrueba/03_features/matriz_trazabilidad.md)) |

## El runner: el programa que ejecuta la batería

Está en `RepoPrueba/04_script_automatizacion/`. Usa herramientas que **ya estaban en el proyecto**
(nada nuevo que instalar): el navegador de pruebas Playwright y la librería de cadena `viem`.

Tres piezas importantes:

1. **Puerta de autorización** ([`runner.mjs`](../../../RepoPrueba/04_script_automatizacion/runner.mjs:86-99)):
   sin la casilla `[x] Autorizo ejecutar` marcada en el plan maestro, el runner **se niega a
   correr**. Solo el modo `--dry-run` (simulación, sin abrir navegador) funciona sin permiso.
2. **Cartera falsa de verdad** (`helpers/eip1193.mjs`): una cartera "sin cara" que se inyecta en la
   página igual que haría MetaMask, con cuentas derivadas de una semilla de prueba y capaz de
   **firmar de verdad**. Así se puede probar la web sin depender de una extensión concreta.
   También puede anunciarse como cartera "descubierta" (EIP-6963) o aparecer "plana" (sin
   anuncio), que es justo lo que hacen las carteras menos modernas.
3. **Evidencia obligatoria**: una captura PNG por escenario en `RepoPrueba/capturas/` y una línea
   de registro en `RepoPrueba/05_resultados/resultados.ndjson`.

![Corrida de la batería paso a paso](../../imagenes/doc-pruebas-cartera-corrida.svg)
<!-- GENERAR_IMAGEN: doc-pruebas-cartera-corrida.svg -->
```mermaid
flowchart TD
  A[runner.mjs] --> B{¿Casilla Autorizo<br/>marcada en el plan?}
  B -- No --> C[Bloqueado: salida código 3<br/>solo --dry-run sin permiso]
  B -- Sí --> D[Lee los 12 ficheros .feature<br/>y los expande a 182 casos]
  D --> E[Por cada caso: abre navegador,<br/>inyecta la cartera y ejecuta]
  E --> F{¿Qué pasó?}
  F -- esperado --> G[PASS]
  F -- lo contrario del oráculo --> H[FAIL]
  F -- falta herramienta o paso sin programa --> I[BLOCKED]
  F -- lo firma el servidor --> J[N/A]
  G & H & I & J --> K[1 captura PNG + 1 línea NDJSON]
```

## ¿Qué plataformas y carteras se combinan?

Tres plataformas: **extensión de Chrome**, **escritorio** y **Android**. Seis carteras: MetaMask,
Rabby, Trust, Phantom, WalletConnect y la **cartera del proyecto** (la principal en todas).

Reglas de cada casilla (del plan maestro):

- `N/A` = combinación que **no existe** y no se prueba (no es un fallo).
- Falta una herramienta (por ejemplo, el paquete de instalación de una cartera) ⇒ **BLOCKED**.
- Cartera no automatizable sin teléfono real ⇒ se prueba con la cartera simulada y queda
  **anotado** como limitación.

Resultado de combinarlo todo: **1009 ejecuciones** en el plan de la corrida final.

## Reglas de seguridad con la cadena (resumen sin jerga)

1. **La cadena de pruebas es compartida con producción.** Prohibido **borrarla** (`anvil_reset`):
   destruiría los contratos vigentes. El runner nunca lo hace.
2. Lo único permitido: **snapshots** (foto del estado y volver a ella, en ventanas acordadas) y
   **recargar ETH de prueba** en cuentas cuando hacen falta (`anvil_setBalance`).
3. **Cuentas**: el runner usa las **10 cuentas operativas** de la plataforma (listadas fuera del
   repositorio, en `~/.config/hotel-mcp/anvil-accounts.txt`).
   ⚠️ Las cuentas "clásicas" de ejemplo de Anvil (`test…junk`) **no valen** en esta cadena global:
   están a 0 ETH. Solo sirven para un Anvil local de desarrollo.
4. Las **claves y contraseñas reales nunca se copian a los manuales** (están fuera del repositorio,
   con permisos restringidos).
5. Si alguna vez se redespliegan los contratos, hay que re-leer el registro
   (`packages/shared/deployments/31337.json`) antes de volver a ejecutar.

## Cómo se ejecuta (resumen)

1. `node runner.mjs --dry-run` — ver el plan sin tocar nada.
2. Marcar la casilla de la plataforma en el plan maestro (§6 de `00_PLAN_MAESTRO.md`).
3. `node runner.mjs` — correr la batería.

El detalle completo (variables, subconjuntos con `--only`, qué esperar) está en
[02 · Corrida y hallazgos](02-corrida-hallazgos.md). **Quién puede ejecutarla**: quien tenga
autorización del responsable, **solo** con la casilla del plan maestro marcada.

---

*Volver a [09 · Pruebas](README.md) · Corrida y hallazgos:
[02 · Corrida y hallazgos](02-corrida-hallazgos.md) · Manual técnico:
[`RepoTecnico/Manuales/09-pruebas/01-bateria-cartera.md`](../../../RepoTecnico/Manuales/09-pruebas/01-bateria-cartera.md)*
