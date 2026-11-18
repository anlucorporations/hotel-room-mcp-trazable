# 03 · E2E y verificación reproducible

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/03-operacion/02-e2e-y-verificacion.md`](../../../RepoTecnico/Manuales/03-operacion/02-e2e-y-verificacion.md).
> **Regla del proyecto**: ninguna afirmación de calidad sin **instrumento** y sin **artefacto**
> (un fichero con la prueba de lo medido). Las evidencias de las cuatro primeras suites viven en
> `RepoTecnico/evidencias/`; la **quinta suite** (batería de cartera, añadida el 2026-11-18) las
> escribe en `RepoPrueba/` y tiene tema propio en [09 · Pruebas](../09-pruebas/README.md).

## Aviso que no se puede saltar

**Para el worker** antes de lanzar los E2E on-chain. El worker indexa el mismo contrato y
**reescribe** las filas que los guiones afirman: con el worker vivo, la prueba de check-in falla
aunque el código esté bien.

## Empezar en 5 minutos

```powershell
# Cadena lista (Anvil con el contrato desplegado) y worker PARADO:
pnpm test:e2e:m4     # compra primaria, reventa y cobros
pnpm test:e2e:m5     # check-in con resguardo
pnpm test:e2e:m6     # quema automática (viaja en el tiempo)
pnpm test:e2e:m7     # dashboard y cifras
pnpm test:e2e:f8     # ventana de acuñación multi-habitación
```

Y las otras dos grandes verificaciones:

```powershell
pnpm test:load       # medición de carga
pnpm test:dr         # copia y restauración de la base de datos
```

## Requisitos comunes

1. **Cadena**: Anvil en `http://127.0.0.1:8545`, identificador **31337**, con el contrato
   desplegado (registro vigente: contrato `0xC28A41…0866`, bloque `112677`, grifo on-chain
   `0x25C1…b476`).
2. **PostgreSQL y Redis en marcha** (la mayoría de las pruebas los usan de verdad).
3. **Roles repartidos** en las cuentas esperadas (admin en la 1, quema en la 2, recepción en la 3).
4. **Worker parado.**
5. **Operador de recepción creado** para la prueba de check-in.

Los guiones son **re-ejecutables**: eligen la primera fecha libre de su habitación de prueba y
calculan las fechas con el **reloj de la cadena**.

## M4 — compra primaria, reventa y cobro

```powershell
pnpm test:e2e:m4
```

Demuestra (39 comprobaciones): mintear, comprar en primaria, listar, cancelar, revender y cobrar
con `claim()`. Además compara el contenido **byte a byte** de la transacción enviada con el que la
web mostró para firmar.

| Dato | Valor documentado |
|---|---|
| Habitación | 102 |
| Precios | 0,1 ETH primaria / 0,2 ETH reventa |
| Royalty | 5 % = 0,01 ETH al hotel; 0,19 ETH al vendedor |
| Evidencia | `RepoTecnico/evidencias/m4-e2e-anvil.json` |

## M5 — check-in con resguardo

```powershell
pnpm test:e2e:m5
```

Demuestra (33 comprobaciones): el check-in **se ancla en la cadena** o no ocurre; el mismo
resguardo dos veces se rechaza (**409 «resguardo ya usado»**); la contingencia sin dispositivo
**no acepta datos personales**; y la firma del dueño es obligatoria.

| Dato | Valor documentado |
|---|---|
| Habitaciones | 105 (QR) y 106 (contingencia) |
| Latencia medida del anclaje | ~41 ms (objetivo de recepción: menos de 500 ms) |
| Evidencia | `RepoTecnico/evidencias/m5-e2e-anvil.json` |

## M6 — quema automática (viaja en el tiempo)

```powershell
pnpm test:e2e:m6
```

Demuestra (20 comprobaciones): el índice se llena desde los eventos de la cadena; el reloj de la
**cadena** se adelanta (~40 días) para caducar una noche; el planificador la quema; el correo de
aviso sale por la cola única y llega a un buzón local de prueba; y las notificaciones push se
descifran correctamente.

> El viaje en el tiempo deja a Anvil **adelantado unos dos meses**. Para volver al presente:
> reiniciar Anvil → redesplegar → sincronizar → actualizar el `.env` → arrancar el worker.

## M7 — dashboard y cifras

```powershell
pnpm test:e2e:m7
```

Demuestra (33 comprobaciones): ventas en dos meses distintos, una venta en la **frontera de mes**
(se cuenta en el mes del hotel, no en el de UTC), y que las cifras del dashboard (calculadas en
SQL) son **idénticas** a las que se derivan del histórico por una vía independiente.

**Aviso**: cada ejecución **cambia los hashes** de la evidencia (cada quema es una transacción
nueva). Las cifras publicadas corresponden a su ejecución documentada, no a la tuya.

## F8 — ventana de acuñación

```powershell
pnpm test:e2e:f8
# o, sin preparar nada:
bash scripts/dev/f8-mint-window-sweep.sh
```

Demuestra: el registro dinámico de habitaciones, el barrido que acuña la ventana, que repetir el
barrido **no firma ninguna transacción**, que acuñar dos veces la misma noche **revierte en la
cadena**, y el aviso por correo de **agotamiento** de la ventana.

## Prueba de carga

```powershell
pnpm test:load
```

- Mide por **HTTP real** el sistema en marcha y **valida el contenido** de cada respuesta
  (no basta un 200).
- **Aborta** si el worker no responde, en vez de publicar cifras.
- **Objetivo**: latencia p95 menor de 500 ms y errores por debajo del 1 %.

Resultados documentados:

| Perfil | Peticiones | Errores | p95 | Veredicto |
|---|---|---|---|---|
| 50 usuarios concurrentes, 15 s | 9.119 | **0** | 172,2 ms | **Cumple** |
| 200 usuarios concurrentes | 3.114 | **974 (31 %)** | timeouts de la web | **No cumple** (se publica tal cual) |

La causa del fallo del perfil 200 es el **grupo de conexiones de la web** agotado; se corrige
dimensionando el pool y/o cacheando. **No se baja el perfil para que salga verde.**

## Prueba de recuperación

```powershell
pnpm test:dr
```

Volcado real con huella SHA-256, restauración real cronometrada y comparación **tabla por
tabla**. Última ejecución documentada: 283 filas, 6/6 tablas idénticas, 0,73 s → **Cumple**.

## Accesibilidad

```powershell
pnpm --filter @hotel/web exec playwright test
```

Escanea la suite completa de rutas en los navegadores `chromium` y `mobile` sin violaciones
graves de accesibilidad. En la release `v4-txblv-8` se añadieron **13 rutas de back-office
nuevas** a la suite: `/admin/caducadas`, `/admin/fondos`, `/admin/habitacion/publicar`,
`/admin/pausa`, `/admin/roles`, `/admin/royalty`, `/admin/seguridad`, `/admin/sistemas`,
`/admin/sistemas/contratos`, `/admin/sistemas/finanzas`, `/admin/sistemas/operaciones`,
`/admin/sistemas/usuarios` y `/admin/subastas`.

**Deuda declarada**: el escenario **con datos reales** (gráficas y tablas con cifras) todavía no
se escanea, porque exige un worker vivo y sesión iniciada.

## Batería de pruebas de cartera (quinta suite — NUEVA)

Además de las pruebas de arriba, existe desde el 2026-11-18 una **quinta suite** que prueba la web
**desde un navegador de verdad** con **carteras del mercado** (MetaMask, Rabby, Trust, Phantom,
WalletConnect y la cartera interna del proyecto): la batería de `RepoPrueba/`.

```bash
node RepoPrueba/04_script_automatizacion/runner.mjs --dry-run   # ver el plan, sin navegador ni permiso
node RepoPrueba/04_script_automatizacion/runner.mjs             # exige casilla marcada en el plan maestro
```

**Corrida final del 2026-11-18 (1009/1009 ejecuciones)**: **34 FAIL** — todos por un único
hallazgo real (**H-1**: el selector de cartera nunca ofrece la opción inyectada,
[`apps/web/src/lib/wallet-connectors.ts:131-141`](../../../apps/web/src/lib/wallet-connectors.ts#L131-L141));
**960 BLOCKED** por herramientas no disponibles, declaradas por adelantado (builds de
MetaMask/Rabby ausentes, Android sin Appium, pasos del runner pendientes para firmas y recibo);
**15 N/A** (la firma la hace el servidor por diseño) y **0 PASS**. **Ninguna transacción se firmó**:
el runner se detiene de forma segura antes de firmar; **la cadena no cambió**.

| Dato | Valor |
|---|---|
| Alcance | plataformas extensión-chrome y escritorio (Android bloqueado sin Appium) × carteras del catálogo + cartera del proyecto |
| Evidencia | [`RepoPrueba/05_resultados/resultados.ndjson`](../../../RepoPrueba/05_resultados/resultados.ndjson) + `RepoPrueba/capturas/` (1 captura por escenario) |
| Hallazgo | H-1 (severidad media, de la web, ABIERTO) — afecta a REQ-WALLET-03/04 |
| Registros vivos | [`06_estado_ejecucion.md`](../../../06_estado_ejecucion.md) · [`05_informe_anomalias.md`](../../../05_informe_anomalias.md) |

**Explicado sin jerga y con detalle**: tiene tema propio en
[09 · Pruebas](../09-pruebas/README.md)
([01 · Batería](../09-pruebas/01-bateria-cartera.md) ·
[02 · Corrida y hallazgos](../09-pruebas/02-corrida-hallazgos.md)).

## Qué NO está verificado (y por tanto no se afirma)

- **Velocidad de carga en móvil 4G**: sin instrumento de medición. **Sin medir**.
- **Cobertura de pruebas ≥ 80 %**: no alcanzada (ver
  [04 · Rendimiento y cobertura](../04-mantenimiento/02-rendimiento-y-cobertura.md)).
- **Reorganizaciones de cadena reales**: la configuración existe pero nunca se probó.
- **k6 no instalado**: la medición de 200 concurrentes desde otra máquina queda pendiente.

---

*Volver: [Operación](README.md) · [Incidentes](03-incidentes.md) ·
[09 · Pruebas](../09-pruebas/README.md) · Manual técnico:
[`RepoTecnico/Manuales/03-operacion/02-e2e-y-verificacion.md`](../../../RepoTecnico/Manuales/03-operacion/02-e2e-y-verificacion.md)*
