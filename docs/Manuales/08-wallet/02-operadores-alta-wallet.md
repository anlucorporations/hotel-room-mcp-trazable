# Da de alta la wallet de tu rol

> Para jefes de mantenimiento y ama de llaves. Aquí aprendes qué es una wallet de rol, cómo se da de alta y cómo guardar su respaldo. Necesitas permiso del dueño del hotel.

## Empezar en 5 minutos

1. Pide al dueño tu **dirección de wallet** (la que empieza por `0x`).
2. El dueño entra en **Sistemas → Wallets** y asigna tu rol.
3. Firma la operación con tu cartera cuando te la pidan.
4. Comprueba que tu rol aparece como **activo** en el panel.
5. Guarda tu frase de 12 palabras en un lugar seguro.

## Qué es una wallet de rol

Una **wallet de rol** es una cartera digital ligada a un cargo del hotel. Por ejemplo:

- **Jefe de mantenimiento**: puede dar de alta y cerrar incidencias de mantenimiento.
- **Ama de llaves**: puede gestionar la limpieza y la entrega de habitaciones.
- **Respaldo del titular**: una segunda cartera que puede actuar si la principal se pierde.

El rol queda **escrito en la red**. Por eso el sistema comprueba en la red que el rol está activo antes de darlo por bueno.

## Paso a paso

### Parte 1: preparar tu cartera

1. Instala tu cartera y crea una cuenta nueva solo para el trabajo.
2. Guarda las 12 palabras de recuperación. No las compartas.
3. Copia tu dirección (empieza por `0x`). Ver el manual 03.

### Parte 2: alta del rol (lo hace el dueño)

1. El dueño entra con su usuario y contraseña en el panel.
2. Va a **Sistemas**, luego **Wallets**.
3. Elige tu **usuario**, tu **rol** y pega tu **dirección**.
4. Pulsa **Asignar** y firma con la cartera del dueño.
5. Cuando la red confirme la operación, el sistema marca tu rol como activo.

<!-- GENERAR_IMAGEN: 02-alta-rol.svg -->
```mermaid
flowchart LR
  A[Pides tu dirección] --> B[Dueño elige usuario y rol]
  B --> C[Dueño firma]
  C --> D[La red confirma]
  D --> E{¿Rol activo en la red?}
  E -- Sí --> F[Rol activo en el panel]
  E -- No --> G[Revisar con el dueño]
```

### Parte 3: respaldo del titular

Cada rol debe tener un **respaldo**: una segunda cartera que puede actuar si la principal no está disponible.

1. Pide al dueño que asigne el rol de **respaldo** (`OWNER_BACKUP`).
2. Guarda la dirección del respaldo en un papel junto a la del titular.
3. Prueba el respaldo una vez al año, con una operación sin importancia.

### Parte 4: guardar tu frase de recuperación

1. Escribe las 12 palabras en papel, en el orden exacto.
2. Guárdalo en un lugar seguro, separado de tu móvil y de tu ordenador.
3. Si la pierdes, no se puede recuperar. Quien la tenga puede actuar como tú.

<!-- GENERAR_IMAGEN: 02-respaldo.svg -->
```mermaid
flowchart TD
  A[Wallet principal del rol] --> B[Frase de 12 palabras en papel]
  A --> C[Dirección de respaldo anotada]
  C --> D[Respaldo asignado por el dueño]
  D --> E[Prueba anual]
```

## Si algo no funciona

- **«La wallet no tiene el rol activo en la cadena.»** La operación no se ha confirmado todavía. Espera y revisa de nuevo, o pide al dueño que compruebe la firma.
- **«El rol sigue activo en la cadena.»** Para dar de baja una wallet, primero hay que revocar el rol en la red.
- **No aparece tu rol en el panel.** Recarga la página. Si sigue sin salir, pide al dueño que lo revise.
- **Perdiste la cartera o la frase.** Avisa al dueño de inmediato. Él revocará el rol y asignará uno nuevo.

## Preguntas rápidas

- **¿Puedo tener dos roles con la misma wallet?** No conviene. Pide una wallet por rol.
- **¿Quién asigna el rol?** Solo el dueño del hotel.
- **¿Hace falta contraseña de la web?** Sí, la de tu usuario en el panel. La cartera firma las operaciones.
- **¿Quién ve mi frase?** Nadie. Solo tú. Nunca la escribas en la web.
