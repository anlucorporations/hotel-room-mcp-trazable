# Guion de Audio Overview — Hotel Marina del Sol

> **Proyecto**: `hotel-room-mcp-trazable` · **Versión**: `v0.1.3-dirty`
> **Fecha serial**: 20261220 · **Duración estimada**: 7–10 minutos
> **Optimizado para**: NotebookLM Audio Overview o síntesis de voz
> **Formato**: diálogo entre dos anfitriones

---

## Anfitriones

- **Anfitrión 1**: visión estratégica y de negocio
- **Anfitrión 2**: claridad operativa y técnica

---

## Bloque 1 — Resumen ejecutivo comercial (≈ 300–600 palabras)

**Anfitrión 1**: Hola, bienvenidos. Hoy hablamos del Hotel Marina del Sol, un pequeño hotel de 50 habitaciones en Alicante que está transformando la forma en que vende sus noches. El problema es clásico: cada noche vacía es un ingreso perdido para siempre, y los portales de reservas se llevan comisiones elevadas. Además, si un cliente no puede usar su reserva, no tiene forma sencilla de recuperarla ni cederla a otro.

**Anfitrión 2**: Exacto. Y la solución del Marina del Sol es convertir cada noche de hotel en un activo digital que el cliente posee realmente. Puede usarla, regalarla o revenderla de forma segura. Y cada vez que se revenda, el hotel recibe automáticamente un porcentaje, creando un nuevo flujo de ingresos recurrente sin depender exclusivamente de intermediarios.

**Anfitrión 1**: Eso suena interesante, pero ¿cómo funciona en la práctica para el cliente?

**Anfitrión 2**: Es muy sencillo. El cliente compra su noche directamente en la web del hotel. Recibe un título digital que puede gestionar desde su dispositivo móvil. Si ya no necesita la noche, la pone en reventa de forma segura y el hotel recibe automáticamente su parte. Todo esto funciona sobre una plataforma desplegada y operativa, con acceso al back-office protegido por doble factor de autenticación.

**Anfitrión 1**: Entonces el hotel gana no solo con la venta inicial, sino con cada reventa posterior. Eso cambia completamente la economía del negocio.

**Anfitrión 2**: Exactamente. Y lo mejor es que la plataforma ya está operativa en entorno de staging, con todos sus servicios funcionando y contratos verificados en cadena. Es una solución real, no un concepto.

**Anfitrión 1**: ¿Y qué se necesita para empezar a operar?

**Anfitrión 2**: El camino es gradual. Primero se da de alta el inventario de habitaciones en la plataforma. Luego se activa la venta directa desde la web del hotel. Finalmente se habilita el mercado de reventa. Cada paso genera valor por sí solo.

**Anfitrión 1**: Muy bien. Entonces el llamado a la acción es claro: agenda una demostración, solicita un piloto con algunas habitaciones y comienza a convertir cada noche vacía en un ingreso recuperable.

---

## Bloque 2 — Guía rápida de arranque para talleres (≈ 450–900 palabras)

**Anfitrión 2**: Ahora pasemos a la parte práctica. Si eres desarrollador y quieres poner esta plataforma en marcha, aquí tienes la guía rápida. Lo primero que necesitas es tener Node.js versión 24 o superior, pnpm 10.32.1 y Docker instalados en tu máquina.

**Anfitrión 1**: ¿Y después de tener esas herramientas, qué hago?

**Anfitrión 2**: Clonas el repositorio del proyecto, que se llama hotel-room-mcp-trazable, y ejecutas el comando de validación con anlu-deploy. Este comando revisa que el manifiesto de despliegue y el archivo de composición estén correctos antes de levantar cualquier cosa.

**Anfitrión 1**: ¿Y si todo está bien, qué sigue?

**Anfitrión 2**: Ejecutas el comando de despliegue con anlu-deploy up. Esto construye y levanta cinco servicios: la web, el worker, el servidor MCP, el monitor y un sidecar de API. También crea o actualiza la base de datos y el rol del proyecto, y publica las rutas públicas en el nodo de acceso del proyecto.

**Anfitrión 1**: ¿Cómo sé si todo funcionó correctamente?

**Anfitrión 2**: Ejecutas el comando de estado con anlu-deploy status. Debes ver que el estado es ok y que los cinco servicios reportan salud correcta. También puedes probar los endpoints públicos: la salud de la web, la salud de la API y la salud del MCP deben responder con código 200.

**Anfitrión 1**: ¿Y la cadena de bloques? ¿Cómo sé que está bien?

**Anfitrión 2**: La plataforma usa una cadena Anvil global con identificador 31337. Puedes consultar el número de bloque actual con la herramienta cast y verificar que los contratos inteligentes tengan código desplegado. Los contratos principales son HotelNights, HotelOperations y NightAuction, cada uno con su dirección y bloque de despliegue registrado.

**Anfitrión 1**: ¿Y qué pasa con los datos? ¿Ya hay habitaciones cargadas?

**Anfitrión 2**: No, la plataforma está en estado virgen. No hay habitaciones, ni noches, ni ventas todavía. Para poblarla, necesitas ejecutar el script de inyección de datos, pero antes debes asignar roles y fondear las billeteras que firmarán operaciones en la cadena. Es un paso importante que no se puede saltar.

**Anfitrión 1**: Entiendo. Entonces el desarrollador debe verificar el despliegue, revisar la cadena y preparar las billeteras antes de cargar datos.

**Anfitrión 2**: Exactamente. Y para ejecutar las pruebas, usas el comando pnpm verify, que ejecuta lint, typecheck y tests unitarios. En la última pasada, todas las tareas pasaron correctamente: más de dos mil pruebas unitarias y doscientos dos pruebas de contratos inteligentes.

**Anfitrión 1**: ¿Qué pasa si algo falla durante el despliegue?

**Anfitrión 2**: Los errores más comunes son que el worker no pueda conectar a Redis, que la cabeza de cadena esté detrás del bloque de despliegue, o que un endpoint público no responda. En cada caso, la solución es verificar que los servicios de estado estén ejecutándose, que la cadena Anvil esté activa, y que el nodo de acceso tenga las rutas publicadas correctamente.

**Anfitrión 1**: Gracias por la guía. ¿Dónde puedo encontrar más información?

**Anfitrión 2**: En el repositorio tienes la propuesta de despliegue vigente, los manuales de operación por tema, los requisitos del sistema y los documentos de base de operaciones. Toda la documentación técnica está actualizada con los datos del entorno real.

**Anfitrión 1**: Perfecto. Con esto ya tenemos todo lo necesario para empezar a trabajar con el Hotel Marina del Sol.

---

**Fin del guion de audio.** Duración estimada: 7–10 minutos. Total de palabras: aproximadamente 1,100.
