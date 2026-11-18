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
| Contrato de noches (HotelNights) | `0xC28A41F67436047D26bEa3C167eEd56A9cA80866` | Se usa en la web, no la copias a mano | Registro 31337 (bloque 112677). **Verificada** el 2026-11-15 y re-verificada el 2026-11-18 |
| Grifo de pruebas (faucet) | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` | Botón «Conseguir ETH de prueba» | Registro 31337. **Verificada**: saldo 100 ETH y **30 ETH por petición** (re-verificado 2026-11-18) |
| Contrato de subastas (NightAuction) | `0x74Cfa4576797Ca3430F6bF236BcBb251DF4a9b1e` | Subastas de noches premium | Registro 31337 (bloque 112785). Enlazado al contrato de noches |
| Cuenta de titular / tesorería | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | Cuenta 0 de la plataforma (acct0) | **Verificado on-chain 2026-11-18**: es el `owner()` del contrato y lleva el rol de tesorería |
| Tu dirección de cartera | La que muestra tu cartera (empieza por `0x`) | Tu cartera y el botón de la cabecera | La tuya |

## Roles verificados de las cuentas de la plataforma (2026-11-18)

La plataforma **no usa** las cuentas clásicas de Anvil de los tutoriales (las de «test…junk»):
en la cadena vigente están a **0 ETH**. Las cuentas operativas salen del mnemonic propio de la
plataforma, y sus claves están en un documento de credenciales **fuera del repositorio**: no se
copian claves ni contraseñas en los manuales. Roles comprobados en la cadena con `cast`:

| Cuenta | Dirección | Qué hace | Estado |
|---|---|---|---|
| acct0 | `0xb4eCE9a93c2d400e4322EfFF9Ae9dA284aD200DF` | **Tesorería** (TREASURER_ROLE): desplegó el contrato y es su dueño | Verificado |
| acct1 | `0x9423e32e170E36dD5B33819629fB33bdaAA15cEF` | **Administrador**: jefe de todo (DEFAULT_ADMIN_ROLE), acuña noches (MINTER_ROLE), pausa la venta (PAUSER_ROLE) y también lleva tesorería | Verificado |
| acct2 | `0x89Dd06d6f8b0CC425Eff702fE7b026e829AB4eBe` | **Quemador** (BURNER_ROLE): retira noches de la circulación | Verificado |
| acct3 | `0xc4d47529Cf91Fab4dF069D2014C9B11065FdFB41` | **Recepción** (RECEPTION_ROLE): gestiona entradas, salidas y cargos | Verificado |
| acct4–acct9 | (seis cuentas más del mismo mnemonic) | **Huéspedes simulados**: sin ningún rol en el contrato, sirven para probar compras | Verificado |

> **Saldos (2026-11-18, tarde):** cada cuenta operativa tiene unos **10 ETH** de prueba (algunas
> gastaron céntimos de gas y están a 9,999… o 9 ETH). Es el dinero de práctica del entorno.
> Registro completo del mapeo y de la recarga de saldos: `RepoTecnico/BaseOperaciones/cuentas_anvil.md`.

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
  `cast` (devuelven bytecode, no `0x`). El 2026-11-18 se re-verificó todo contra la cadena: dueño,
  roles y saldos (ver la tabla de roles de arriba).
- La red histórica de la plataforma anterior (Codecrypto Besu, chainId 81234) es **otra red
  distinta**: no mezcles sus direcciones con las de la red vigente (Anvil, 31337).
- Si una dirección de la tabla no coincide con lo que ves en la cadena, **no operes**: pregunta al
  equipo antes de enviar nada.

## Si algo no funciona

- **La web no muestra tu dirección.** Conecta la cartera de nuevo y revisa que estás en la red correcta.
- **Tu cartera dice que la red no existe.** Cambia a la red de la tabla; la web la añade si hace falta.
- **Dudas sobre una dirección.** No la uses. Pregunta al personal del hotel.

## Preguntas rápidas

- **¿Qué dirección doy para recibir noches?** La de tu cartera. Nunca la de la tabla.
- **¿De dónde sale el ETH de prueba?** Del grifo de la tabla (un contrato de la cadena con 100 ETH de saldo; reparte 30 ETH por petición y deja esperar 24 horas entre peticiones); solo funciona en la red de pruebas. Fuera de la web, quien gestiona el entorno lo entrega a mano desde la cadena.
- **¿La red de desarrollo es la del hotel real?** No. Es la de pruebas.
