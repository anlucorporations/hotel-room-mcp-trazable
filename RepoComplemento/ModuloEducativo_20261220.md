# Módulo Educativo de Onboarding — Hotel Marina del Sol

> **Proyecto**: `hotel-room-mcp-trazable` · **Versión**: `v0.1.3-dirty`
> **Audiencia**: nuevos desarrolladores en onboarding, estudiantes o usuarios finales en capacitación
> **Fecha serial**: 20261220 · **Formato**: Marp / Slidev
> **Objetivo**: comprender la plataforma, su estructura y ejecutar un caso real desde cero

---

<!-- 
title: Hotel Marina del Sol — Módulo de Onboarding
subtitle: Plataforma NFT de Reservas · Guía práctica para nuevos desarrolladores
author: Equipo Técnico Anlu ES
date: 2026-12-20
-->

---

## 1. Portada y objetivos de aprendizaje

**Hotel Marina del Sol** — Plataforma NFT de Reservas

Al finalizar este módulo podrás:

- Explicar qué hace la plataforma y cómo tokeniza noches de habitación
- Navegar la estructura de carpetas del monorepo y entender cada paquete
- Desplegar el proyecto localmente con `anlu-deploy`
- Verificar que todos los servicios estén saludables (`5/5 health ok`)
- Entender el flujo desde la alta de una habitación hasta la venta on-chain

```bash
# Verificación rápida del entorno
/srv/dev/anlu/bin/anlu-deploy status /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

---

## 2. Conceptos fundamentales previos

Antes de empezar, asegúrate de entender estos conceptos:

| Concepto | Qué significa en este proyecto |
|---|---|
| NFT ERC-721 | Cada noche de habitación es un token único y no fungible |
| Royalty (EIP-2981) | El hotel recibe un porcentaje en cada reventa de la noche |
| Smart contract | Código que se ejecuta en la cadena (Anvil, chainId 31337) |
| Back-office | Panel de administración con doble factor (contraseña + TOTP) |
| anlu-deploy | Herramienta de despliegue local de Anlu ES (sin CI/CD remoto) |

> La cadena vigente es un Anvil global compartido: no se reinicia ni se resetea.

---

## 3. Recorrido guiado por la estructura de carpetas

```text
hotel-room-mcp-trazable/
├── apps/web/          Next.js — tienda, back-office, recepción, suites, terminal
├── apps/worker/       Node — listener on-chain, colas, anclaje, quema, retención
├── apps/mcp/          Node — servidor MCP de solo lectura
├── apps/monitor/      Node — sondeo de salud y vigilancia de cadena
├── packages/contracts Foundry — contratos inteligentes (HotelNights, etc.)
├── packages/shared    TypeScript — dominio, BD, Redis, auth, deployments
├── packages/config    Presets — tsconfig, ESLint, Tailwind
├── scripts/           Operación, migraciones, proxy, carga, E2E
├── anlu.yaml          Manifiesto de despliegue (servicios, puertos, rutas, secretos)
├── docker-compose.yml Compose de aplicación (sin servicios de estado locales)
└── Dockerfile         Imagen única; componente por ARG APP
```

```bash
# Explorar los paquetes del workspace
ls apps/ packages/
# Ver scripts disponibles en la raíz
cat package.json | grep -A 20 '"scripts"'
```

---

## 4. Tutorial práctico: despliegue y verificación

### Paso 1 — Validar el manifiesto

```bash
/srv/dev/anlu/bin/anlu-deploy validate /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

Resultado esperado: validación exitosa de `anlu.yaml` y `docker-compose.yml`.

### Paso 2 — Desplegar

```bash
/srv/dev/anlu/bin/anlu-deploy up /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

Esto construye y levanta `web`, `worker`, `mcp`, `monitor` y el sidecar `api`, crea la base/rol del proyecto y publica las rutas públicas.

### Paso 3 — Verificar salud

```bash
/srv/dev/anlu/bin/anlu-deploy status /home/anlucorporationses/workspace/hotel-room-mcp-trazable
```

Resultado esperado: `status: ok` y los 5 health endpoints en `ok`.

### Paso 4 — Probar endpoints públicos

```bash
curl -sS https://hotel.tail528be9.ts.net/hotel/api/health
curl -sS https://hotel.tail528be9.ts.net/api/health
curl -sS https://hotel.tail528be9.ts.net/mcp/health
```

Todos deben responder `200`.

---

## 5. Caso real: de la alta de habitación a la venta

```mermaid
flowchart TD
    A[Alta habitación en rooms] --> B[registerRoom on-chain]
    B --> C[Fotos en room_images]
    C --> D[Publicar con TOTP]
    D --> E[Mint de noches como NFT]
    E --> F[Compra por un cliente]
    F --> G[Venta registrada en sale_events]
```

### Comandos para verificar la cadena

```bash
export PATH="$HOME/.foundry/bin:$PATH"
RPC=http://10.20.0.11:8545

# Verificar cadena
cast chain-id --rpc-url $RPC           # 31337
cast block-number --rpc-url $RPC        # cabeza de cadena

# Verificar contratos
cast code 0x12F4f5fBda81E032d2d63DABB43472f82004814a --rpc-url $RPC | head -c 20
cast call 0x12F4f5fBda81E032d2d63DABB43472f82004814a 'name()(string)' --rpc-url $RPC
```

### Estado actual de datos

La plataforma está en **estado virgen**: 0 habitaciones, 0 noches, 0 ventas. Para poblarla, se debe ejecutar `scripts/planta.ts` o `inject-data.ts` (requiere operador y gas en las hot-wallets).

---

## 6. Cómo ejecutar la batería de pruebas

### Gate local (lint + typecheck + tests)

```bash
pnpm verify              # 7/7 tareas OK en la última pasada
pnpm --filter @hotel/contracts test   # 202 tests de Foundry
```

### Resultados de la última pasada (2026-12-18)

| Paquete | Pruebas | Estado |
|---|---|---|
| `packages/shared` | 782 | ✅ |
| `apps/web` | 1292 + 1 skip | ✅ |
| `apps/worker` | 239 | ✅ |
| `apps/mcp` | 88 | ✅ |
| `apps/monitor` | 45 | ✅ |
| `packages/contracts` | 202 | ✅ |

**Total Vitest**: 2.446 pasadas + 1 skip.

### Pruebas que requieren entorno adicional

- E2E de navegador (Playwright): requiere entorno desplegado
- E2E de contrato (tsx): ciclos on-chain sobre Anvil
- Carga (k6): `scripts/load-tests/`
- Recuperación ante desastres: `scripts/backup/restore-verify.ts`

---

## 7. Errores comunes y solución

| Error | Causa probable | Solución |
|---|---|---|
| Worker en bucle de reinicio | Redis no disponible (`10.20.0.12:6379`) | Verificar que `vm-stateful-es` esté RUNNING y Redis accesible |
| Health `down` en worker | Cabeza de cadena detrás del bloque de despliegue | Verificar Anvil: `cast block-number` |
| Endpoint público 404 | Nodo edge no tiene la ruta publicada | Ejecutar `anlu-deploy up` de nuevo |
| `pnpm verify` falla | Dependencias no instaladas | `pnpm install` con lockfile congelado |
| Contrato sin código | Anvil reiniciado o contrato no desplegado | Redesplegar contratos con Foundry |

---

## 8. Ejercicio práctico final

**Instrucciones**: realiza los siguientes pasos y responde las 3 preguntas al final.

1. Ejecuta `anlu-deploy status` y confirma que los 5 servicios están en `ok`
2. Consulta `https://hotel.tail528be9.ts.net/hotel/api/health` y anota la versión
3. Ejecuta `pnpm verify` y confirma que todas las tareas pasan
4. Consulta la cabeza de cadena con `cast block-number --rpc-url http://10.20.0.11:8545`
5. Verifica que `HotelNights` tiene código: `cast code 0x12F4f5fBda81E032d2d63DABB43472f82004814a --rpc-url http://10.20.0.11:8545`

### Preguntas de autoevaluación

1. **¿Cuántos servicios deben estar saludables para considerar el despliegue exitoso?**
   - Respuesta: 5 servicios (web, worker, mcp, monitor, api).

2. **¿Qué hace el comando `anlu-deploy up`?**
   - Respuesta: valida el manifiesto, comprueba el nodo RPC, crea la base/rol, construye y levanta los contenedores, espera los health, crea el nodo Funnel y guarda el estado.

3. **¿Por qué no hay habitaciones ni noches en la plataforma actualmente?**
   - Respuesta: porque el responsable decidió no ejecutar la inyección de datos en esta ronda; la plataforma está en estado virgen.

---

## 9. Respuestas al ejercicio

1. **5 servicios**: web, worker, mcp, monitor y api, todos con health `ok`.
2. **`anlu-deploy up`**: valida `anlu.yaml` y compose, comprueba/levanta el nodo RPC, crea o actualiza la base/rol, construye y levanta los contenedores con Docker Compose, espera los health declarados, crea/actualiza el nodo Funnel y publica las rutas, guarda el estado en `/srv/dev/anlu/state/hotel.json`.
3. **Estado virgen**: no se ejecutó la inyección de datos; hay 0 habitaciones, 0 noches y 0 ventas. Se requiere fondear hot-wallets y ejecutar `planta.ts` o `inject-data.ts`.

---

## 10. Siguientes pasos recomendados

- Lee [`RepoTecnico/BaseOperaciones/verificacion_datos.md`](verificacion_datos.md) para datos verificados del entorno
- Lee [`RepoTecnico/Propuesta_Despliegue_AnluES_v2.0.md`](Propuesta_Despliegue_AnluES_v2.0.md) para el procedimiento de despliegue completo
- Revisa [`docs/SRS.md`](docs/SRS.md) para los requisitos del sistema
- Explora [`RepoTecnico/Manuales/`](RepoTecnico/Manuales/) para manuales de operación por tema

---

**Fin del módulo educativo.** Renderizar con: `marp ModuloEducativo_20261220.md --pdf --html`
