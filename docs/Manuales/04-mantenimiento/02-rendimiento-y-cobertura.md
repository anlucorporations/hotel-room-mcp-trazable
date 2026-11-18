# 04 · Rendimiento y cobertura: qué se ha medido de verdad

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/04-mantenimiento/02-rendimiento-y-cobertura.md`](../../../RepoTecnico/Manuales/04-mantenimiento/02-rendimiento-y-cobertura.md).
> **Regla del proyecto**: ninguna cifra se publica sin **instrumento** (el comando que la mide) y
> sin **artefacto** (el fichero que la guarda). Lo que no está medido se declara **sin medir**.

## Empezar en 5 minutos

```bash
pnpm test:load     # mide la velocidad del sistema en marcha
pnpm test:dr       # mide la copia y restauración de la base de datos
pnpm --filter @hotel/web exec playwright test   # accesibilidad en navegador real
```

## Cómo se mide el rendimiento

- Instrumento: el **medidor propio** del repositorio (`pnpm test:load`).
- Mide por **HTTP real** contra el sistema en marcha, y **valida el contenido** de cada
  respuesta: no basta un 200; una respuesta de mentira cuenta como fallo.
- **Aborta** si el worker no responde, en vez de publicar cifras.
- **Objetivo (SLA)**: latencia p95 menor de 500 ms y errores por debajo del 1 %.

## Números reales medidos

### Con 50 usuarios concurrentes (perfil del proyecto)

| Métrica | Medido | Veredicto |
|---|---|---|
| Peticiones en 15 s | **9.119** | — |
| Errores | **0** | **Cumple** |
| Latencia típica (p50) | 67,3 ms | — |
| Latencia p95 | **172,2 ms** | **Cumple** (objetivo: menos de 500 ms) |
| Rendimiento | 606,4 peticiones/segundo | — |

### Con 200 usuarios concurrentes: **no cumple**, y así se declara

| Métrica | Medido |
|---|---|
| Peticiones | 3.114 |
| Errores | **974 (31 %)** |
| Causa | El **grupo de conexiones de la web** se agota: la web supera los 5 s por petición |
| El worker | 0 errores, aunque su latencia p95 sube a ~1,2 s |

Dos causas separadas que no conviene confundir:

1. El generador de carga corre en la **misma máquina** que los servicios (contención).
2. El grupo de conexiones de la web no está dimensionado para tantas peticiones simultáneas.

**Regla de proceso**: se usa el perfil de 50 y el de 200 se publica con sus números. **No se
baja el perfil para que salga verde.**

### Otras mediciones

| Medición | Resultado |
|---|---|
| Anclaje de check-in en servidor | **~41 ms** (objetivo de recepción: menos de 500 ms) |
| Recuperación ante desastre (restauración) | **0,73 s** |
| Accesibilidad en navegador real | **16/16** rutas sin violaciones graves |
| Pruebas del contrato | **20 suites / 202 pruebas** (medido el 2026-10-21) |

### Lo que NO está medido (declarado a la cara)

- **Velocidad de carga en móvil 4G**: no hay instrumento. Es lo primero que hay que medir si el
  cliente pide métricas reales.
- **Escalado con varias máquinas**: solo se mide un nodo.
- **La base de la medición** contiene los datos de las pruebas, no el volumen de una temporada
  completa.

## Cómo se mide la cobertura (cuánto código prueban las pruebas)

```bash
pnpm --filter @hotel/shared  test:coverage
pnpm --filter @hotel/worker  test:coverage
pnpm --filter @hotel/web     test:coverage
pnpm --filter @hotel/monitor test:coverage
pnpm --filter @hotel/mcp     test:coverage
```

### Resultados reales

| Paquete | Sentencias cubiertas |
|---|---|
| shared (lo común) | **79,21 %** |
| worker | **80,68 %** |
| web | **24,95 %** (el hueco principal: faltan pruebas de interfaz) |
| monitor | **91,12 %** |
| mcp | **93,97 %** |
| **Global** | **49,51 %** |

> La cifra global está dominada por la **web**, que aporta la mitad del código. Cerrar su hueco
> es la única vía real para acercarse al 80 % objetivo (no alcanzado; se declara así).

### El trinquete: el suelo que no se puede bajar

Cada paquete tiene un **umbral mínimo** fijado a su valor medido: si la cobertura **baja**, el
pipeline falla. Eso impide empeorar; **no** certifica el 80 %.

## Huecos abiertos y dónde está el trabajo

| Hueco | Qué falta | Para cerrarlo |
|---|---|---|
| Web 24,95 % | Pruebas de interfaz (componentes y pantallas) | Añadir herramientas de pruebas de interfaz y dobles de cartera |
| shared 79,21 % | Dobles de base de datos, Redis y cola | Dobles de infraestructura |
| Perfil de 200 concurrentes | 31 % de errores | Medir desde otra máquina + pool dimensionado y/o caché |
| Velocidad en móvil 4G | Sin instrumento | Añadir medición de campo |
| Accesibilidad con datos reales | Las gráficas con cifras no se escanean | Escenario con worker vivo y sesión |

## Cómo reportar una cifra nueva (sin mentir)

1. Mide con el instrumento del repositorio, no con una estimación.
2. Guarda el **artefacto** (JSON en `RepoTecnico/evidencias/`).
3. Di el **perfil exacto**: concurrencia, duración, endpoints, máquina y qué servicios estaban
   levantados.
4. Si no cumple el objetivo, **publícalo con sus números** y la causa. No bajes el perfil ni el
   umbral.
5. Actualiza el informe de rendimiento y registra el avance.

---

*Volver: [Mantenimiento](README.md) · Manual técnico:
[`RepoTecnico/Manuales/04-mantenimiento/02-rendimiento-y-cobertura.md`](../../../RepoTecnico/Manuales/04-mantenimiento/02-rendimiento-y-cobertura.md)*
