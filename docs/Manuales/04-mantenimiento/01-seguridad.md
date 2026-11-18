# 04 · Seguridad: quién entra, qué se protege y qué hacer ante una filtración

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/04-mantenimiento/01-seguridad.md`](../../../RepoTecnico/Manuales/04-mantenimiento/01-seguridad.md).
> **Regla transversal**: **fallo en cerrado**. Si falta un secreto, una autorización o un dato
> crítico, el sistema **no hace la operación**: no inventa valores ni simula éxito.

## Empezar en 5 minutos

Tres reglas que resumen todo este manual:

1. Los operadores entran con **contraseña + código TOTP** (el código del móvil que cambia cada
   30 segundos) y la sesión caduca a los 15 minutos.
2. Los **resguardos del huésped solo los emite la plataforma** y solo si el dueño **firma** con
   su cartera; cada resguardo vale **una sola vez**.
3. Los **secretos** (contraseñas, claves) nunca van en el código ni en ficheros versionados: se
   guardan en el gestor de secretos del entorno.

## Cómo entra el personal (back-office y recepción)

Pasos del acceso, uno a uno:

1. **Correo y contraseña** → si son correctos, el sistema pide el código TOTP.
2. **Código TOTP** → se entrega el token de sesión (caduca en 15 min, se renueva).
3. **Cierre de sesión** → el token queda anulado en la lista de Redis: aunque alguien lo
   conserve, ya no sirve.

Detalles que importan:

- Las contraseñas se guardan **hasheadas** (nunca en claro).
- La semilla TOTP se guarda **cifrada**. Si la clave de cifrado se rota, hay que reaprovisionar
  a los operadores.
- **Códigos de rescate** se guardan hasheados y se gastan de uno en uno.
- Si Redis cae, el cierre de sesión **falla de verdad** en vez de fingir que funcionó.
- Las rutas de administración y recepción exigen **sesión válida + rol correcto**: sin sesión →
  **401**; con rol ajeno → **403**.

## Los roles, en dos planos

### En la cadena (quién puede hacer qué)

| Rol | Quién lo tiene | Para qué |
|---|---|---|
| Administrador general | Cuenta del hotel | Conceder y quitar roles |
| Minteo | Relayer de minteo | Crear noches |
| Pausa | Administración | Parar y reanudar el contrato |
| Quema | Hot-wallet dedicada | Quemar noches caducadas |
| Tesorería | Tesorería | Retirar los fondos del contrato |
| Recepción | Hot-wallet de recepción | Anclar check-ins |

Cada hot-wallet tiene **un solo rol**, a propósito: si una clave se compromete, el daño queda
limitado a ese papel.

### En la base de datos (operadores)

El rol de cada operador (`admin` o `reception`) está en la base, y la separación es real y
probada: un token de administración **no sirve** en una ruta de recepción.

## El resguardo del huésped (QR): de un solo uso y firmado

1. Los **tres** endpoints que emiten el resguardo (pantalla, correo y pase de cartera) exigen la
   **firma del dueño** contra la cadena. Sin firma → **401**.
2. El permiso para pedirlo vale **5 minutos** y su marca de uso es **de un solo uso**
   (repetirla → **401**).
3. La titularidad se comprueba contra la **cadena**, no contra el índice. Si la cadena no
   responde → **503** (problema de infraestructura). Si la noche no existe o está quemada →
   «noche quemada».
4. El mismo QR escaneado dos veces → **409 «resguardo ya usado»**.
5. Dos puestos anclando a la vez → el segundo ve **409 «check-in en proceso»** sin gastar el
   resguardo.

## El punto único de firma (la regla más importante de la web)

- Toda compra, reventa o cobro pasa por **un solo control** que verifica **destino**, **importe**
  y forma del pedido.
- Si el destino no es el contrato oficial, **falla en cerrado**. Esto importa: en el pasado hubo
  dos contratos que aceptaban el mismo pedido con bytes idénticos, y **solo la dirección** los
  distinguía.
- La web muestra lo que se va a firmar y se firma **ese mismo objeto**, sin reconstruirlo.
- Una prueba-guía recorre **todo el código de la web** y se pone roja si aparece un segundo
  camino de firma o una dirección escrita a mano.

## Manejo de secretos

| Regla | Cómo se cumple |
|---|---|
| Sin valores por defecto en el código | Si falta un secreto, el proceso **no arranca** |
| Secretos del asistente IA | La clave del gateway OpenCode (`opcode-gateway-api-key`) vive **solo** en el gestor de secretos |
| Cifrado | Semillas TOTP y secreto de check-in con AES-256-GCM; contraseñas y códigos de rescate con bcrypt |
| Fuera del repositorio | El `.env` está ignorado por Git; en producción, gestor de secretos |
| Claves de cadena de prueba | Las de la plantilla son **públicas de prueba**: prohibidas en producción |

**Deudas de seguridad declaradas** (dichas a la cara): la revocación en GitLab de un token que
estuvo expuesto sigue pendiente; el escaneo de dependencias está sin triar; el HTTP del worker
no pide identificación (ciérralo antes de exponerlo).

## Datos personales: lo mínimo posible

| Hecho | Dónde se comprueba |
|---|---|
| La compra es **anónima**: no se pide nombre, documento, correo ni teléfono | Pantallas de compra |
| El registro de viajeros obligatorio por ley se hace **en el mostrador**, fuera de la plataforma | Decisión registrada (ADR-20) |
| El histórico público solo muestra wallet, habitación, fecha e importe | `/historico` |
| Las notificaciones push exigen **consentimiento** y se pueden dar de baja | Módulo de push |

**Hueco abierto comprobado**: la IP y el navegador de los **operadores** se siguen guardando en
claro en cada acceso. Afecta solo al personal, no a los compradores; las alternativas están
analizadas y pendientes de decisión.

## Qué hacer ante una filtración (en orden)

1. **Contén**: si hay algo vivo comprometido (proceso, `.env` visible), para los servicios
   afectados **antes** de rotar nada. Anota hora y alcance.
2. **Comprueba el alcance en la cadena** (ahí está el dinero):
   saldos de las hot-wallets de quema y recepción, tesorería del contrato y saldos pendientes.
3. **Rota los secretos según lo filtrado**:

   | Secreto filtrado | Qué rota | Consecuencia |
   |---|---|---|
   | `JWT_SECRET` | Genera uno nuevo y reinicia | Todos los tokens dejan de validar |
   | `AES_SECRET_KEY` | Genera uno nuevo **y reaprovisiona a todos los operadores** | Las semillas TOTP viejas dejan de poder descifrarse |
   | `TICKET_SIGNING_SECRET` | Genera uno nuevo | Los resguardos ya emitidos dejan de validar |
   | Contraseña de base de datos | Cámbiala en la BD y en la configuración | Reinicio de servicios |
   | Par de notificaciones push | Par nuevo | Hay que resubscribir a los usuarios |
   | Clave de una hot-wallet | **Mueve los fondos**, concede el rol a la dirección nueva y **revoca** el de la vieja | Exige firmar con el admin |

4. **Anula todas las sesiones vivas** (sin excepción) y obliga a entrar de nuevo.
5. **Revisa las pruebas-guía**: si la filtración pasó por donde una prueba-guía debería haber
   visto, esa prueba tiene un hueco: añade la sonda de regresión.
6. **Revisa la cadena** por operaciones no reconocidas (minteos, ventas, pausas, cambios de
   tesorería).
7. **Documenta**: si cambia una decisión, primero el ADR y después el cambio.
8. **Notifica** según corresponda a los operadores afectados y, si hubo datos personales de
   operadores (IP, navegador), evalúa la obligación legal de notificar.

---

*Volver: [Mantenimiento](README.md) · Manual técnico:
[`RepoTecnico/Manuales/04-mantenimiento/01-seguridad.md`](../../../RepoTecnico/Manuales/04-mantenimiento/01-seguridad.md)*
