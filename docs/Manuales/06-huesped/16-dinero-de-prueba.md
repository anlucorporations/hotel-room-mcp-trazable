# Consigue dinero de prueba (solo en el entorno de pruebas)

> Es para el entorno de pruebas del hotel, no para el hotel real.
> Sirve para practicar compras y reventas con dinero que no vale nada.

## Empezar en 5 minutos

1. Conecta tu cartera y ponte en la red de la aplicación.
2. Busca el botón **Conseguir ETH de prueba**.
3. Púlsalo y firma con tu cartera.
4. Espera unos segundos y mira tu saldo.

## Paso a paso

1. Entiende primero qué es esto: es dinero de mentira, de una red de pruebas. Es como el dinero del Monopoly. No se puede cambiar por euros ni sirve fuera de este entorno.
2. Conecta tu cartera (la aplicación del móvil que guarda tus llaves) y comprueba que estás en la red correcta. Si estás en otra red, el botón no aparece: cámbiala primero.
3. Busca el botón **Conseguir ETH de prueba**. Lo tienes arriba, junto a tu cartera conectada; también dentro del menú de la cartera, abajo del todo; y en el aviso de saldo insuficiente, cuando intentas reservar y no te llega.
4. Pulsa **Conseguir ETH de prueba**.
5. Tu cartera te pide una firma. Revisa lo que vas a firmar y confirma.
6. El botón te va contando el estado: primero **Enviando ETH de prueba…**, después la confirmación de la red.
7. Si sale bien, verás este aviso: **«¡Listo! Recibiste ETH de prueba en tu wallet.»**
8. Mira tu saldo: habrá subido justo la cantidad que reparte el grifo, ni más ni menos. En el entorno de desarrollo son **30 ETH de prueba**.
9. Ya puedes usar ese saldo para firmar compras y reventas de práctica.
10. Cada cartera puede pedirlo **una vez cada 24 horas**.
11. Si vuelves a pulsar antes de tiempo, el sistema te dirá a qué hora puedes pedirlo otra vez.
12. Mientras el grifo no tenga dinero para una entrega, el botón se queda desactivado y pone **Faucet sin fondos**.

### Cosas que conviene saber

- La cantidad es fija. No la eliges tú.
- El grifo paga siempre a la cartera que firma. No puedes pedirlo para otra persona.
- En el hotel real (producción) este botón no existe: no se despliega.
- Si no ves el botón, es que este entorno no lo tiene configurado.
- La hora que te dice para volver a pedirlo es la de tu reloj, así que puede ir con unos segundos de diferencia.
- **Vigencia (2026-11-18):** el grifo del despliegue es un contrato verificado en la cadena, con
  100 ETH de saldo y 30 ETH por petición. No existe ningún grifo HTTP externo: si el botón no
  aparece, quien gestiona el entorno puede recargar tu cartera a mano desde la cadena. El dinero de
  prueba de la red vigente vive en las cuentas de la plataforma y en este grifo; las cuentas
  «clásicas» de Anvil de los tutoriales están a cero en esta red.

## Si algo no funciona

- **No aparece el botón.** Puede ser por tres motivos: este entorno no tiene grifo, no tienes la cartera conectada o estás en otra red. Conecta la cartera y cambia a la red de la aplicación.
- **«Faucet sin fondos»** o **«El faucet se ha quedado sin fondos. Avisa al operador para que lo recargue.»** El grifo se ha quedado sin dinero. No es culpa tuya: avisa a quien gestiona el entorno de pruebas.
- **El botón está gris y no responde.** O el grifo no tiene fondos, o ya hay una petición en marcha. Espera unos segundos y vuelve a mirar.
- **«Ya solicitaste ETH hace poco. Vuelve a intentarlo a partir de las {hora}.»** Ya lo pediste y aún no han pasado 24 horas. Espera a la hora que te indica.
- **«No se pudo enviar ETH de prueba. Inténtalo de nuevo en unos segundos.»** La operación no salió. Espera unos segundos y vuelve a intentarlo.
- **Cancelas la firma en tu cartera.** No se envía nada. Vuelve a pulsar el botón y firma esta vez.
- **Firmas y no llega nada.** A veces la red tarda un poco en reflejarlo. Espera un momento y refresca la página.
- **El saldo sube menos de lo que esperabas.** La cantidad del grifo es fija, no la eliges tú. Mira la cantidad configurada en este entorno.

## Preguntas rápidas

- **¿Esto es dinero de verdad?** No. Es dinero de una red de pruebas: no se cambia por euros ni sirve fuera de ese entorno.
- **¿Cuánto me dan?** En el entorno de desarrollo, 30 ETH de prueba por cartera. La cantidad es fija.
- **¿Cada cuánto puedo pedirlo?** Una vez cada 24 horas por cartera.
- **¿Puedo pedirlo para otra persona?** No. El grifo siempre paga a la cartera que firma la petición.
- **¿Esto existe en el hotel real?** No. En producción no se despliega: el botón no aparece.
- **¿Para qué me sirve?** Para pagar las comisiones y practicar compras y reventas sin arriesgar dinero de verdad.
- **¿Me lo pueden quitar?** No hay una opción para quitártelo; es dinero de pruebas y no vale nada, pero te sirve para practicar.
