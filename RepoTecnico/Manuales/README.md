# Manuales técnicos — Hotel Marina del Sol

> **Proyecto**: `hotel-room-mcp-trazable` · plataforma de noches tokenizadas
> **Ámbito**: documentación **técnica** de operación y mantenimiento del sistema construido.
> **Fuentes normativas**: [`docs/adr/`](../../docs/adr/README.md) (26 ADR), [`docs/SRS.md`](../../docs/SRS.md),
> [`docs/PRD.md`](../../docs/PRD.md), [`docs/PLAN-CONSTRUCCION.md`](../../docs/PLAN-CONSTRUCCION.md).
> **Estado de partida**: M0–M8 cerrados y verificados; M9 (documentación y entrega) en curso.

## Qué hay aquí y a quién sirve

| Manual | A quién sirve | Qué responde |
|---|---|---|
| [01 · Arquitectura](01-arquitectura/README.md) | Ingeniería, supervisión técnica | Qué componentes hay, cómo se hablan y qué decisiones son normativas |
| [01 · Mapa del monorepo](01-arquitectura/01-monorepo.md) | Quien toca el código por primera vez | Dónde vive cada fichero y qué comando lo construye y lo prueba |
| [02 · Instalación (Windows)](02-instalacion/README.md) | Quien monta el entorno desde cero | Requisitos, PostgreSQL, Redis, Anvil, `.env`, migraciones y comprobación final |
| [02 · Variables de entorno](02-instalacion/01-variables-de-entorno.md) | Operación, despliegue | Contrato de variables: obligatoriedad, ejemplo y consecuencia de que falte |
| [02 · Base de datos](02-instalacion/02-base-de-datos.md) | Operación, desarrollo | Esquema de 13 tablas, migraciones ordenadas, respaldo y restauración |
| [03 · Operación diaria](03-operacion/README.md) | Quien arranca y vigila el sistema | Orden de arranque, salud, diagnóstico rápido y rutinas |
| [03 · Despliegue y redespliegue](03-operacion/01-despliegue-y-redespliegue.md) | Responsable técnico | Despliegue canónico, bootstrap de roles, verificación con `cast`, redespliegue |
| [03 · E2E y verificación](03-operacion/02-e2e-y-verificacion.md) | Ingeniería, auditoría | Los cinco E2E on-chain, la carga y la recuperación, con su evidencia; y la quinta suite: la batería de pruebas de cartera |
| [03 · Incidentes](03-operacion/03-incidentes.md) | Guardia, operación | Runbook: síntoma → diagnóstico → acción → qué NO hacer |
| [04 · Mantenimiento](04-mantenimiento/README.md) | Ingeniería | Dónde se toca cada cosa, cómo se añade migración/ruta/prueba y qué guardianes hay |
| [04 · Seguridad](04-mantenimiento/01-seguridad.md) | Ingeniería, seguridad | Autenticación, roles, firma EIP-712, secretos y respuesta a una filtración |
| [04 · Rendimiento y cobertura](04-mantenimiento/02-rendimiento-y-cobertura.md) | Ingeniería, dirección técnica | Cómo se mide, qué se ha medido de verdad y qué huecos están declarados |
| [05 · Casos de uso](05-casos-de-uso/README.md) | Ingeniería, producto, auditoría | Los **34 casos de uso** uno a uno, en orden de iniciación, contra el código real (34 manuales en 9 bloques; el código rota `/admin/subastas` como **CU-48** sin manual propio — pendiente) |
| [05 · Brief del equipo](05-casos-de-uso/00-BRIEF-equipo-manuales.md) | Quien escriba o revise un manual | Reglas de estilo, plantillas, paleta de infografías y catálogo canónico de los 34 CU |
| 04 · Despliegue | Operación | Procedimiento vigente de Anlu ES en la [Propuesta de despliegue v2.0](../Propuesta_Despliegue_AnluES_v2.0.md); el manual del entorno anterior está retirado |
| [07 · Suites vNext](07-suites-vnext/README.md) | Personal del hotel, soporte e ingeniería | Mantenimiento y terminal, ama de llaves y suministros, daños y reclamaciones, gobernanza/firmas y recepción vNext (F4–F10) |
| [09 · Pruebas](09-pruebas/README.md) | Ingeniería, QA Web3, auditoría | Índice de TODAS las suites (E2E on-chain, carga, DR, a11y y batería de cartera) y tema dedicado a la **batería de pruebas de cartera** (`RepoPrueba/`): diseño, corrida 1009/1009 y hallazgo H-1 |

## Síntesis de entrega

La vista de conjunto de TODA la entrega (técnica, estructura, BD/contratos, cuentas operativas,
inyección, CU, batería de cartera y mejoras) está en el informe final:
[`docs/INFORME-ENTREGA.md`](../../docs/INFORME-ENTREGA.md). Los manuales lo enlazan como síntesis; el
detalle vivo sigue siendo este árbol y la [Propuesta de despliegue v2.0](../Propuesta_Despliegue_AnluES_v2.0.md).
El histórico del proyecto está archivado en [`Viejo/RepoTecnico/estado_proyecto.md`](../../Viejo/RepoTecnico/estado_proyecto.md).

## Requisitos previos (para cualquier manual)

**Node ≥ 24** · **pnpm 10** (`pnpm@10.32.1`) · **PostgreSQL 18** · **Redis-compatible ≥ 5 (7.x)** ·
**Foundry** (`forge`, `anvil`, `cast`) · red canónica **Anvil `chainId 31337`**: en operación, el
**Anvil global** de la plataforma Anlu ES en `vm-stateful-es` (`10.20.0.11:8545` en la red interna,
`https://rpc.tail528be9.ts.net/eth` para el navegador); en desarrollo local, un Anvil propio
en `http://127.0.0.1:8545` con la **misma cadena 31337** (registro vigente
[`packages/shared/deployments/31337.json`](../../packages/shared/deployments/31337.json)).
La red Besu de Codecrypto (`81234`) está **retirada** del código y de la operación (solo historia).
Comprueba con `node --version`, `pnpm --version`, `psql --version`, `forge --version`
y `cast chain-id --rpc-url http://127.0.0.1:8545` (debe devolver `31337`).

**Puertos**: web **3000**, worker **8787**, MCP **8788**, PostgreSQL **5432**, Redis **6379** (en
Anlu ES los puertos públicos los declara [`anlu.yaml`](../../anlu.yaml): `web` 4300, `worker` 4310,
`mcp` 4320, `monitor` 4330, `api` 4340).
Detalle de entornos y variables actuales: [`anlu.yaml`](../../anlu.yaml) y [`.env.example`](../../.env.example).
El documento de entornos anterior está archivado en
[`Viejo/RepoTecnico/entornos_globales.md`](../../Viejo/RepoTecnico/entornos_globales.md).

## Quiero hacer X → ve a este documento

| Quiero… | Documento |
|---|---|
| Montar el proyecto en una máquina Windows limpia | [02 · Instalación](02-instalacion/README.md) |
| Saber qué variable es obligatoria y qué pasa si falta | [02 · Variables de entorno](02-instalacion/01-variables-de-entorno.md) |
| Ver el esquema de datos o añadir una migración | [02 · Base de datos](02-instalacion/02-base-de-datos.md) |
| Desplegar el contrato por primera vez | [03 · Despliegue y redespliegue](03-operacion/01-despliegue-y-redespliegue.md) |
| Cambiar el contrato (el contrato es inmutable) | [03 · Despliegue y redespliegue](03-operacion/01-despliegue-y-redespliegue.md) § Redespliegue |
| Ejecutar los E2E on-chain y leer su evidencia | [03 · E2E y verificación](03-operacion/02-e2e-y-verificacion.md) |
| Ejecutar la batería de pruebas de cartera o leer sus hallazgos | [09 · Pruebas](09-pruebas/README.md) ([01 · Batería](09-pruebas/01-bateria-cartera.md) · [02 · Corrida y hallazgos](09-pruebas/02-corrida-hallazgos.md)) |
| Atender una alerta o un servicio caído | [03 · Incidentes](03-operacion/03-incidentes.md) |
| Arrancar/parar el sistema y comprobar salud | [03 · Operación diaria](03-operacion/README.md) |
| Añadir una ruta de API protegida o una prueba | [04 · Mantenimiento](04-mantenimiento/README.md) |
| Entender autenticación, roles o firma EIP-712 | [04 · Seguridad](04-mantenimiento/01-seguridad.md) |
| Reproducir las cifras de carga y de cobertura | [04 · Rendimiento y cobertura](04-mantenimiento/02-rendimiento-y-cobertura.md) |
| Saber por qué una pieza es como es | [`docs/adr/README.md`](../../docs/adr/README.md) |

## Reglas del repositorio que afectan a estos manuales

- **No se hace `push` sin orden explícita del responsable.** Los `.ps1` se mantienen en **ASCII puro**.
- **No se editan ficheros UTF-8 con `Get-Content -Raw`/`Set-Content`** (corrompe acentos).
- **No se ejecutan dos suites a la vez** en el mismo workspace, y los **E2E locales exigen el worker
  parado** (indexa el mismo contrato y pisa las filas que los guiones afirman).

---

*Manuales técnicos · creados en M9 · cada afirmación se puede seguir hasta el código, la prueba o el artefacto.*
