# Guion Audio Overview — Hotel Marina del Sol

> **Fecha:** 19/11/2026 · **Proyecto:** `hotel-room-mcp-trazable` · **Release en producción:** `v4-txblv-10`
> **Formato:** diálogo a dos voces para NotebookLM Audio Overview o síntesis de voz · **Duración objetivo:** 8–9 minutos
> **Web:** https://hotel-mcp-web-szrmcf2hja-ew.a.run.app

---

## Bloque 1 — Resumen ejecutivo comercial

**Anfitrión 1:** [con entusiasmo] Bienvenidos. Hoy hablamos de algo que ya está funcionando, con reservas y con dinero entrando: Hotel Marina del Sol. Me acompaña mi compañero, que va a traducir todo lo que yo simplifique de más. ¿Qué es exactamente esto?

**Anfitrión 2:** Una plataforma para vender noches de hotel sin depender de los portales. Cada noche de cada habitación se convierte en una ficha digital única —un NFT, un certificado que no se puede duplicar—. Esa ficha se compra, se revende o se usa para entrar al hotel. Y el hotel cobra en cada movimiento, no solo en la primera venta.

**Anfitrión 1:** Vamos al problema, que es viejo y muy caro. [pausa] Un hotel tiene una habitación vacía esta noche. Esa noche, si no se vende, caduca: no se recupera mañana. Para llenarla, el hotel llama al portal de turno, que le cobra entre un quince y un veinticinco por ciento. O baja el precio a última hora y se come el margen. Inventario que caduca, intermediario que cobra siempre.

**Anfitrión 2:** Y la habitación vacía cuesta lo mismo que la llena: limpieza, luz, personal. La plataforma ataca eso por dos vías. La primera, la reserva directa en la web del hotel, sin portal y sin comisión. La segunda es la que cambia el modelo.

**Anfitrión 1:** Cuéntala bien, porque es la parte que nadie espera.

**Anfitrión 2:** El hotel emite sus propias noches y las pone a la venta. Quien compra una noche es dueño de esa noche concreta: sabe la habitación, la fecha y qué incluye. Si no puede ir, no la pierde: la revende en el mercado del propio hotel. Y cuando se revende, el hotel cobra un derecho automático —el royalty—: un diez por ciento si es suite y un cinco por ciento si es simple o doble. No es una promesa que alguien factura a fin de mes: va escrito en el contrato y se paga solo, en la misma transacción.

**Anfitrión 1:** [con entusiasmo] O sea, el hotel deja de perseguir al cliente para que le pague la comisión. Se cobra sola, sin discusión y sin contabilidad manual. Eso es pasar de la confianza a la certeza.

**Anfitrión 2:** Y abre una tercera pata: las subastas de noches premium. Una suite en un puente o en Nochevieja no tiene por qué venderse a tarifa. Se subasta y el precio lo pone el mercado; el hotel captura esa demanda en lugar de regalarla.

**Anfitrión 1:** Hablemos de transparencia, que es lo que hace esto creíble. [pausa] Cualquiera puede ver el histórico de ventas: qué se vendió, cuándo y a qué precio. Eso un portal no lo enseña. Aquí el hotel y el huésped miran la misma información.

**Anfitrión 2:** Y el huésped no lleva un papel que se pierde: lleva un pase digital de check-in, un código que recepción valida en segundos. Si el móvil falla, hay un camino asistido en recepción, con registro, para que nadie se quede en la puerta.

**Anfitrión 1:** Y lo decimos claro: no es un piloto. Está en producción con la versión `v4-txblv-10`. Funciona en tres idiomas, cumple accesibilidad WCAG 2.1 AA —se puede usar con lector de pantalla, con teclado y con contrastes suficientes—, tiene asistente conversacional y una ayuda integrada con cuarenta y tres manuales. Hay cuatro cuentas operativas con roles separados: tesorería, administración, quemador y recepción. Y las claves nunca viven en la web ni en el repositorio.

**Anfitrión 2:** [con calma] Con una regla que me gusta repetir: cada afirmación de calidad se puede comprobar. Si alguien dice que algo funciona, hay una prueba que lo demuestra y un sitio donde está el resultado. Eso nos lleva al segundo bloque.

---

## Bloque 2 — Guía rápida de arranque para talleres

**Anfitrión 1:** Pasamos al taller. Si mañana quiero montarlo en mi máquina, ¿por dónde empiezo y dónde leo?

**Anfitrión 2:** Primero, la documentación. Los manuales técnicos están en `RepoTecnico/Manuales/`, por temas: arquitectura, instalación, operación, mantenimiento, casos de uso, suites y pruebas. Hay versión en lenguaje llano en `docs/Manuales/`, con el mismo árbol. Y en el navegador, la web tiene `/ayuda` con los cuarenta y tres manuales y su PDF descargable. La fuente es la misma, así que la ayuda y el repositorio no pueden contradecirse.

**Anfitrión 1:** ¿Y el entorno?

**Anfitrión 2:** Cuatro piezas: Node 24 o superior y pnpm 10.32.1 —la versión que fija el proyecto—; PostgreSQL 18 en local, con la base `hotel_nft_dev` y la extensión `pgcrypto`, una pieza estándar para generar identificadores; Redis 5 o superior para las colas; y Foundry, para la parte de cadena.

**Anfitrión 1:** Y aquí viene el detalle que más se equivoca la gente.

**Anfitrión 2:** [pausa] Sí, y es importante. La cadena de pruebas local usa la **misma numeración de red que la de operación: 31337**. Se arranca con `anvil --chain-id 31337`. Con otra numeración, el sistema no habla: las direcciones no coinciden y las pruebas fallan por algo que no tiene que ver con el código. Es el error número uno en los talleres. Misma numeración, siempre. Y ojo: reiniciar ese nodo borra el estado; hay que volver a desplegar y a cargar datos.

**Anfitrión 1:** Vale. Instalación, para que quede grabado.

**Anfitrión 2:** `pnpm install`, luego `pnpm build`, y tres comprobaciones. Primera, `pnpm test`: mil doscientas cincuenta y cuatro pruebas del web, todas en verde; si una falla, no sigas, lee el mensaje. Segunda, las pruebas de punta a punta contra la cadena real: cinco guiones —M4, M5, M6, M7 y F8— que comprueban comprar, revender, hacer check-in, quemar noches caducadas y calcular el panel de cifras. Se lanzan con `pnpm test:e2e:m4` hasta `m7`, más `pnpm test:e2e:f8`. Ahí se firma de verdad.

**Anfitrión 1:** Y la tercera es la batería de cartera, la novedad de esta entrega.

**Anfitrión 2:** Mil nueve comprobaciones de cómo conecta la web con carteras del mercado: MetaMask, Rabby, Trust, Phantom y WalletConnect, en escritorio, en extensión y en móvil. La corrida se hizo completa, mil nueve de mil nueve, sin ninguna sin ejecutar. Salió un hallazgo real, el H-1: en el menú de «Conectar cartera» no aparece la opción de cartera inyectada, la extensión clásica que no se anuncia por el canal estándar. Afecta a webviews móviles y a carteras antiguas; con MetaMask normal se conecta bien. Está documentado con su ruta exacta en el código, su severidad, su recomendación y su plan de corrección, que incluye una prueba de regresión. El resto no son fallos: quedaron bloqueadas por herramientas que no estaban instaladas, y el sistema las marca como bloqueadas, nunca como aprobadas.

**Anfitrión 1:** Eso es honestidad de ingeniería: un fallo documentado vale más que cien verdes de adorno. [pausa] ¿Dónde pido ayuda si me atasco?

**Anfitrión 2:** En tres sitios. `/ayuda` en la web, que es la versión para humanos. `RepoTecnico/Manuales/`, sobre todo `02-instalacion` y `09-pruebas`. Y para la cartera, el plan maestro y el informe de anomalías de `RepoPrueba/`, con el estado vivo y las reglas de seguridad: sin autorización expresa, la batería no arranca. Si es un incidente en producción, el manual de operación tiene el runbook y la vuelta atrás.

---

## 3 mensajes clave

1. **La noche vacía deja de ser pérdida y pasa a ser inventario vendible:** reserva directa sin comisión de portal y reventa con royalty automático del 10 % en suite y 5 % en simple o doble. El hotel cobra en cada movimiento.
2. **La transparencia y el pase digital son producto, no extra:** histórico de ventas público, subastas de noches premium y check-in con pase digital, con camino asistido en recepción.
3. **Está en producción y se puede verificar:** `v4-txblv-10`, 1254 pruebas web en verde, 5 pruebas de punta a punta con firmas reales, 1009 comprobaciones de cartera y un solo hallazgo abierto, el H-1, con plan de corrección.

---

## Notas de producción

- **Ritmo:** conversación natural, sin prisa. Un tema por intervención, frases cortas y una pausa real antes de cada cifra. No leer listas de corrido: agrupar de tres en tres.
- **Duración por bloque:** Bloque 1 ≈ 4 min (unas 570 palabras); Bloque 2 ≈ 3 min 20 s (unas 470 palabras); cierre ≈ 40 s. Total ≈ 8 minutos.
- **Tono:** Anfitrión 1, entusiasta y de negocio; Anfitrión 2, calmado y didáctico. Todo tecnicismo se explica en la misma frase.
- **Música:** lounge corporativa instrumental, 70–80 pulsaciones por minuto. Entrada de 4 s, fondo al 12–15 % bajo la voz, subida al 40 % en el cambio de bloque y salida limpia.
- **Si hay que recortar:** mantener el mensaje 1 y el aviso de la numeración 31337; recortar primero el detalle de accesibilidad y las subastas.
