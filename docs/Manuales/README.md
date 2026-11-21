# Manuales del Hotel Marina del Sol (versión fácil)

> **Proyecto**: Hotel Marina del Sol — noches de hotel que se venden como piezas digitales
> (NFT) sobre una cadena de bloques.
> **Qué es esta carpeta**: la versión **literal** de los manuales técnicos, escrita en lenguaje
> sencillo para cualquier persona, no solo para programadores.
> **Manual de referencia (técnico)**: [`RepoTecnico/Manuales/README.md`](../../RepoTecnico/Manuales/README.md).

## Empezar en 5 minutos

Si solo quieres comprobar que el sistema está vivo (entorno real de Google Cloud), haz esto:

1. Abre la **web del hotel**: <https://hotel-mcp-web-173076294289.europe-west1.run.app>.
   Debe cargar el catálogo de habitaciones.
2. Abre la **salud del worker**: <https://hotel-mcp-worker-173076294289.europe-west1.run.app/health>.
   Debe decir `ok`, con `lag 0` y `emailDegraded=false`.
3. Abre la **salud del MCP**: <https://hotel-mcp-mcp-173076294289.europe-west1.run.app/health>.
   Debe decir `ok`.
4. Comprueba que la **cadena avanza**, en una terminal:

   ```bash
   cast chain-id --rpc-url https://hotel-anvil-proxy-173076294289.europe-west1.run.app
   cast block-number --rpc-url https://hotel-anvil-proxy-173076294289.europe-west1.run.app
   ```

   El `chain-id` debe ser `31337` y el número de bloque debe subir cada pocos segundos.

Si las 4 comprobaciones salen bien, el entorno está operativo.
Si alguna falla, ve al manual de operación y su guía de incidencias (tabla de abajo).

## Qué hay aquí y para quién es

| Manual | Para quién | Qué te explica |
|---|---|---|
| [01 · Arquitectura](01-arquitectura/README.md) | Todo el mundo, con detalle | Qué piezas forman el sistema y cómo se hablan entre ellas |
| [01 · Mapa del proyecto](01-arquitectura/01-monorepo.md) | Quien abre el código por primera vez | Dónde vive cada cosa y qué comando lo construye y lo prueba |
| [02 · Instalación desde cero](02-instalacion/README.md) | Quien monta el sistema en un ordenador (Windows) | Requisitos, base de datos, Redis, cadena local y comprobación final |
| [02 · Variables de entorno](02-instalacion/01-variables-de-entorno.md) | Operación | Qué ajustes hay que poner, cuáles son obligatorios y qué pasa si falta uno |
| [02 · Base de datos](02-instalacion/02-base-de-datos.md) | Operación | Qué tablas guarda, cómo se copian y cómo se restauran |
| [03 · Operación diaria](03-operacion/README.md) | Quien arranca y vigila el sistema | Orden de arranque, revisiones de salud y rutinas de cada día |
| [03 · Despliegue y redespliegue](03-operacion/01-despliegue-y-redespliegue.md) | Responsable técnico | Cómo se publica el contrato y qué hacer cuando cambia |
| [03 · E2E y verificación](03-operacion/02-e2e-y-verificacion.md) | Ingeniería y auditoría | Las pruebas de punta a punta y cómo leer sus resultados |
| [03 · Incidentes](03-operacion/03-incidentes.md) | Guardia de operación | Qué hacer cuando algo falla: síntoma → diagnóstico → acción → qué NO hacer |
| [04 · Mantenimiento](04-mantenimiento/README.md) | Ingeniería | Dónde se cambia cada cosa y qué reglas no se pueden romper |
| [04 · Seguridad](04-mantenimiento/01-seguridad.md) | Ingeniería y seguridad | Cómo entran los operadores, qué se protege y qué hacer ante una filtración |
| [04 · Rendimiento y cobertura](04-mantenimiento/02-rendimiento-y-cobertura.md) | Dirección técnica | Qué se ha medido de verdad y qué queda sin medir |
| [04 · Despliegue en GCP · Entorno txbarlovento](04-Despliegue/09-entorno-txbarlovento.md) | Responsable técnico | Cómo está montado el entorno real de Google Cloud (release `v4-txblv-9`) |
| [09 · Pruebas](09-pruebas/README.md) | Todo el mundo, con detalle | Todas las pruebas del sistema, incluida la **batería de cartera** (nueva): qué se probó, qué pasó y qué significa cada resultado |

También existen los manuales de [05 · Casos de uso](05-casos-de-uso/README.md),
[06 · Huésped](06-huesped/README.md), [07 · Suites vNext](07-suites-vnext/README.md) y
[08 · Wallet](08-wallet/README.md).

## Síntesis de la entrega

La vista de conjunto de toda la entrega (técnica, estructura, base de datos y contratos, cuentas
operativas, inyección, casos de uso, batería de cartera y mejoras) está en el informe final:
[`docs/INFORME-ENTREGA.md`](../INFORME-ENTREGA.md). Los manuales lo enlazan como síntesis; el
detalle vivo sigue siendo cada manual.

## Tres ideas clave (léelas antes que nada)

1. **La cadena de bloques es la verdad.** La base de datos es solo un índice que se puede
   reconstruir. Si una cifra no cuadra, manda la cadena.
2. **La red de pruebas es Anvil, con el identificador 31337.** En operación es un Anvil
   "global" en una máquina externa (`vm-blockchain`), al que se llega por un proxy;
   en un ordenador de desarrollo se arranca otro Anvil local con el **mismo** 31337.
   La red antigua Besu de Codecrypto (81234) está **retirada**: solo se menciona como historia.
3. **El dinero de prueba lo daba el grifo de la cadena** (un contrato on-chain), no una web
   externa. El grifo web antiguo de Codecrypto está **eliminado** y en el despliegue vigente
   (2026-11-19) **tampoco hay contrato de grifo**: RF-19 sigue pendiente de desplegar.

## Palabras que verás por todos los manuales

| Palabra | Qué significa aquí |
|---|---|
| **Noche (NFT)** | Una noche de una habitación concreta, guardada como pieza digital en la cadena |
| **Cadena / Anvil** | El "libro de cuentas" donde se apuntan minteos, ventas y check-ins |
| **Worker** | Un programa servidor que escucha la cadena, prepara correos y quema noches caducadas |
| **MCP** | El motor de reglas y consultas que usa el asistente de la web |
| **Grifo (faucet)** | Contrato que entrega ETH de prueba para pagar las transacciones |
| **Salud (`/health`)** | Página que responde `ok` o `DEGRADED` según el estado de cada pieza |

---

*Versión literal de los manuales técnicos · actualizada a la release vigente `v4-txblv-9`
(2026-11-18), con el tema nuevo [09 · Pruebas](09-pruebas/README.md) · las afirmaciones se pueden
seguir hasta su manual técnico.*
