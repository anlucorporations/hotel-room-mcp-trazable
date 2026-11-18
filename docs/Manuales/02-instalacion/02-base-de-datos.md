# 02 · Base de datos: qué guarda y cómo se copia

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/02-instalacion/02-base-de-datos.md`](../../../RepoTecnico/Manuales/02-instalacion/02-base-de-datos.md).
> **Nota importante**: este manual describe la base **local de desarrollo** (Windows).
> La base de **producción** ya **NO es Cloud SQL**: vive en **PostgreSQL 18 en un contenedor
> Docker** (`hotel-postgres`) en la VM `vm-databases` (10.140.0.2:**5433**), y se describe al final.

## Empezar en 5 minutos

1. Crea el usuario, la base y la extensión `pgcrypto` (manual de instalación, paso 3).
2. Arranca el worker una vez: **crea las 13 tablas él solo**.
3. Comprueba con `psql "$env:DATABASE_URL" -c "\dt"` que salen 13 tablas.
4. Para hacer una copia: `pg_dump --no-owner --no-privileges -d "$env:DATABASE_URL" -f copia.sql`.

## Cómo se guarda cada cosa

| Dato | Regla |
|---|---|
| Dinero | Siempre en **wei** (la unidad mínima de ETH), sin decimales intermedios |
| Direcciones | Texto de 42 caracteres que empieza por `0x` |
| Fechas de noche | Formato `AAAA-MM-DD` |
| Identificadores internos | Números UUID generados con `gen_random_uuid()` (por eso hace falta `pgcrypto`) |
| Datos personales de viajeros | **No se guardan** (decisión de diseño) |

## Cómo se numera una noche (el `tokenId`)

Cada noche tiene un número que se construye así:

```
número de noche = habitación × 100.000.000 + AAAAMMDD
Ejemplo: habitación 102, noche 15-jun-2026  →  10220260615
```

## Las 50 habitaciones y su royalty

| Habitaciones | Tipo | Royalty (para el hotel en cada reventa) |
|---|---|---|
| 101–115 | simple | 5 % |
| 116–130 | doble | 5 % |
| 201–220 | suite | 10 % |

## Las 13 tablas, agrupadas

| Grupo | Tablas | Qué guardan |
|---|---|---|
| Inventario y ventas | `nfts`, `listings`, `sale_events` | Las noches, las ofertas de reventa y las ventas |
| Operadores | `admin_users`, `admin_sessions`, `mfa_recovery_codes` | Accesos del personal y códigos de rescate |
| Comunicaciones | `email_notifications`, `push_subscriptions` | Cola de correos y avisos push |
| Recepción | `checkin_contingency_logs` | Check-ins asistidos, sin datos personales |
| Worker | `worker_checkpoints`, `worker_processed_logs`, `worker_aggregate_counters`, `worker_sale_history` | Hasta dónde ha leído la cadena y las cifras del dashboard |

Puntos clave:

- El **estado** de cada noche en la base es un espejo de la cadena: `AVAILABLE`, `CONFIRMING`,
  `SOLD`, `BURNED`, `CHECKED_IN`. **La verdad está en la cadena**.
- El dashboard y el histórico leen la tabla del worker (`worker_sale_history`), no la de ventas
  crudas, porque sus fechas son más fiables.

## Cómo se crean y cambian las tablas

Las tablas se crean **solas al arrancar** el worker o la web (migración automática e incremental).
Si eres la persona que programa:

1. No crees tablas a mano: añade la sentencia al esquema del migrador, siempre con
   `IF NOT EXISTS`.
2. **El orden importa**: si añades una columna y un índice sobre ella, la columna va **antes**.
3. Actualiza el diccionario de datos en el mismo cambio.
4. Ejecuta `pnpm --filter @hotel/shared test`: hay una prueba-guía que comprueba el orden y la
   paridad con la referencia histórica.

## Copias de seguridad

### Qué necesita copia y qué no

| Dato | ¿Necesita copia? |
|---|---|
| Propiedad, ventas, check-ins, royalties | No: se reconstruyen **leyendo la cadena** |
| Índice, cifras del dashboard | Sí, pero es reconstruible |
| **Operadores** (contraseñas y semillas TOTP) | **Sí, y es lo único que no se puede reconstruir** |
| Cola de correos, push | Sí (se pierden avisos, no dinero) |

### Copia manual (local)

```powershell
pg_dump --no-owner --no-privileges -d "$env:DATABASE_URL" -f hotel_backup.sql
Get-FileHash hotel_backup.sql -Algorithm SHA256     # huella para comprobar después
```

### Copia de PRODUCCIÓN (vm-databases) — «pendiente de confirmar»

La base de producción ya **no es Cloud SQL**, así que **el backup automático de Cloud SQL ya no
aplica**. El respaldo es por **dumps manuales hacia un bucket** de Google Cloud:

```bash
# Desde la VM vm-databases, por SSH:
sudo docker exec hotel-postgres pg_dump -U hotel_admin -d hotel_nft --no-owner --no-privileges \
  | gzip > hotel_nft_$(date +%F).sql.gz   # y subirlo al bucket
```

**Pendiente de confirmar**: el **cron** que automatice estos dumps hacia el bucket. Hasta que
exista, el respaldo es manual.

### Prueba automática de recuperación

```powershell
pnpm test:dr
```

Hace un volcado real, lo restaura en un esquema aparte y compara **tabla por tabla**.
Última ejecución documentada: 283 filas comparadas, 6/6 tablas idénticas, restauración en 0,73 s.

### Si se pierde la base (runbook en 7 pasos)

1. Provisiona PostgreSQL, crea el rol `hotel_admin`, la base y `pgcrypto`.
2. Restaura el último volcado: `psql -d "$env:DATABASE_URL" -f hotel_backup.sql`.
3. Comprueba la huella SHA-256 del volcado.
4. Arranca el worker: aplica las migraciones y **reindexa desde la cadena**.
5. Comprueba que las cifras del dashboard cuadran con la cadena.
6. Reapropria los operadores que falten.
7. Avisa a recepción y al propietario: las sesiones anteriores **ya no valen**.

## Retención y huecos conocidos

| Dato | Plazo | Estado |
|---|---|---|
| Correos enviados | 90 días | La purga existe pero **no se ejecuta sola** |
| Sesiones caducadas | Según su expiración | Sin limpieza automática |
| IP y navegador de operadores | Sin plazo definido | **Hueco abierto**: se guardan en claro |
| Datos de viajeros | No se guardan | Decidido y comprobado |

## La base de PRODUCCIÓN: PostgreSQL 18 en Docker en `vm-databases`

> **Ya NO es Cloud SQL** (migrado el 2026-11-16). El esquema de 13 tablas es el mismo.

| Elemento | Valor |
|---|---|
| Servidor | VM **`vm-databases`** (10.140.0.2, en la red privada `plataforma-vpc`) |
| Contenedor | `hotel-postgres` (imagen `postgres:18`, reinicio automático, volumen propio) |
| Puerto | **10.140.0.2:5433** (el 5432 de esa VM lo ocupa otro PostgreSQL compartido) |
| Base / usuario | `hotel_nft` / `hotel_admin` (misma contraseña del secreto `hotel-database-url` v2) |
| Extensión | `pgcrypto` instalada por el superusuario |
| Cómo llega Cloud Run | Por la red privada: peering entre VPCs + regla de firewall `allow-hotel-pg-5433` (puerto 5433 desde la subred de la plataforma) |

Para operar se entra **por SSH a la VM** (el secreto de contraseña no autentica desde fuera del
contenedor):

```bash
sudo docker exec hotel-postgres psql -U hotel_admin -d hotel_nft -c "\dt"   # 13 tablas
sudo docker exec hotel-postgres psql -U postgres -d hotel_nft -c "\dx"     # pgcrypto presente
```

Incidente resuelto al migrar: los objetos de la base habían quedado a nombre del usuario
`postgres` y el worker no podía arrancar; se reasignaron todos a `hotel_admin`.

Respaldo: **dumps manuales hacia bucket**; el cron que los automatiza está **pendiente de
confirmar**. Cloud SQL solo se cita como historia de la migración.

---

*Volver: [Instalación](README.md) · Manual técnico:
[`RepoTecnico/Manuales/02-instalacion/02-base-de-datos.md`](../../../RepoTecnico/Manuales/02-instalacion/02-base-de-datos.md)*
