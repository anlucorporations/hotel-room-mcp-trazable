# ANLUesGCP

> **Carpeta histórica del camino v1** (GitLab → pipeline central → Cloud Run/Artifact Registry),
> retirado el 2026-12-18. El proyecto ya está migrado a `vm-stateful-es` con `anlu.yaml` y
> `docker-compose.yml`; la propuesta vigente es
> [`../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md`](../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md).

Carpeta de evaluación del proyecto `hotel-room-mcp-trazable` frente a los requisitos de
despliegue de la infraestructura global Anlu ES.

| Archivo | Descripción |
|---|---|
| `Requisitos_para_Desplegar_Proyectos_v1.0.md` | Copia literal del documento normativo recibido (SHA-256 `2f7f7889…`) |
| `Informe_Cumplimiento_Requisitos_AnluES_v1.0.md` | Evaluación de los 94 requisitos, hallazgos críticos y plan de remediación |
| `Plan_Adaptacion_Plataforma_AnluES_v1.0.md` | Plan por fases F0–F8 para adaptar el proyecto y limpiar los despliegues anteriores, con matriz de los 94 requisitos |
| `Decisiones_Plataforma_AnluES.md` | Decisiones D-01…D-14 resueltas, consecuencias sobre la viabilidad y acciones siguientes |
| `Proceso_Despliegue_Vertical_AnluES_v1.0.md` | Proceso de despliegue por fases verticales V0–V8: compuertas C0–C7, pruebas, aprobación de integración, evidencia y secuencia propuesta |
| `plantillas/Plantilla_Fase_Vertical.md` | Plantilla para abrir y cerrar una fase vertical (brief, criterios, matriz de pruebas, checklist de compuertas y acta de aprobación) |
| `Registro_Servicios_Activos.md` | Registro operativo de servicios del hotel y dependencias de plataforma: estado, SA, health, exposición y pendientes |
| `Procedimiento_Purga_Historial_D14.md` | Procedimiento para la ventana del 2026-12-18: rotación de credenciales, purga del historial, verificación con `gitleaks` y rollback |
| `Procedimiento_Despliegue_Contratos_V0.md` | Procedimiento para desplegar `HotelNights`, `HotelOperations` y `NightAuction` en el Anvil global de staging, bootstrap de roles y sincronización del registro |
| `evidencias/V0-fundacion-desplegable/fase.md` | Brief, criterios y checklist C0–C7 de V0 (en BORRADOR; C0 no superada) |
| `Bitacora_Adaptacion_AnluES.md` | Registro de cambios realizados durante la ejecución del plan |

Contexto relacionado: `../Viejo/RepoTecnico/Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md`.

Fecha de la evaluación: 2026-12-16 · Commit evaluado: `01ff7b9`.
