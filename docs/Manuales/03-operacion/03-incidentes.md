# 03 · Runbook de incidentes: síntoma → diagnóstico → acción → qué NO hacer

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/03-operacion/03-incidentes.md`](../../../RepoTecnico/Manuales/03-operacion/03-incidentes.md).
> **Regla de oro**: la cadena decide lo que es cierto; la base de datos es un índice
> reconstruible. Cuando el índice y la cadena discrepan, **manda la cadena**.
> Las tres respuestas que **siempre empeoran** el incidente: borrar estado, saltarse una guarda y
> simular éxito.

## Empezar en 5 minutos

1. Encuentra tu síntoma en la tabla de abajo.
2. Ejecuta el **diagnóstico** antes de tocar nada.
3. Aplica la **acción**. Respeta la columna de «qué NO hacer».
4. Al cerrar, rellena la plantilla del final (qué pasó, qué comprobaste, qué hiciste).

Variables usadas en los comandos:

```powershell
$RPC = "http://127.0.0.1:8545"     # o el proxy público del Anvil global
$C   = $env:CONTRACT_ADDRESS
```

## 1. Cadena muda (alerta de silencio)

| | |
|---|---|
| **Síntoma** | Correo de «silencio de cadena»; `/health` con `lag` creciendo; sin bloques nuevos |
| **Diagnóstico** | `cast block-number --rpc-url $RPC` dos veces separadas 30 s: si no cambia, la cadena está muda |
| **Acción** | Si es el Anvil local, arráncalo: `anvil --chain-id 31337 --block-time 2`. Si es el Anvil global, revisa la VM `vm-blockchain`. Si lo reiniciaste, **redespliega** y resincroniza |
| **Qué NO hacer** | No reinicies el worker para «que se despierte»: el problema está en la cadena. No silencies la alerta antes de ver bloques |

La alerta sale **una vez por episodio** y se rearma al volver un bloque.

## 2. El índice va por delante de la cadena (`lag` negativo)

| | |
|---|---|
| **Síntoma** | `/health` con `lag` **negativo** y `status: "down"`; cifras del dashboard a cero o congeladas |
| **Diagnóstico** | Compara `lastBlock` del `/health` con `cast block-number`; busca el aviso de **rebobinado** en el log del worker |
| **Acción** | 1) Confirma que el contrato desplegado es el del registro (`packages/shared/deployments/31337.json`). 2) Deja que el worker rebobine solo al bloque de despliegue. 3) Comprueba que las cifras vuelven a cuadrar |
| **Qué NO hacer** | **No borres filas a mano**: el rebobinado es automático y probado. `lag` negativo no significa «va ganando»: **degrada la salud a propósito** |

Pasa sobre todo al **reiniciar Anvil**: el contrato vuelve a la misma dirección y el checkpoint
antiguo sobrevive.

## 3. La cadena no responde (RPC caído)

| | |
|---|---|
| **Síntoma** | Web degradada; check-in con **503 «titularidad no verificable»** |
| **Diagnóstico** | `cast chain-id --rpc-url $RPC` |
| **Acción** | Restaura el RPC y espera un ciclo: la salud se recupera sola. Repite la operación que falló |
| **Qué NO hacer** | No marques un check-in «a mano». No emitas un pase para saltarte la verificación. Un 503 aquí es un problema de infraestructura, **no** de credenciales |

No hay segundo servidor de respaldo: un solo RPC por componente, y su caída **se declara**.

## 4. Redis caído

| | |
|---|---|
| **Síntoma** | `health/ready` 503 con `redis: DOWN`; el login devuelve **500** (no 401); el cierre de sesión falla |
| **Diagnóstico** | `memurai-cli ping` (debe responder `PONG`) |
| **Acción** | Arranca Redis con el guion, espera `redis: UP` y repite las operaciones afectadas |
| **Qué NO hacer** | No confundas el **500** con credenciales inválidas. No apuntes `REDIS_URL` «temporalmente» a otro servidor |

Redis sostiene la cola de correo, la lista de sesiones anuladas y los candados de check-in y
quema: nada de eso se puede sustituir por memoria.

## 5. Web lenta con mucha gente (conexiones agotadas)

| | |
|---|---|
| **Síntoma** | Timeouts de 5 s en la web bajo carga |
| **Diagnóstico** | `SELECT count(*) FROM pg_stat_activity;` y comparar con `DATABASE_POOL_MAX` |
| **Acción** | Reduce la concurrencia de la prueba, dimensiona el pool, cachea el catálogo o pon CDN |
| **Qué NO hacer** | No subas `max_connections` sin medir memoria. No bajes el perfil de la prueba para que salga verde |

Referencia medida: 50 concurrentes → 9.119 peticiones y 0 errores (**cumple**); 200 concurrentes →
31 % de errores por pool agotado (**no cumple**, declarado tal cual).

## 6. Saldo de gas bajo

| | |
|---|---|
| **Síntoma** | Alerta del monitor; el ciclo de quema queda incompleto |
| **Diagnóstico** | `cast balance <WALLET_QUEMA> --rpc-url $RPC` y `cast balance <WALLET_RECEPCION> --rpc-url $RPC` |
| **Acción** | Recarga la wallet operativa con `cast send` y comprueba que la quema reintenta |
| **Qué NO hacer** | **No uses la wallet de recepción para quemar** ni al revés: cada hot-wallet tiene un solo rol, y eso limita el daño si una clave se compromete |

El monitor avisa **al entrar en fallo**, no en cada ciclo.

## 7. La quema descarta noches

| | |
|---|---|
| **Síntoma** | `skippedTokens` no vacío en el log; noches caducadas sin quemar |
| **Diagnóstico** | `cast call $C "isExpired(uint256)(bool)" <tokenId>` y `cast call $C "soldOnce(uint256)(bool)" <tokenId>` |
| **Acción** | Comprueba el gas (§6). Si el descarte se repite, ábrelo como incidencia: **la quema no alerta** de los descartes, solo los registra (deuda conocida) |
| **Qué NO hacer** | No marques noches como quemadas a mano: el worker marca **solo** lo que dicen los eventos de la cadena |

## 8. Correo fallido

| | |
|---|---|
| **Síntoma** | Filas `FAILED` en la cola; `emailDegraded: true` |
| **Diagnóstico** | `psql "$env:DATABASE_URL" -c "SELECT status, count(*) FROM email_notifications GROUP BY status;"` |
| **Acción** | Arregla el SMTP; la **reconciliación** recupera lo atascado. Si un correo agotó los reintentos, reenvíalo |
| **Qué NO hacer** | No borres las filas `FAILED` (son el rastro del fallo). No pongas contraseñas en ficheros versionados. No cuentes con la purga automática de correos enviados (**no existe**) |

El correo caído **no** bloquea las ventas: la cola guarda el trabajo por diseño.

## 9. Contrato en pausa

| | |
|---|---|
| **Síntoma** | Compras rechazadas con **503 «contrato en pausa»** |
| **Diagnóstico** | `cast call $C "paused()(bool)" --rpc-url $RPC`; revisa quién pausó (pantalla `/admin/pausa`) |
| **Acción** | Si la pausa es deliberada, comunica la ventana y reanuda desde `/admin/pausa`. Si **no** lo es, trátalo como incidente de seguridad |
| **Qué NO hacer** | **No lo diagnostiques como avería**: es un estado de negocio. No intentes rodearlo por otra ruta |

Nota: retirar fondos **sí** está permitido con el contrato en pausa (es una vía de remedio, a
propósito).

## 10. Resguardo ya usado

| | |
|---|---|
| **Síntoma** | Segundo escaneo del mismo QR → **409 «resguardo ya usado»** |
| **Diagnóstico** | `cast call $C "isCheckedIn(uint256)(bool)" <tokenId>` — la cadena manda, no el índice |
| **Acción** | Si el check-in ya ocurrió, entrega la llave. Si el resguardo está gastado y el check-in no ocurrió, emite un pase **nuevo desde la cartera del titular** |
| **Qué NO hacer** | No reutilices el resguardo gastado. No liberes su marca de uso a mano. No emitas pases con la wallet del hotel suplantando al huésped |

## 11. Check-in en proceso

| | |
|---|---|
| **Síntoma** | **409 «check-in en proceso»** desde un segundo puesto |
| **Diagnóstico** | Es el **candado por noche** (15 segundos) haciendo su trabajo |
| **Acción** | Espera unos segundos y reintenta **en el mismo puesto**: el resguardo **no se ha gastado** |
| **Qué NO hacer** | No borres el candado en Redis. No pidas un resguardo nuevo: el suyo sigue siendo válido |

## 12. Plantilla de cierre de incidente

1. Qué se observó (síntoma y hora).
2. Qué se comprobó (comando y **su salida**).
3. Qué se hizo y qué efecto tuvo.
4. Si reveló una avería que el sistema no detectaba, **abre deuda** y, si cambia una decisión,
   un ADR nuevo (los ADR no se reescriben).
5. Si afectó a dinero o a un check-in, deja la traza del bloque y del hash.

---

*Volver: [Operación](README.md) · Manual técnico:
[`RepoTecnico/Manuales/03-operacion/03-incidentes.md`](../../../RepoTecnico/Manuales/03-operacion/03-incidentes.md)*
