# 01 · Arquitectura: qué piezas forman el sistema

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/01-arquitectura/README.md`](../../../RepoTecnico/Manuales/01-arquitectura/README.md).
> **Red vigente**: la cadena es **Anvil**, con el identificador **31337**. En operación vive en
> una máquina externa (`vm-blockchain`, Tailscale `100.85.239.67:8545`); el navegador la alcanza
> por el proxy público `hotel-anvil-proxy` y los servidores de Google Cloud por un proxy interno
> (`http://10.140.0.4:8546`). La red antigua Besu de Codecrypto (`81234`) está **retirada**: solo
> se cita como historia.

## Empezar en 5 minutos

Para entender el sistema en dos minutos, quédate con esto:

1. El **catálogo** (`/`) vende noches nuevas. La **reventa** (`/reventa`) vende noches usadas.
2. Cuando alguien compra, la **web** prepara la transacción y el **comprador la firma** con su
   cartera. La web nunca firma por ti.
3. Un programa servidor (el **worker**) escucha la cadena, guarda el índice, manda los correos
   y quema las noches caducadas cada día a las 12:00 (hora de Madrid).
4. La **verdad** está siempre en la cadena. La base de datos es un índice que se puede volver
   a construir.

## Las piezas, en una foto

<!-- GENERAR_IMAGEN: doc-arquitectura-general.png -->
```mermaid
flowchart TB
  U[Persona con cartera] --> WEB[Web del hotel<br/>Next.js · puerto 3000]
  WEB -- "RPC JSON (lee la cadena)" --> CHAIN[(Anvil 31337<br/>vm-blockchain)]
  WEB -- "HTTP/REST" --> WORKER
  WORKER[Worker<br/>puerto 8787<br/>índice + cola de correo + quema] -- "RPC" --> CHAIN
  WORKER --> PG[(PostgreSQL<br/>índice único)]
  WORKER --> RD[(Redis<br/>cola, candados, sesiones)]
  MCP[MCP<br/>puerto 8788 · solo lectura] -- "RPC" --> CHAIN
  WEB -- chat del asistente --> MCP
  MON[Monitor<br/>sin web propia] -- "sondea /health" --> WORKER
  MON -- "sondea /health" --> MCP
  MON -- "avisa por correo" --> DEVOPS[DevOps]
```

## Qué hace cada pieza (y qué NO hace)

| Pieza | Qué hace | Qué no hace |
|---|---|---|
| **Web** (`apps/web`) | Pantallas públicas y de back-office, rutas de API y lectura de la cadena desde el navegador | No escucha eventos ni quema noches |
| **Worker** (`apps/worker`) | Escucha la cadena, consolida el índice, consume la cola de correo, ejecuta la quema programada | No firma transacciones de usuarios |
| **MCP** (`apps/mcp`) | Herramientas de **lectura** (noches libres, disponibilidad, noches propias, búsqueda en manuales) y prepara la compra | **Nunca firma ni guarda claves** |
| **Monitor** (`apps/monitor`) | Sondea la salud de worker y MCP, vigila que la cadena siga viva y el saldo de gas | No toca la base de negocio |
| **Contratos** (`packages/contracts`) | `HotelNights`: mintear, comprar, revender, check-in, quema, royalty | No guarda nada fuera de la cadena |
| **PostgreSQL** | Índice, operadores, cola de correo, agregados | No decide la verdad: la decide la cadena |
| **Redis** | Cola de correo, candados de check-in, lista de sesiones anuladas | No guarda nada a largo plazo |

**Puertos**: web 3000, worker 8787, MCP 8788, monitor sin puerto propio (solo sondea).
Infraestructura: PostgreSQL 5432, Redis 6379, Anvil 8545.

## El contrato `HotelNights`, en palabras sencillas

| Qué permite | Cómo | Quién puede |
|---|---|---|
| Crear noches (mintear) | `mint(habitación, fecha, precio)` | Solo el rol de minteo, con el contrato despausado |
| Comprar en primaria | `buy(tokenId)` pagando el precio | Cualquiera, **una sola vez por noche** |
| Revender | `list` / `unlist` / `buyResale` | El dueño de la noche, con un precio mínimo fijado |
| Cobrar | `claim()` | Los beneficiarios acreditados tras cada venta |
| Check-in | `markCheckedIn` | Solo la hot-wallet de recepción |
| Quemar noches caducadas | `burnExpired` | Solo la hot-wallet de quema |
| Royalty | 5 % en simple y doble, 10 % en suite | **Inmutable**: se fija al mintear y nadie lo cambia |

Dos reglas que conviene conocer:

- Las **transferencias directas** de noche están **bloqueadas**: una noche solo cambia de dueño
  comprando en la plataforma o siendo quemada.
- El **precio mínimo de reventa** nunca puede ser 0 (lo fija el responsable del hotel).

## Cómo es una compra (paso a paso)

1. El usuario elige una noche en el catálogo (o en reventa) y pulsa comprar.
2. La web **construye** el pedido: a quién va (el contrato), cuánto paga y qué operación pide.
3. Un control único **verifica** ese pedido: si el destino no es el contrato oficial, **falla en
   cerrado**. Esto importa porque en el pasado hubo dos contratos que aceptaban el mismo
   pedido con bytes idénticos: solo la dirección los distinguía.
4. La web muestra al usuario el destino, el importe y la operación. El usuario firma **ese
   mismo pedido** con su cartera, sin cambios.
5. La cadena emite el evento de venta (y el de royalty en la reventa). Tesorería y vendedor
   quedan con saldo pendiente para cobrar con `claim()`.
6. El worker consolida la venta en el índice, encola el correo de aviso y (si se puede) manda
   la notificación push.

## Cómo es un check-in (paso a paso)

1. El huésped pide su **resguardo** (QR o pase en la cartera). Para darlo, la web exige la
   **firma del dueño** contra la cadena; sin ella no hay resguardo.
2. El resguardo vale **una sola vez** y caduca a los **5 minutos**.
3. En recepción, el operador escanea el resguardo y ancla el check-in **en la cadena**.
4. Si el mismo resguardo se escanea dos veces → error **409 «resguardo ya usado»**.
5. Si dos puestos intentan anclar a la vez → el segundo ve **409 «check-in en proceso»** y el
   resguardo **no se gasta**.
6. El servicio relee la cadena para confirmar quién es el dueño antes de anclar; si la cadena
   no responde, devuelve **503** (problema de infraestructura, no de credenciales).
7. Firmar el anclaje lo hace la hot-wallet de recepción, y el worker consolida el evento.

## Cómo es la quema de noches caducadas

- Todos los días a las **12:00 (hora de Madrid)** el worker busca noches caducadas y no
  vendidas y las **quema** en la cadena.
- Antes de firmar, **simula** cada lote; si una noche no se puede quemar, reintenta
  **token a token** para no tumbar el resto.
- Si el saldo de la wallet de quema baja del mínimo, avisa por correo a DevOps.

## Las decisiones de diseño (ADR) que no se discuten

Cada decisión importante está apuntada en un documento llamado **ADR**
(`docs/adr/README.md`, 26 vigentes). Algunas que afectan a esta arquitectura:

| ADR | Qué fija |
|---|---|
| ADR-01 | La red canónica es Anvil `31337` (la Besu `81234` quedó retirada) |
| ADR-03 | PostgreSQL es la única persistencia |
| ADR-05 | El check-in se ancla en la cadena y el resguardo vale una sola vez |
| ADR-11 | Nunca se firma una transacción que la web no haya verificado antes |
| ADR-13 | El grifo de pruebas es un **contrato on-chain**; no hay web de grifo externa |
| ADR-17 | Histórico: el espejo de la Besu de Codecrypto quedó **retirado** |
| ADR-21 | Una sola cola de correo y un solo planificador (el worker) |
| ADR-22 | El contrato es inmutable: un cambio es un redespliegue, no una actualización |

## Cuando algo falla: cómo se comporta el sistema

| Situación | Comportamiento |
|---|---|
| Falla la conexión con la cadena | Se declara: el check-in responde **503**, no un error de credenciales |
| La cadena deja de producir bloques | Una alerta por episodio, que se rearma al volver un bloque |
| Se reinicia la cadena y el índice va por delante | El worker **rebobina** al bloque de despliegue y marca la salud como degradada |
| El correo no sale | Los correos quedan en cola y se reintentan; se avisa cuando se agotan los intentos |
| Falta un secreto de configuración | El sistema **no arranca** (no inventa valores) |

---

*Siguiente: [Mapa del proyecto](01-monorepo.md) · Manual técnico:
[`RepoTecnico/Manuales/01-arquitectura/README.md`](../../../RepoTecnico/Manuales/01-arquitectura/README.md)*
