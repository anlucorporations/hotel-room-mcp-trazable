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
| Nombre de la red | Codecrypto Besu (Anvil dev) |
| Identificador de red (chainId) | 81234 |
| Dirección del servidor (RPC) | `http://127.0.0.1:8545` |
| Moneda | ETH (de prueba) |

> Esta red es la de **pruebas**. El dinero no vale nada fuera de ella.

## Tabla: qué dirección copiar y dónde

| Qué es | Dirección (red de desarrollo) | Dónde la ves | Estado |
|---|---|---|---|
| Contrato de noches (HotelNights) | `0x5FbDB2315678afecb367f032d93F642f64180aa3` | Se usa en la web, no la copias a mano | Dirección por defecto en el código de desarrollo. **Pendiente de confirmar** frente al registro 31337 |
| Grifo de pruebas (faucet) | `0xEA3243BABecD91ab0D0Dc4D8fc7A97828DF7a030` | Botón «Conseguir ETH de prueba» | **Pendiente de confirmar** |
| Cuenta de titular / tesorería | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | Cuenta de prueba de Anvil (scripts de desarrollo) | Dirección de desarrollo; **pendiente de confirmar** su rol en el hotel |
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
- El faucet tiene **dos direcciones** en los registros técnicos (`0xEA32…a030` y `0xffA2…bEedD`, esta última como dirección del registro 31337). Por eso figura como **pendiente de confirmar**. No elijas una sola sin preguntar al equipo.
- El contrato de noches también tiene un valor distinto en el registro 31337 (`0xffA2…bEedD`). Está **pendiente de confirmar**.

## Si algo no funciona

- **La web no muestra tu dirección.** Conecta la cartera de nuevo y revisa que estás en la red correcta.
- **Tu cartera dice que la red no existe.** Cambia a la red de la tabla; la web la añade si hace falta.
- **Dudas sobre una dirección.** No la uses. Pregunta al personal del hotel.

## Preguntas rápidas

- **¿Qué dirección doy para recibir noches?** La de tu cartera. Nunca la de la tabla.
- **¿Por qué el faucet está pendiente?** Hay dos direcciones distintas en los registros. El equipo debe confirmar cuál es la correcta.
- **¿La red de desarrollo es la del hotel real?** No. Es la de pruebas.
