# Direcciones y redes: qué copiar y dónde

> Para todos. Aquí ves qué dirección copiar en cada caso y cómo no confundir una dirección de ejemplo con una real.

## Empezar en 5 minutos

1. Mira la tabla de abajo y busca lo que necesitas.
2. Copia la dirección **completa** (empieza por `0x` y tiene 42 caracteres).
3. Pégala con cuidado. Revisa el principio y el final antes de enviar nada.
4. Si la dirección no coincide con la de la tabla, **no la uses**.

## Red de desarrollo

| Dato | Valor |
|---|---|
| Nombre de la red | Anvil del entorno de pruebas (vm-blockchain) |
| Identificador de red (chainId) | 31337 |
| Dirección del servidor (RPC) | `https://hotel-anvil-proxy-173076294289.europe-west1.run.app` |
| Moneda | ETH (de prueba) |

> Esta red es la de **pruebas**. El dinero no vale nada fuera de ella.

## Tabla: qué dirección copiar y dónde

| Qué es | Dirección (entorno de pruebas) | Dónde la ves | Estado |
|---|---|---|---|
| Contrato de noches (HotelNights) | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` | Se usa en la web, no la copias a mano | Registro 31337 (bloque 112677). **Verificada** el 2026-11-15 |
| Grifo de pruebas (faucet) | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` | Botón «Conseguir ETH de prueba» | Registro 31337. **Verificada** con `cast code` |
| Cuenta de titular / tesorería | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | Cuenta 0 del Anvil del entorno | Dueña del despliegue; admin revocado tras el deploy |
| Tu dirección de cartera | La que muestra tu cartera (empieza por `0x`) | Tu cartera y el botón de la cabecera | La tuya |

<!-- GENERAR_IMAGEN: 03-direcciones.svg -->
```mermaid
flowchart LR
  A[Necesitas una dirección] --> B{¿Es tuya?}
  B -- Sí --> C[Copia desde tu cartera]
  B -- No --> D{¿Está en la tabla?}
  D -- Sí --> E[Copia la de la tabla]
  D -- No --> F[No la uses: pregunta al hotel]
```

## Aviso: no confundas direcciones

- Las direcciones de **ejemplo** de estos manuales (como `0x1234…abcd`) **no son reales**. No las copies.
- Una dirección real tiene **42 caracteres**. Si tiene menos o más, está mal copiada.
- Antes de enviar dinero, compara el **principio** y el **final** de la dirección con la de la tabla.
- Las dudas sobre el faucet y el contrato de noches quedaron resueltas el 2026-11-15: el registro
  `packages/shared/deployments/31337.json` es la única fuente, y sus direcciones se verificaron con
  `cast` (devuelven bytecode, no `0x`).
- La red histórica de la plataforma anterior (Codecrypto Besu, chainId 81234) es **otra red
  distinta**: no mezcles sus direcciones con las de la red vigente (Anvil, 31337).

## Si algo no funciona

- **La web no muestra tu dirección.** Conecta la cartera de nuevo y revisa que estás en la red correcta.
- **Tu cartera dice que la red no existe.** Cambia a la red de la tabla; la web la añade si hace falta.
- **Dudas sobre una dirección.** No la uses. Pregunta al personal del hotel.

## Preguntas rápidas

- **¿Qué dirección doy para recibir noches?** La de tu cartera. Nunca la de la tabla.
- **¿De dónde sale el ETH de prueba?** Del grifo de la tabla (un contrato de la cadena); solo funciona en la red de pruebas.
- **¿La red de desarrollo es la del hotel real?** No. Es la de pruebas.
