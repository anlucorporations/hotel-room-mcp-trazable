# 03 · Operación diaria: arrancar, vigilar y atender

> **Manual histórico (v1).** La operación vigente usa `anlu-deploy` y los servicios de
> `vm-stateful-es`: ver
> [`../../../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md`](../../../RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md).

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/03-operacion/README.md`](../../../RepoTecnico/Manuales/03-operacion/README.md).
> **Idea clave**: la cadena decide lo que es cierto; la base de datos es un índice reconstruible.
> Cuando las cifras no cuadren, **manda la cadena**.

## Empezar en 5 minutos

En el ordenador de operación hay un guion que levanta todo y comprueba el correo y el vigilante:

```powershell
pwsh scripts/dev/deploy-local.ps1              # construye y arranca todo
pwsh scripts/dev/deploy-local.ps1 -Status      # solo mira el estado
pwsh scripts/dev/deploy-local.ps1 -Stop        # para lo que arrancó el guion
pwsh scripts/dev/deploy-local.ps1 -NoSmtp      # sin sumidero de correo (worker degradado)
```

Y para comprobar la salud sin arrancar nada:

```powershell
curl.exe http://127.0.0.1:3000/health/ready    # web: 200 READY
curl.exe http://127.0.0.1:8787/health          # worker: ok, lag 0
```

## Orden recomendado de arranque (manual)

Siempre **infraestructura → worker → web → MCP → monitor**:

1. **PostgreSQL** (servicio de Windows): `Get-Service postgresql-x64-18`.
2. **Redis**: `pwsh scripts/dev/start-redis.ps1` y comprobar `ping` → `PONG`.
3. **Anvil** (la cadena, siempre con el identificador **31337**):

   ```powershell
   anvil --chain-id 31337 --block-time 2
   cast chain-id --rpc-url http://127.0.0.1:8545
   ```

   La red antigua Besu de Codecrypto (`81234`) quedó **retirada** en la release `v4-txblv-6`.
   Alternativa: usar el **Anvil global** del entorno real vía proxy público, y no arrancar ninguno.

4. **Worker**: `pnpm --filter @hotel/worker dev` (aplica migraciones y enciende listener, cola y
   quema).
5. **Web**: `pnpm --filter @hotel/web dev`.
6. **MCP**: `pnpm --filter @hotel/mcp dev`.
7. **Monitor**: `pnpm --filter @hotel/monitor dev`.

## Cómo parar

1. Para primero los programas de aplicación (`Ctrl+C` en cada terminal) y la infraestructura al final.
2. Redis: `pwsh scripts/dev/start-redis.ps1 -Stop`.
3. Anvil: `Ctrl+C`. **Reiniciar Anvil borra el estado de la cadena**: exigirá redesplegar el
   contrato y reindexar.

> **Antes de ejecutar las pruebas E2E locales, para el worker**: indexa lo mismo y pisaría los
> datos que los guiones afirman.

## Comprobaciones de salud

| Qué mirar | Cómo | Qué debe responder |
|---|---|---|
| Web viva | `curl.exe http://127.0.0.1:3000/health/live` | 200 |
| Web lista | `curl.exe http://127.0.0.1:3000/health/ready` | 200 `READY` con postgres/redis/RPC en `UP` |
| Worker | `curl.exe http://127.0.0.1:8787/health` | `ok` con `lag`, `emailDegraded` |
| Cifras del dashboard | `curl.exe http://127.0.0.1:8787/aggregates` | 7 indicadores y serie mensual |
| Histórico | `curl.exe http://127.0.0.1:8787/history` | Lista de ventas |
| MCP | `curl.exe http://127.0.0.1:8788/health` | 200 |
| Cadena | `cast block-number --rpc-url http://127.0.0.1:8545` | Un número que **crece** cada pocos segundos |

### Cómo leer el `/health` del worker

| Campo | Significado | Valor sano |
|---|---|---|
| `lag` | Cuántos bloques le faltan por leer | Cerca de **0**. **Negativo = avería** |
| `aggregateLag` | Retraso de las cifras del dashboard | Cerca de 0 |
| `emailDegraded` | El correo va mal | `false`; `true` es esperado sin proveedor de correo |
| `status` | Estado general | `down` si el RPC falla, el lag pasa el umbral o el correo va mal |

> El HTTP del worker **no pide identificación** y admite peticiones de cualquier origen: no lo
> expongas a internet sin cerrarlo o ponerle un escudo delante.

## Síntomas frecuentes: qué mirar y qué hacer

| Síntoma | Causa probable | Acción |
|---|---|---|
| `health/ready` 503 con `postgres: DOWN` | Base de datos parada o URL mal | Arranca el servicio; corrige el `.env` |
| `health/ready` 503 con `redis: DOWN` | Redis parado | `pwsh scripts/dev/start-redis.ps1` |
| `health/ready` 503 con `polygonRPC: DOWN` | Anvil parado | Arranca Anvil; si se reinició, **redespliega** |
| `lag` **negativo** | La cadena se reinició o redesplegó | No borres nada: el worker **rebobina** solo al bloque de despliegue |
| Cifras a cero con noches reales | Índice desincronizado | Reinicia el worker para que reindexe |
| `emailDegraded: true` persistente | Correo caído o sin proveedor | Revisa SMTP; la **reconciliación** recupera lo atascado |
| Timeout en la web con mucho tráfico | Grupo de conexiones agotado | Sube `DATABASE_POOL_MAX`, cachea o pon CDN |
| Compra rechazada **503 «contrato en pausa»** | Pausa deliberada del propietario | Reanuda desde `/admin/pausa`, **no es avería** |
| Escaneo repetido → **409 «resguardo ya usado»** | El resguardo ya se consumió (correcto) | Si el huésped necesita otro pase, emítelo desde su cartera |
| Check-in → **503 «titularidad no verificable»** | La cadena no responde | Restaura el RPC; **no** marques el check-in a mano |
| La quema no quema nada | Sin saldo, sin rol o sin noches caducadas | Recarga gas; revisa `skippedTokens` en el log |
| Alerta de «cadena muda» | Sin bloques nuevos en 10 min | Revisa Anvil; la alerta sale **una vez por episodio** |
| Correo «ventana de acuñación corta» | Una habitación se queda con pocas noches libres | Amplía la ventana desde `/admin/habitacion` |

## Rutinas de cada semana

### Rotar operadores

1. Rota (crea o actualiza) y entrega los códigos TOTP y de rescate, que se muestran **una sola
   vez**:

   ```powershell
   pnpm --filter @hotel/shared provision:admin -- --username admin@hotel.es
   pnpm --filter @hotel/shared provision:reception -- --username recepcion@hotel.es
   ```

2. Confirma que el operador anterior ya no entra y el nuevo completa contraseña + TOTP.
3. Si un entorno se compartió, rota también esas credenciales.

### Revisar el saldo de gas

```powershell
cast balance <DIRECCION_QUEMA> --rpc-url http://127.0.0.1:8545
cast balance <DIRECCION_RECEPCION> --rpc-url http://127.0.0.1:8545
```

Contrasta con los umbrales del `.env` y recarga con `cast send` si hace falta.

### Revisar la cola de correo

```powershell
psql "$env:DATABASE_URL" -c "SELECT status, count(*) FROM email_notifications GROUP BY status ORDER BY status;"
```

Una fila `PENDING` antigua significa que la reconciliación no la recuperó. Las filas `SENT` se
purgan a los 90 días, pero **no hay limpieza automática**.

### Revisar la salud de los datos

1. `curl.exe http://127.0.0.1:8787/aggregates`: `undatedSalesCount` debe ser **0**.
2. Compara `/history` con los agregados: deben cuadrar.
3. Cuando el índice y la cadena discrepan, **manda la cadena**.

---

*Siguiente: [Despliegue y redespliegue](01-despliegue-y-redespliegue.md) ·
[Incidentes](03-incidentes.md) · Manual técnico:
[`RepoTecnico/Manuales/03-operacion/README.md`](../../../RepoTecnico/Manuales/03-operacion/README.md)*
