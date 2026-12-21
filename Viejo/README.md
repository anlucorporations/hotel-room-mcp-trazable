# Viejo — archivo de documentación histórica y obsoleta

> **Creado:** 2026-12-19 · **Objetivo:** dejar `RepoTecnico/`, `RepoPrueba/` y `RepoComplemento/`
> con la documentación vigente del despliegue actual (Anlu ES: Docker Compose local en `vm-dev-es`,
> estado en `vm-stateful-es`, publicación en `hotel.tail528be9.ts.net`) y apartar aquí lo antiguo.
>
> **Nada se ha borrado.** Los ficheros conservan su ruta relativa original bajo `Viejo/`, de modo que
> se pueden revisar o recuperar con `git mv` / `mv` en cualquier momento.

## Criterio de archivo (lo que se movió)

1. **Camino de despliegue retirado (v1 GCP/GitLab):** propuesta v1.0, `DESPLIEGUE_INICIAL*`,
   `despliegue_gcp.md`, `infraestructura_gcp.md`, runbooks F8/F9 con IAM de GCP, guía de CI
   post-entrega. La ruta vigente es
   [`RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md`](../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md).
2. **Documentos de cierre de fases ya cerradas:** informes de optimización V5/V6, hitos 2-3-4,
   aceptaciones de fase 3/4/5, informe de pruebas de fase 4, cumplimiento ETH-Ejercicios y el paquete
   de entrega v1 (`ENTREGA.md`).
3. **Propuestas descartadas, alternativas o nunca ejecutadas:** identidad visual v3 (Cal y Sal /
   Posidonia), suite pública basada en Wix, `propuesta_vNext/`, `incremento_v4/`, análisis y
   propuestas previas de proceso, nómina Superfluid, reestructura y planes definitivos.
4. **Material complementario de una release anterior:** el paquete `@informeFinal` del
   2026-11-20 (release `v4-txblv-11`, incluido el 20261119) quedó íntegro en
   `Viejo/RepoComplemento/`. Sustituye a esos entregables la documentación vigente de la release
   actual.
5. **Residuos de depuración de la batería de pruebas:** los `resultados.parcal-1..6.ndjson`, que la
   propia documentación de `RepoPrueba/` declara que **no cuentan**; el registro vivo
   `RepoPrueba/05_resultados/resultados.ndjson` permanece.

## Qué se movió (inventario)

### `Viejo/RepoTecnico/` — 38 ficheros de la raíz

| Grupo | Ficheros |
|---|---|
| Despliegue / operación v1 (GCP) | `Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md`, `DESPLIEGUE_INICIAL.md`, `DESPLIEGUE_INICIAL.con-credenciales.md`, `despliegue_gcp.md`, `infraestructura_gcp.md`, `entornos_globales.md`, `F8-preflight.md`, `F8-runbook.md`, `F8-ventana-acunado.md`, `F9-a9-drill-restauracion-iam.md`, `ci-post-entrega-2026-10-20.md` |
| Cierre v1 / informes cerrados | `ENTREGA.md`, `estado_proyecto.md` (memoria histórica hasta el cierre en GCP), `INFORME-HITOS-2-3-4.md`, `INFORME_OPTIMIZACION_V5.md`, `INFORME_OPTIMIZACION_V6.md`, `INFORME_CUMPLIMIENTO_REPO_ETH-EJERCICIOS.md`, `REQUISITOS-partida-MCC.md`, `aceptacion_fase3.md`, `aceptacion_fase4.md`, `aceptacion_fase5.md`, `informe_pruebas_fase4.md` |
| Propuestas y análisis previos | `analisis_visual.md`, `auditoria_informe.md`, `reestructuraHotel.md`, `plan_definitivo.md`, `propuesta_reestructura.md`, `propuesta_nomina_superfluid.md`, `propuesta_imagen_visual.md`, `propuesta_asiatente_hotel.md`, `propuestaVisual-Hotel.md`, `proceso_actual_habitacion.md`, `proceso_propuesto_bloque3.md`, `proceso_propuesto_bloque5.md`, `proceso_propuesto_habitacion.md`, `proceso_propuesto_publica.md`, `proceso_propuesto_recepcion.md`, `mis-noches-v32.png` |

### Directorios movidos completos

| Ruta en `Viejo/` | Contenido | Motivo |
|---|---|---|
| `RepoTecnico/ANTIGRAVITY/` | 2 implementaciones de sprint 0/1 | Planificación inicial ya ejecutada |
| `RepoTecnico/incremento_v4/` | 3 documentos | Incremento superado; sin referencias vigentes |
| `RepoTecnico/propuesta_vNext/` | 14 documentos + SQL/ER/diccionario propios | Propuesta alternativa no adoptada |
| `RepoTecnico/propuesta_suite_publica/` | 16 ficheros (docs, capturas, HTML) | Propuesta de diseño superada por la suite actual |
| `RepoTecnico/propuestas_v3_identidad/` | 26 ficheros (propuestas A/B, capturas, tokens) | Alternativas de identidad descartadas; la identidad vigente es `Manual_Identidad_Visual.md` |
| `RepoComplemento/` | 19 ficheros (5 entregables + MANIFEST + pendientes, en MD/HTML/PDF, y versiones 20261119) | Paquete generado para la release `v4-txblv-11` |
| `RepoPrueba/05_resultados/` | `resultados.parcal-1..6.ndjson` | Parciales de depuración que no cuentan en la corrida |

## Qué se mantuvo y por qué

- **`RepoTecnico/Manuales/`**, **`BaseOperaciones/`**, **`Propuesta_Despliegue_AnluES_v2.0.md`**:
  documentación técnica y de operación vigente.
- **`RepoTecnico/base_datos.sql`, `diccionario_datos.md`, `diagrama_er.md`**: los guardianes de
  sincronización documental los leen desde esa ruta; no se mueven.
- **`RepoTecnico/estado_proyecto.md`, `cobertura.md`, `catalogo_imagenes.md`,
  `auditoria_ui_suites_adminlte.md`, `propuesta_v3_asistente_ia.md`,
  `propuesta_cumplimiento_4_puntos.md`, `Manual_Identidad_Visual.md`,
  `DECISIONES-AUDITORIA-V5.md`, `INFORME_AUDITORIA_CASOS_USO_V1.md`**: siguen citados por manuales,
  ADR, pruebas o comentarios de código vigentes.
- **`RepoTecnico/casos_uso/` y `casos_uso_web.md` / `casos_uso_apk.md`**: catálogo de casos de uso
  vigente y planificación de la APK pendiente.
- **`RepoTecnico/incremento_v2/` e `incremento_v3/`**: trazabilidad citada por los manuales de casos
  de uso (CU-30…CU-46, RF-34…RF-37).
- **`RepoTecnico/legal/`**: dictámenes y DPIA pendientes de la APK.
- **`RepoTecnico/evidencias/`**: archivo de evidencias de verificación, con evidencia reciente de
  diciembre de 2026; los scripts de E2E siguen escribiendo aquí.
- **`RepoPrueba/`**: batería de pruebas de cartera documentada en `Manuales/09-pruebas/`; se
  conserva completa salvo los parciales de depuración.

## Efecto sobre la documentación vigente

- Los enlaces y las rutas citadas en la documentación activa que apuntaban a los ficheros movidos
  se actualizaron para resolver a `Viejo/...`; no queda ningún enlace activo roto por este archivo.
- `README.md` y `RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md` describen ya `Viejo/` como el
  archivo histórico y no listan `RepoComplemento/` (carpeta retirada tras archivar su contenido).
- Si se necesita recuperar un documento: `git mv Viejo/<ruta> <ruta>` y revertir las referencias
  con `git grep "Viejo/<ruta>"`.

*Inventario generado al ejecutar la limpieza documental del 2026-12-19.*
