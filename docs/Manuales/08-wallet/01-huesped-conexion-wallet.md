# Conecta tu cartera al hotel

> Para el huésped. Aquí aprendes a instalar tu cartera digital, a ponerla en la red del hotel y a conectarla. Son unos cinco minutos. Conectar no te cobra nada.

## Empezar en 5 minutos

1. Instala una cartera (por ejemplo MetaMask) en tu navegador.
2. Abre la web del hotel.
3. Pulsa **Conectar wallet** y acepta en tu cartera.
4. Si la web dice **«Estás en la red equivocada»**, pulsa **Cambiar de red** y acepta.
5. Mira el botón: debe leerse **«Conectado: 0x…»** con tu dirección acortada.

## Paso a paso

### Parte 1: instalar la cartera

1. Abre la tienda de extensiones de tu navegador.
2. Busca **MetaMask**. Comprueba que es la extensión oficial.
3. Pulsa **Añadir** y sigue los pasos.
4. Crea una cartera nueva. Guarda las **12 palabras** de recuperación en papel, en un lugar seguro.
5. Nunca hagas una foto de las 12 palabras ni se las envíes a nadie.

### Parte 2: añadir la red del hotel

1. Pulsa el icono de tu cartera y abre el selector de redes.
2. Si ves la red del hotel en la lista, selecciónala.
3. Si no la ves, la web la añade por ti: al pulsar **Cambiar de red**, tu cartera te pide permiso para añadirla.
4. Acepta. La red se llama **Anvil Hotel Marina del Sol** (chainId 31337).

### Parte 3: conectar

1. Abre la web del hotel.
2. Pulsa **Conectar wallet**.
3. Si tienes varias carteras, elige la tuya en la lista.
4. Acepta el permiso en tu cartera. Conectar solo permite leer tu dirección.

> **Si tu cartera no aparece en la lista «Elige tu billetera», avisa a soporte: es un hallazgo
> conocido, no un problema de tu instalación.** Hay un error abierto (H-1, detectado por la batería
> de pruebas de cartera el 2026-11-18) por el que el selector nunca ofrece las carteras
> «inyectadas» sin anuncio propio: por ejemplo, la cartera del navegador de un móvil o una cartera
> antigua. Una cartera normal del navegador (como MetaMask) sí conecta, porque se anuncia sola.
> Mientras se corrige (**pendiente de confirmar**): conecta con la app de la cartera o con
> **WalletConnect** si el hotel lo tiene activado. Detalle técnico: el manual técnico `08-wallet/01`
> y los casos de uso CU-17 y CU-40.

<!-- GENERAR_IMAGEN: 01-conexion-flujo.svg -->
```mermaid
flowchart TD
  A[Abrir la web] --> B{¿Hay cartera?}
  B -- No --> C[Instalar cartera]
  C --> B
  B -- Sí --> D[Pulsar Conectar wallet]
  D --> E{¿Red correcta?}
  E -- No --> F[Cambiar de red y aceptar]
  F --> E
  E -- Sí --> G[Ver Conectado: dirección acortada]
```

### Parte 4: ver tu dirección

1. Mira el botón de la cabecera.
2. Verás algo como **Conectado: 0x1234…abcd**. Son los primeros y últimos caracteres de tu dirección.
3. El punto verde significa que estás conectado.

> Esa dirección es **tuya**. La de ejemplo de este manual no es real: no la uses.

### Parte 5: dinero de prueba (faucet)

El **faucet** es un grifo que da dinero de prueba. No vale nada fuera del entorno de pruebas.

1. Con la cartera conectada y en la red correcta, busca el botón **Conseguir ETH de prueba**.
2. Púlsalo y acepta en tu cartera.
3. Espera unos segundos. Verás **«¡Listo! Recibiste ETH de prueba en tu wallet.»**
4. Solo puedes pedirlo **una vez cada 24 horas**.

> El botón solo aparece si el entorno de pruebas lo tiene configurado. La dirección del grifo está
> **confirmada** y se verifica en la cadena; la tienes en el manual 03.
>
> **Dónde está el dinero de prueba (aclaración 2026-11-18).** En la cadena vigente (la global del
> despliegue) el ETH de prueba vive en las **cuentas de la plataforma** y en el **grifo**: un
> contrato con saldo 100 ETH que reparte **30 ETH** por petición, verificado ese día en la cadena.
> Las cuentas «clásicas» de Anvil que verás en tutoriales están a **0** en esta cadena: no son de la
> plataforma y no tienen saldo. No existe ningún grifo HTTP externo: si el botón no aparece, quien
> gestiona el entorno puede recargar tu cartera a mano desde la cadena.

<!-- GENERAR_IMAGEN: 01-faucet.svg -->
```mermaid
sequenceDiagram
  participant H as Huésped
  participant W as Web del hotel
  participant C as Cartera
  participant F as Faucet
  H->>W: Pulsa Conseguir ETH de prueba
  W->>C: Pide firma
  C->>H: Muestra la petición
  H->>C: Acepta
  C->>F: Envía la petición
  F-->>W: Envía ETH de prueba
  W-->>H: ¡Listo! Recibiste ETH de prueba
```

## Si algo no funciona

- **«No detectamos una wallet web3.»** No tienes cartera instalada, o está desactivada en este navegador. Instálala y recarga la página.
- **«Estás en la red equivocada.»** Pulsa **Cambiar de red** y acepta en tu cartera.
- **«Tu wallet aún no tiene esta red.»** Acepta añadirla cuando tu cartera te lo pida y repite el cambio.
- **«Has cancelado el cambio de red.»** Vuelve a pulsar **Cambiar de red** y acepta.
- **«No se pudo cambiar de red.»** Cambia la red a mano desde tu cartera y vuelve a intentarlo.
- **Pulsas conectar y no pasa nada.** Tu cartera puede estar bloqueada. Desbloquéala y vuelve a pulsar.
- **Tu cartera no aparece en la lista «Elige tu billetera».** Si es una cartera del navegador de un
  móvil (webview) o una cartera antigua, puede ser el hallazgo conocido H-1: no es culpa tuya.
  Conecta con la app de la cartera o con MetaMask normal, y avisa a soporte para que lo registre.
- **No ves el botón «Conseguir ETH de prueba».** Revisa que la cartera está conectada, que estás en la red correcta y que el entorno lo tiene activado.
- **«Ya solicitaste ETH hace poco.»** Espera a la hora que indica el mensaje.
- **«El faucet se ha quedado sin fondos.»** Avisa al personal del hotel. No lo puedes arreglar tú.
- **Conectas otra cartera y no ves tus noches.** Las noches pertenecen a la dirección. Conecta la cartera con la que compraste.

## Preguntas rápidas

- **¿Conectar me cuesta dinero?** No. Solo da permiso para leer tu dirección.
- **¿Me piden firmar al conectar?** No. La firma llega al comprar, no al conectar.
- **¿Necesito contraseña de la web?** No. Tu cartera es tu identidad.
- **¿Puedo pedir el dinero de prueba para otra persona?** No. Siempre va a la cartera que firma.
- **¿Qué pasa con mi frase de 12 palabras?** Guárdala tú. La web del hotel nunca te la pide.
