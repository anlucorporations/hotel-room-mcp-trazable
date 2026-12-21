# Guion Audio Overview — Hotel Marina del Sol

> **Paquete documental:** `@informeFinal` · **Serial:** `20261120` · **Release:** `v4-txblv-11` · **Fecha:** 2026-11-20

> **Título:** La noche como activo: del piloto al taller
> **Fecha:** 2026-11-20 · **Release de referencia:** `v4-txblv-11`
> **Duración estimada:** 8 min 45 s (lectura pausada) · **Tono:** divulgativo, cordial y sobrio
> **Público:** dirección del hotel, equipo comercial y equipos técnicos del taller
> **Marca:** Hotel Marina del Sol · proyecto `hotel-room-mcp-trazable`
> **Formato:** diálogo a dos voces para NotebookLM Audio Overview o TTS
> **Voces:** **A1** = visión estratégica y negocio · **A2** = claridad operativa y técnica

| Bloque | Contenido | Duración | Peso |
|---|---|---|---|
| 1 | Resumen ejecutivo comercial: producto, problema, tres pasos, beneficios y piloto | 0:00–4:05 | 47 % |
| 2 | Guía de arranque para talleres: entorno, base, cadena, datos, servicios, salud y errores | 4:05–7:55 | 44 % |
| Cierre | Tres ideas y llamada a la acción | 7:55–8:45 | 9 % |

**Producción.** Una idea por turno; frases cortas. Las marcas `[dato en pantalla: …]` no se leen: se muestran como tarjeta mientras se dice la cifra. Pausa breve antes de cada cifra. Si un dato no está en el repositorio, se dice como pendiente; no se rellena con una suposición.

---

## Bloque 1 · Resumen ejecutivo comercial

### 1.1 · Qué es (0:00–0:40)

**A1:** [con calma] Bienvenidos. Hotel Marina del Sol convierte cada noche en un activo digital único: no una reserva, sino una noche que se posee, se usa y se revende.

**A2:** Y lo contamos en dos partes: producto y negocio primero; arranque para talleres después.

**A1:** ¿Qué es un NFT aquí, en lenguaje llano?

**A2:** Un certificado digital que no se puede copiar: una habitación, una fecha, un dueño. El contrato `HotelNights` sigue el estándar ERC-721. La web está en español, inglés y ruso, y el asistente informa, pero no firma ni custodia claves.

### 1.2 · El problema (0:40–1:20)

**A1:** ¿Qué problema resuelve?

**A2:** La noche vacía: si no se vende, caduca. El objetivo del producto es reducir esa ocupación vacía y vender sin intermediarios.

**A1:** [énfasis] Inventario que caduca. Ese es el dolor.

**A2:** La plataforma lo ataca por dos vías: venta directa en la web del hotel y reventa en el mercado del propio hotel.

**A1:** Y ahí aparece la regalía.

**A2:** El royalty: un porcentaje de cada reventa que vuelve al hotel, fijado al acuñar. [dato en pantalla: **5 % en simple y doble · 10 % en suite**.] Se paga en la misma transacción, no a fin de mes.

### 1.3 · Cómo funciona en tres pasos (1:20–2:35)

**A1:** Paso uno: el hotel crea la noche.

**A2:** Da de alta la habitación, sube la foto y publica con doble factor. Al publicar, el sistema acuña la noche con habitación, fecha y precio.

**A1:** ¿Cuántas habitaciones?

**A2:** [dato en pantalla: **50 habitaciones** — 15 simples (101–115), 15 dobles (116–130) y 20 suites (201–220).] Todas registradas y con ficha; el catálogo sale de ese maestro.

**A1:** Paso dos: el cliente compra.

**A2:** Conecta su cartera y firma exactamente lo que revisó: destino, importe y datos. [énfasis] No hay una segunda firma escondida.

**A1:** ¿Qué recibe?

**A2:** La noche en su cartera y un resguardo QR firmado, descargable: su pase de entrada.

**A1:** Paso tres: la usa o la revende.

**A2:** En recepción se escanea; el sistema lo valida, lo ancla en la cadena y lo marca usado. [pausa] Un resguardo no entra dos veces.

**A1:** ¿Y si no puede viajar?

**A2:** La pone a la venta por encima del suelo de 0,01 ETH. [dato en pantalla: **0,01 ETH** de reventa mínima.] Al venderse, el hotel cobra su regalía y el vendedor el resto. Las transferencias directas están desactivadas: no hay forma de saltarse la regalía.

### 1.4 · Lo que gana el hotel (2:35–3:25)

**A1:** ¿Qué gana el hotel?

**A2:** Ingreso por reventa, menos fraude y duplicados, trazabilidad completa y la operación en un panel.

**A1:** Fraude y duplicados.

**A2:** Cada noche es única: dos acuñaciones de la misma habitación y fecha se rechazan. Y el resguardo es de un solo uso; si dos puestos lo escanean a la vez, uno gana y el otro recibe «check-in en proceso».

**A1:** Trazabilidad.

**A2:** Cada venta, reventa, pago de regalía, check-in y quema deja un evento; panel e histórico leen los mismos. No es un informe: es el rastro de lo que pasó.

**A1:** ¿Y el panel único?

**A2:** Reúne administración, recepción, ama de llaves y mantenimiento, con siete indicadores y exportación a CSV. Hoy hay dos operadores. [dato en pantalla: **2 operadores** — `admin@hotel.es` y `recepcion@hotel.es`.] Las cuentas de limpieza y mantenimiento están pendientes.

### 1.5 · Estado del piloto (3:25–4:05)

**A1:** ¿En qué estado está el piloto?

**A2:** Desplegado y en verde, release `v4-txblv-11`. [dato en pantalla: **4 servicios desplegados** — web, worker, mcp y monitor.] La web responde «listo» con PostgreSQL, Redis y la cadena conectados.

**A1:** ¿Y datos?

**A2:** [dato en pantalla: **6 noches de ejemplo** — dos simples, dos dobles y dos suites, entre 0,05 y 0,30 ETH.] Las 50 habitaciones están registradas; la base tiene 61 tablas y dos operadores. [dato en pantalla: **61 tablas** en PostgreSQL.]

**A1:** ¿Hay ventas?

**A2:** En esta siembra, ninguna. Las seis noches están acuñadas, pero la venta y la reventa de demostración están pendientes: faltan cuentas de huésped con clave propia.

**A1:** El circuito está montado; el mercado, todavía no.

**A2:** Exacto. Y el retorno no está medido: precio comercial, ahorro y comisión de portales son **[PENDIENTE DE DEFINIR EN REPOSITORIO]**, un dato por confirmar con el hotel. [transición musical]

---

## Bloque 2 · Guía rápida de arranque para talleres

### 2.1 · Qué necesita el equipo (4:05–4:45)

**A1:** Paso uno: entorno. ¿Qué necesita un equipo para el taller?

**A2:** Node 24, pnpm 10.32.1, Docker para PostgreSQL y Redis, y Foundry. El repositorio se clona con submódulos y se copia `.env.example` a `.env`.

**A1:** ¿Y los secretos?

**A2:** Sin ellos no arranca: el sistema falla en cerrado. Hay que generar sesión, cifrado, check-in y firma del resguardo, y poner las URLs de base y Redis.

**A1:** ¿Y el orden?

**A2:** Estricto: entorno, base, cadena, datos, servicios y salud. Saltarse uno es la causa número uno de atascos.

### 2.2 · El orden de arranque (4:45–6:50)

**A1:** Paso dos: base de datos.

**A2:** `docker compose up -d` levanta PostgreSQL y Redis; la base local es `hotel_nft_dev`, puerto 5432. Las 61 tablas se crean solas con las migraciones.

**A1:** ¿Algún aviso?

**A2:** [pausa] El compose trae PostgreSQL 16; operación usa 18 y el puerto 5433. Para el taller sirve, pero no mezcles volcados.

**A1:** Paso tres: cadena de pruebas.

**A2:** `anvil --chain-id 31337`. [énfasis] Siempre 31337, la misma numeración que operación. Con otra, la web y el contrato no se reconocen. Luego, `pnpm deploy:anvil` y sincronizar el registro: eso le dice a la web a qué contrato hablar.

**A1:** Paso cuatro: datos de ejemplo.

**A2:** `pnpm inject:data`, mejor con `--dry-run`. Es idempotente: deja 50 habitaciones, catálogos, seis noches y dos operadores. [énfasis] Si no hay claves de huésped, no inventa compradores: deja las noches sin vender.

**A1:** Por eso el piloto no tiene ventas.

**A2:** Por eso. La siembra no simula mercado.

**A1:** Paso cinco: servicios.

**A2:** Web, worker, mcp y monitor. `pnpm dev` los arranca; el worker escucha la cadena y llena catálogo y panel. Sin worker, la web se ve vacía.

**A1:** ¿Y las pruebas?

**A2:** `pnpm test` cubre 2.371 pruebas de Vitest; las 141 funciones de contrato requieren Foundry. [dato en pantalla: **2.371 pruebas de Vitest · 141 funciones Foundry**.] Si una falla, no sigas: lee el mensaje.

**A1:** Paso seis: comprobar.

**A2:** `/health/ready` con PostgreSQL, Redis y RPC en «UP»; `/health` del worker con retraso de indexación en cero; catálogo con seis noches y panel que cuadra con el histórico.

**A1:** ¿Y el circuito vivo?

**A2:** Login con contraseña y TOTP, y un check-in de prueba. Si esas dos funcionan, está vivo.

**A1:** ¿Cuánto tarda en verse el catálogo?

**A2:** El worker indexa en segundos. Si no aparece, mira `/health` y el registro de la cadena antes de tocar la web. La ventana de catálogo es de 90 noches.

**A1:** ¿Y antes de enseñar?

**A2:** `pnpm typecheck` y `pnpm lint` en verde, y el registro de despliegue en `packages/shared/deployments/31337.json` apuntando al contrato correcto.

### 2.3 · Errores típicos de taller (6:50–7:55)

**A1:** Errores típicos.

**A2:** Uno: la red. Documentación vieja dice 81234, la red Besu ya retirada; hoy es 31337. Con el número viejo, no conecta.

**A1:** Dos.

**A2:** Reiniciar Anvil borra el estado: hay que redesplegar e inyectar, o la web apunta a un contrato inexistente.

**A1:** Tres.

**A2:** Falta `AES_SECRET_KEY`: no se aprovisionan operadores y no hay login.

**A1:** Cuatro.

**A2:** Redis apagado o viejo: sin cola, sin bloqueo de sesiones y sin check-in concurrente.

**A1:** Cinco.

**A2:** El 429 del cortafuegos al crear habitaciones en ráfaga: consulta antes y no reenvíes lo que ya existe.

**A1:** Seis.

**A2:** Correo: Mailtrap en vivo solo entrega al buzón del propietario; para buzones reales hay que verificar el dominio del hotel.

**A1:** ¿Dónde se consulta?

**A2:** README para arrancar, `DESPLIEGUE_INICIAL.md` para el estado, `BaseOperaciones` para datos y cuentas, `/ayuda` para la versión humana. [énfasis] Y el repositorio manda: lo que no está, se marca pendiente. [transición musical]

---

## Cierre · Tres ideas y llamada a la acción (7:55–8:45)

**A1:** Tres ideas para llevarse.

**A2:** Una: la noche deja de caducar y pasa a ser un activo que se compra, se usa y se revende; el hotel cobra en la primera venta y en cada reventa.

**A1:** Dos: la confianza se diseña. Noche única, resguardo de un solo uso, transferencias bloqueadas y regalía automática.

**A2:** Tres: el piloto está en verde con 50 habitaciones, 6 noches y 4 servicios. Falta la primera venta de demostración y las cifras de negocio.

**A1:** Llamada a la acción: monta el taller en este orden, comprueba la salud antes de enseñar y trae precio y retorno a la próxima sesión.

**A2:** Precio, comisión de portales y retorno: **[PENDIENTE DE DEFINIR EN REPOSITORIO]**, un dato por confirmar. Que nadie los invente por nosotros.

**A1:** Gracias por escuchar. [transición musical] [fin]

---

## Datos para pantalla (resumen de producción)

| # | Dato | Cifra y contexto | Fuente |
|---|---|---|---|
| 1 | Habitaciones | 50: 15 simples (101–115), 15 dobles (116–130), 20 suites (201–220) | `DESPLIEGUE_INICIAL.md` §6; `estructura_datos.md` §4 |
| 2 | Royalty | 5 % simple/doble · 10 % suite; fijado al acuñar | `docs/PRD.md` §1; `docs/inyeccion-datos.md` §6 |
| 3 | Reventa mínima | 0,01 ETH | `docs/PRD.md` §10; `HotelNights.sol` |
| 4 | Tablas | 61 en PostgreSQL | `DESPLIEGUE_INICIAL.md` §5.2 |
| 5 | Servicios | 4: web, worker, mcp, monitor | `DESPLIEGUE_INICIAL.md` §1–2 |
| 6 | Operadores | 2: `admin@hotel.es`, `recepcion@hotel.es` | `DESPLIEGUE_INICIAL.md` §4; `inventario_sistema.md` §3 |
| 7 | Noches de ejemplo | 6: 2 simples, 2 dobles y 2 suites; 0,05–0,30 ETH | `DESPLIEGUE_INICIAL.md` §6; `inject-data.ts` |
| 8 | Pruebas | 2.371 Vitest + 141 funciones Foundry | `inventario_sistema.md` §1 (19/11) |

---

## Anexo · Pendientes detectados

1. **Precio comercial y modelo de cobro.** No consta tarifa, licencia ni precio de implantación. `[PENDIENTE DE DEFINIR EN REPOSITORIO]`
2. **Retorno y comisión de portales.** No hay métricas de ahorro, ADR, ocupación ni comisión media. `[PENDIENTE DE DEFINIR EN REPOSITORIO]`
3. **Primera venta y reventa del piloto.** La siembra `v4-txblv-11` deja 6 noches acuñadas y **0 ventas**; faltan cuentas de huésped con clave propia (`DESPLIEGUE_INICIAL.md` §1 y §6).
4. **Cuentas de housekeeping y mantenimiento.** Solo existen 2 operadores; las suites están construidas, pero no tienen cuenta (`estado_inyeccion.md`).
5. **Fotos definitivas de los tres tipos.** Hoy hay material provisional (B-6, `PRD.md` §10).
6. **Integración con el PMS.** Pendiente del cliente; la ruta rechaza datos personales (B-5, RT-12).
7. **Multisig 2-of-3.** Sin firmantes designados (B-7, RF-18).
8. **APK Android y dictámenes legales.** APK no construida; Play/MiCA y DPIA pendientes (H-02/H-03, `ENTREGA.md` §6).
9. **Correo a buzones reales.** Mailtrap en `live` solo entrega al buzón del propietario (`DESPLIEGUE_INICIAL.md` §8; `ENTREGA.md` §6).
10. **Credenciales en claro.** `DESPLIEGUE_INICIAL.md` las contiene; rotarlas tras la entrega (§8.5).
11. **Deriva de red.** `README.md` y `ENTREGA.md` citan Besu `81234`; el PRD, Anvil `81234`. La cadena vigente es Anvil `31337` (`CASOS-DE-USO.md`, cabecera).
12. **Deriva de direcciones y cifras.** `DESPLIEGUE_INICIAL.md` da `HotelNights 0x3829…` (bloque 6803); `BaseOperaciones` conserva `0xC28A…` (bloque 112677), 56 noches y 7 ventas. Reconciliar antes de un taller.
13. **Recuento de pruebas.** `ENTREGA.md` declara 2.465; el inventario del 19/11 cuenta 2.371 Vitest + 141 Foundry.
14. **Guía de inyección desfasada.** `docs/inyeccion-datos.md` describe 4 cuentas y la red 81234, y compras/check-ins que la siembra actual no ejecuta.
15. **H-1 abierto.** El selector de carteras oculta la cartera inyectada; severidad media (`estado_inyeccion.md`).
16. **Cobertura de carteras.** MetaMask, Rabby y Android quedan `BLOCKED` por falta de builds y AVD (`estado_inyeccion.md`).

**Fuentes:** `README.md`; `docs/PRD.md`; `docs/CASOS-DE-USO.md`; `docs/inyeccion-datos.md`; `RepoTecnico/ENTREGA.md`; `RepoTecnico/DESPLIEGUE_INICIAL.md`; `RepoTecnico/BaseOperaciones/{estructura_datos,inventario_sistema,estado_inyeccion,cuentas_anvil}.md`; `packages/contracts/scripts/inject-data.ts`; `packages/contracts/src/HotelNights.sol`; `docker-compose.yml`; `.env.example`.
