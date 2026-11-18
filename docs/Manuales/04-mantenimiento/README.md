# 04 · Mantenimiento: dónde se cambia cada cosa y qué reglas no se rompen

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/04-mantenimiento/README.md`](../../../RepoTecnico/Manuales/04-mantenimiento/README.md).
> **Principio**: toda decisión nueva se apunta primero en un ADR (un documento de decisión) y
> todo cambio que protege una regla importante lleva su **prueba-guía** (una prueba que se pone
> roja si alguien la rompe).

## Empezar en 5 minutos

Antes de cerrar cualquier cambio, esto es lo mínimo:

```bash
pnpm typecheck    # comprueba los tipos
pnpm lint         # revisa el estilo
pnpm test         # pasa las pruebas
```

Y si el cambio toca la cadena de bloques: compilar el contrato, **redesplegar**, sincronizar el
registro y pasar las pruebas E2E (con el worker parado).

## Dónde se toca cada cosa

| Quiero cambiar… | Dónde se hace | Qué lo protege |
|---|---|---|
| Las reglas del contrato | `packages/contracts/src/HotelNights.sol` | Exige **redespliegue** (el contrato es inmutable) |
| Las tablas de datos | `packages/shared/src/db/migrator.ts` | Prueba-guía de arquitectura (orden y paridad) |
| Un importe, fecha o tipo | `packages/shared/src/domain/**` | Su prueba hermana |
| Acceso de operadores (TOTP, tokens) | `packages/shared/src/auth/**` | Pruebas-guía de secretos y autenticación |
| Una ruta de API de la web | `apps/web/src/app/api/**/route.ts` | La prueba junto a la ruta |
| Cómo se firma una compra | `apps/web/src/components/buy/verifiedTxRequest.ts` | Prueba-guía del destino único |
| El índice o las cifras | `apps/worker/src/aggregate-*.ts` | Su prueba |
| La cola de correo | `apps/worker/src/email-consumer.ts` | Su prueba |
| La quema programada | `apps/worker/src/burn-scheduler.ts` | Su prueba |
| El check-in | `packages/shared/src/reception/**` | Prueba-guía de recepción + E2E M5 |
| Los resguardos (QR) | `apps/web/src/lib/ticket-ownership.ts` | Prueba-guía de recepción |
| Las gráficas del dashboard | `apps/web/src/components/dashboard/**` | E2E M7 |
| Los colores y el contraste | `apps/web/src/**` | Prueba-guía de accesibilidad (paleta real) |

## Cómo añadir una tabla o columna (migración)

1. Si el cambio es importante, primero el ADR.
2. Añade la sentencia al esquema del migrador, **siempre** con `IF NOT EXISTS`.
3. **El orden importa**: si añades una columna y un índice sobre ella, la columna va **antes**.
   Con el orden inverso, el worker no arranca sobre una base ya creada.
4. Actualiza el diccionario de datos.
5. Ejecuta `pnpm --filter @hotel/shared test` y comprueba que la prueba-guía se pone **roja**
   si rompes el orden a propósito (si nunca falla, no protege nada).
6. Verifica contra una base **ya creada**, no solo contra una vacía.

## Cómo añadir una ruta de API protegida

1. Crea el fichero en `apps/web/src/app/api/<área>/<nombre>/route.ts` (áreas: `admin` y
   `reception`).
2. Valida la sesión **completa** (firma, caducidad y lista de anuladas), no solo que exista la
   cookie.
3. **401** sin sesión válida; **403** con rol ajeno. No los mezcles.
4. Si lee cifras, léelas de la **fuente única** (las agregaciones del worker).
5. Si escribe en la cadena, **nunca** firmes un objeto reconstruido: pasa por el punto único de
   firma.
6. Añade la prueba junto a la ruta: sin sesión → 401; rol ajeno → 403; caso feliz; caso de error.
7. Si protege una regla importante (que no se filtren datos personales, que nadie lea cifras sin
   sesión), añade su **prueba-guía**.

## Cómo añadir una prueba y su prueba-guía

**Prueba normal**: junto al código, con el sufijo `*.test.ts`. Entornos de prueba **herméticos**
(sin conexión real a cadena, base de datos o Redis; hay dobles preparados). Y **nunca** dos
suites a la vez en el mismo ordenador.

**Prueba-guía** (guardián): una prueba que **falla si alguien reintroduce un patrón prohibido**.

1. Escribe la comprobación sobre los **ficheros reales** del repositorio.
2. Compruébala con una sonda: mete el patrón prohibido a propósito, verifica que se pone
   **rojo**, y retírala.
3. Deja el motivo escrito en el comentario de cabecera.
4. Nómbrala `<asunto>-guardian.test.ts`.

## Cómo regenerar los ABI

Los ABI (los "manuales de uso" del contrato) están **generados**: no se editan a mano.

```bash
pnpm contracts:build
pnpm --filter @hotel/contracts gen:abi
pnpm --filter @hotel/shared build
```

Tras un cambio de contrato, además: **redespliegue** y **resincronización** del registro.
Detalle: [03 · Despliegue y redespliegue](../03-operacion/01-despliegue-y-redespliegue.md).

## Reglas del proyecto que no se rompen

- **El contrato es inmutable**: un cambio = redespliegue + registro nuevo + `.env` actualizado.
- Los `.ps1` van en **ASCII puro**.
- **No editar ficheros UTF-8** con `Get-Content -Raw`/`Set-Content` en Windows: corrompe los
  acentos.
- **No se ejecutan dos suites a la vez** en el mismo ordenador.
- **No se hace `push` sin orden expresa del responsable.**
- El pipeline de integración continua es **bloqueante**: si una etapa no está verde, no es
  "ruido".

## Las pruebas-guía que existen hoy

| Prueba-guía | Lo que protege |
|---|---|
| `architecture-guardian` | El **orden** de las migraciones, el ABI canónico en las escrituras, la conexión bloqueante de Redis fuera de las peticiones, que no haya **secretos en el código** y la paridad de tablas |
| `documentation-guardian` | Que cada documento citado exista y que todo caso de uso esté catalogado |
| `legacy-target-guardian` | Una **sola** dirección y un **solo** camino de firma en toda la web |
| `reception-guardian` | La firma del dueño en los **tres** endpoints del resguardo, sin datos personales, consumo de un solo uso |
| `paused-guardian` | La pausa se refleja en las vistas y se diagnostica como estado de negocio |
| `admin-auth-guardian` | El back-office **verifica la sesión antes de leer nada** |
| `secrets-guardian` | Ningún secreto escrito en la web |
| `a11y` | La paleta medida es la real; nada de colores fuera de paleta |
| `guard` | El control de acceso distingue 401 (sin sesión), 403 (rol ajeno) y 500 (infraestructura caída) |

## Cierre de un cambio (checklist)

1. `pnpm typecheck && pnpm lint && pnpm test`.
2. Si toca la cadena: `pnpm test:contracts`, redespliegue, sincronización y E2E (worker parado).
3. Si toca el esquema: migración ordenada, diccionario actualizado, verificación contra base
   existente.
4. Si publicas una cifra de calidad: **instrumento + artefacto**, o se declara **sin medir**.
5. Registra el avance y actualiza el PRD/SRS si cambia un requisito.

---

*Siguiente: [Seguridad](01-seguridad.md) ·
[Rendimiento y cobertura](02-rendimiento-y-cobertura.md) · Manual técnico:
[`RepoTecnico/Manuales/04-mantenimiento/README.md`](../../../RepoTecnico/Manuales/04-mantenimiento/README.md)*
