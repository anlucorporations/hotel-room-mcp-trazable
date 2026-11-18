# 09 · Pruebas — 02 · La corrida y sus hallazgos, contados sin jerga

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/09-pruebas/02-corrida-hallazgos.md`](../../../RepoTecnico/Manuales/09-pruebas/02-corrida-hallazgos.md).
> **Corrida**: 2026-11-18, autorizada en el plan maestro (casillas de extensión de Chrome y
> escritorio marcadas). **Completada**: 1009 de 1009 ejecuciones.
> **Objetivo probado**: la **web real de producción** (`v4-txblv-9`) contra la cadena Anvil 31337.
> **Registros vivos** (prevalecen sobre esta página):
> [`06_estado_ejecucion.md`](../../../06_estado_ejecucion.md) ·
> [`05_informe_anomalias.md`](../../../05_informe_anomalias.md) ·
> [`RepoPrueba/05_resultados/resultados.ndjson`](../../../RepoPrueba/05_resultados/resultados.ndjson).

## Empezar en 5 minutos

- La corrida fue **completa**: 1009 ejecuciones, ninguna se quedó sin lanzar.
- **Ninguna transacción se firmó** en la cadena: el runner se detiene de forma segura antes de
  llegar a las firmas. **La cadena no cambió ni un bit.**
- De las 1009: **34 FAIL** (todos por **un único problema real de la web**), **960 BLOCKED**
  (bloqueadas por falta de herramientas, no por fallos del sistema) y **15 N/A** (lo firma el
  servidor por diseño).
- El problema real (hallazgo **H-1**): **al abrir el menú «Conectar cartera», la opción de cartera
  inyectada nunca aparece**. Severidad media, ABIERTO, pendiente de corrección en la web.

## Qué significa cada resultado

| Estado | Qué quiere decir | Analogía |
|---|---|---|
| **PASS** | Todo ocurrió tal como decía el oráculo | «La llave abre la puerta, como prometía» |
| **FAIL** | Pasó lo **contrario** de lo que prometía el requisito | «La llave no abre: es un problema real» |
| **BLOCKED** | No se pudo ni empezar, porque **falta una herramienta** | «No hay escalera para subir a mirar el techo: no sabemos si el techo está bien, pero tampoco está mal» |
| **N/A** | Esa comprobación no aplica: **la firma la hace el servidor** por diseño | «El cliente no tiene que firmar aquí; lo firma el personal autorizado» |
| **NOT_RUN** | Caso que se quedó **sin lanzar** (corrida incompleta) | «Se acabó el tiempo antes de llegar a esta prueba» |

Reglas duras de la batería: falta de dependencia ⇒ BLOCKED (nunca FAIL); paso sin programa que lo
ejecute ⇒ BLOCKED con el paso exacto anotado; firma de servidor ⇒ N/A. **Nada se disfraza.**

## El resultado completo

| Estado | Ejecuciones | Lectura honesta |
|---|---:|---|
| PASS | 0 | — |
| FAIL | **34** | **1 hallazgo real (H-1)**: 6 casos únicos que, al combinar plataformas y carteras, se ejecutan 34 veces |
| BLOCKED | **960** | Herramientas no disponibles, **declaradas por adelantado** (ver abajo) |
| N/A | 15 | Lo firma el servidor (relayer, recepción, quema) |
| NOT_RUN | 0 | Corrida completa |

Por plataforma (recalculado del registro NDJSON el 2026-11-18):

| Plataforma | Total | FAIL | BLOCKED | N/A |
|---|---:|---:|---:|---:|
| extensión de Chrome | 476 | 17 | 457 | 2 |
| escritorio | 512 | 17 | 482 | 13 |
| Android | 21 | 0 | 21 | 0 |
| **Total** | **1009** | **34** | **960** | **15** |

FAIL por cartera (en ambas plataformas): cartera del proyecto 6+6, Trust 5+5, Phantom 5+5,
inyectada sin anuncio 1+1 = 34.

![Resultado de la corrida 1009](../../imagenes/doc-pruebas-corrida-1009.svg)
<!-- GENERAR_IMAGEN: doc-pruebas-corrida-1009.svg -->
```mermaid
pie title Las 1009 ejecuciones de la corrida 2026-11-18
  "BLOCKED (960) — falta de herramientas" : 960
  "FAIL (34) — hallazgo H-1" : 34
  "N/A (15) — firma de servidor" : 15
```

## H-1 · El hallazgo real: la opción de cartera inyectada nunca aparece (severidad MEDIA, ABIERTO)

**Explicado fácil:**

1. Al abrir el menú «Conectar» de la web, solo aparecen **Coinbase Wallet** y **WalletConnect**.
2. La opción de cartera **inyectada** (el conector clásico que usa la cartera que ya vive en el
   navegador) **nunca se muestra**, tengas o no tengas una cartera instalada.
3. **Por qué pasa** (verificado en el código): la propia web **declara** el conector Coinbase, y
   ese conector se auto-anuncia por el estándar EIP-6963. El selector considera que "ya hay
   carteras descubiertas" y **oculta el respaldo inyectado para no duplicar opciones**
   ([`apps/web/src/lib/wallet-connectors.ts:131-141`](../../../apps/web/src/lib/wallet-connectors.ts#L131-L141)).
   El fallo de razonamiento: el auto-anuncio de un conector que **la propia web ya declaró** no
   debería contar como "descubrimiento" de una cartera externa.
4. **A quién afecta de verdad**:
   - Si usas **MetaMask o Rabby normales**, conectas igual: se anuncian por sí solas y aparecen
     con su propio nombre. **Tu camino funciona.**
   - El camino roto es el de **carteras que NO se anuncian** (webviews de móvil, carteras
     antiguas): el navegador tiene una cartera, pero la web no te deja elegirla.
   - Es exactamente el tipo de cartera que usa la batería («cartera del entorno»), y por eso se
     detectó.
5. **Afecta a**: los requisitos REQ-WALLET-03 (respaldo inyectado) y REQ-WALLET-04 (conexión
   explícita), y al onboarding con la cartera del propio entorno.
6. **Evidencia**: los 34 FAIL (6 casos únicos: `REQ-WALLET-03_E1` y `REQ-WALLET-04_E1…E5`),
   capturas en `RepoPrueba/capturas/` y la lista de opciones disponibles anotada en cada línea del
   registro.
7. **Recomendación** (a la plataforma): **no contar el auto-anuncio de los conectores ya declarados
   como «descubrimiento»**, para que el respaldo inyectado no quede oculto de por vida. Prueba de
   regresión: navegador con una cartera plana ⇒ la opción inyectada debe aparecer.
8. **Estado**: **ABIERTO**. Figura como pendiente de la release en el informe de entrega
   ([`docs/INFORME-ENTREGA.md`](../../../docs/INFORME-ENTREGA.md)).

## Lo demás: BLOCKED y N/A (limitaciones declaradas, no fallos)

| Bloqueo | Cuántas ejecuciones | Qué falta para desbloquear |
|---|---:|---|
| Builds de instalación de MetaMask/Rabby no descargados | 449 | Bajar los builds oficiales descomprimidos y re-ejecutar (los diálogos internos de la extensión necesitan su programa específico, H-3) |
| Android entero (sin Appium + emulador) | 21 | Instalar Appium y un emulador Android, y marcar la casilla android |
| Pasos sin programa que los ejecute (firmas con recibo, WalletConnect, diálogos) | ~490 | Completar los handlers FASE 4 del runner: ya existe la cartera que firma de verdad, falta comprobar la pantalla tras firmar |
| WalletConnect móvil real | — | Requiere dispositivo físico; se documenta como simulada |

Los **15 N/A** son correctos por diseño: la firma la hace el servidor (el relayer de quema, la
recepción en el check-in, el quemador). El usuario no firma ahí.

## Defectos del runner corregidos durante la corrida (interés técnico)

En la primera pasada se depuró el runner en 6 tandas parciales (los ficheros
`resultados.parcal-*.ndjson` **no cuentan**). Resumen de lo corregido: un error de CSS en Node,
los handlers para carteras anunciadas/no anunciadas, la inyección de la cartera del proyecto, el
**uso de las cuentas operativas correctas** (las de la plataforma, no las clásicas de ejemplo),
los pasos compuestos de selección de cartera, y el rendimiento (reutilizar el navegador: de ~1
minuto por caso a ~2 segundos).

## Cómo re-ejecutar la batería (paso a paso)

1. **Pedir autorización**: solo quien tenga el visto bueno del responsable puede marcar la casilla
   `[x] Autorizo ejecutar` de su plataforma en
   [`RepoPrueba/00_PLAN_MAESTRO.md`](../../../RepoPrueba/00_PLAN_MAESTRO.md) §6. Sin casilla, el
   runner sale con código 3 y no abre nada.
2. **Revisar las variables** (`E2E_RPC_URL`, `E2E_WEB_URL`, `E2E_PLATFORMS`, `E2E_WALLETS`,
   `E2E_HEADLESS`, …): todas tienen valores razonables por defecto; la tabla completa está en
   [`RepoPrueba/04_script_automatizacion/README.md`](../../../RepoPrueba/04_script_automatizacion/README.md).
3. **Cuentas**: el runner usa las 10 cuentas operativas de la plataforma (lista fuera del repo, en
   `~/.config/hotel-mcp/anvil-accounts.txt`). **Nunca copies esas claves a un manual ni a un chat.**
   ⚠️ El mnemonic clásico de Anvil (`test…junk`) **no sirve** contra la cadena global (sus cuentas
   están a 0 ETH, verificado el 2026-11-18). Sí sirve para un Anvil local de desarrollo.
4. **Ejecutar**: `node runner.mjs` desde `RepoPrueba/04_script_automatizacion/`
   (`--only REQ-WALLET-NN` o `--limit N` para subconjuntos). Salidas: código 0 sin FAIL, 1 con
   FAIL, 3 si la puerta deniega.
5. **Regla dura**: la cadena es **compartida con producción**. Prohibido `anvil_reset`; solo
   snapshots (en ventanas acordadas) y `anvil_setBalance`. Nunca main ni dinero real.

## Qué esperar cuando se arregle todo

- Corregido **H-1**: los 34 FAIL pasan a PASS y el onboarding con cartera del entorno (webviews,
  carteras antiguas) recupera su camino.
- Con los **builds de MetaMask/Rabby**: se desbloquean las celdas reales de extensión de Chrome.
- Con **Appium + emulador** y la casilla android: se desbloquea Android vía WalletConnect.
- Con los **handlers FASE 4** (firmar + comprobar recibo en pantalla): los flujos de negocio
  (compra, reventa, subasta, check-in, quema, admin) pasan de BLOCKED a ejecutables con firma real.
  Ahí empieza la validación de negocio completa de la batería.

---

*Volver a [09 · Pruebas](README.md) · Diseño de la batería:
[01 · Batería de cartera](01-bateria-cartera.md) · Manual técnico:
[`RepoTecnico/Manuales/09-pruebas/02-corrida-hallazgos.md`](../../../RepoTecnico/Manuales/09-pruebas/02-corrida-hallazgos.md)*
