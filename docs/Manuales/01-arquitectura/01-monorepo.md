# 01 · Mapa del proyecto: dónde vive cada cosa

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/01-arquitectura/01-monorepo.md`](../../../RepoTecnico/Manuales/01-arquitectura/01-monorepo.md).
> **Regla de oro**: cada paquete se construye y se prueba **desde la raíz** con un filtro, y
> **nunca** se ejecutan dos suites de pruebas a la vez en el mismo ordenador (se pisan archivos
> compartidos).

## Empezar en 5 minutos

Si solo quieres ver que todo compila y pasa las pruebas:

```bash
pnpm install          # una vez, al descargar el proyecto
pnpm build            # construye todo
pnpm test             # prueba todo
```

Y si quieres arrancar la web en tu ordenador: `pnpm --filter @hotel/web dev`
(la abre en <http://localhost:3000>).

## Las carpetas grandes, explicadas

| Carpeta | Qué contiene | En palabras |
|---|---|---|
| `apps/web` | La web del hotel | Catálogo, reventa, mis noches, recepción, asistente y back-office |
| `apps/worker` | El trabajador de fondo | Escucha la cadena, guarda el índice, manda correos, quema noches |
| `apps/mcp` | El motor de consultas | Solo lee; prepara la compra pero nunca firma |
| `apps/monitor` | El vigilante | Sondea la salud y avisa por correo si algo falla |
| `packages/contracts` | El contrato | `HotelNights.sol` y sus pruebas; aquí vive también el grifo de pruebas |
| `packages/shared` | Lo común | Dominio, base de datos, autenticación, correos, eventos y el registro de despliegues |
| `scripts/` | Utilidades | Arranque de Redis en Windows, copias de seguridad, medidor de carga |
| `docs/` | Documentación | PRD, SRS, plan y los ADR (decisiones de diseño) |
| `RepoTecnico/` | Estado del proyecto | Datos, entornos, cobertura, auditoría y evidencias |

## La web (`apps/web`), piso a piso

| Ruta | Qué hay |
|---|---|
| `src/app/**/page.tsx` | Páginas públicas: catálogo, reventa, mis noches, histórico, recepción, asistente, privacidad, términos |
| `src/app/admin/**` | Back-office: minteo, dashboard, fondos, roles, royalty, pausa, caducadas |
| `src/app/api/**` | 25 rutas de API (login, recepción, resguardos, wallet, ventas, push, asistente, salud) |
| `src/app/health/**` | Páginas de salud (`live` y `ready`) |
| `src/config/chain.ts` | **El único sitio** con la dirección del contrato y el identificador de red |
| `src/i18n/` | Traducciones (español, inglés, ruso) |
| `e2e/` | Pruebas de navegador (Playwright) y de accesibilidad |

## El worker (`apps/worker`), quién es quién

| Fichero | Qué hace |
|---|---|
| `src/main.ts` | Arranca el worker y **se para en seco** si falta una configuración |
| `src/listener-runtime.ts` | Escucha los eventos de la cadena |
| `src/checkpoint-store.ts` | Recuerda hasta qué bloque ha leído |
| `src/aggregate-store.ts` | Calcula las cifras del dashboard |
| `src/email-consumer.ts` | Saca los correos de la cola única |
| `src/burn-scheduler.ts` | Quema noches caducadas a la hora del hotel |
| `src/health.ts` | Responde `/health` con el estado (`lag`, `emailDegraded`) |

## Contratos (`packages/contracts`), lo esencial

| Fichero | Qué es |
|---|---|
| `src/HotelNights.sol` | El contrato canónico. **Inmutable**: si cambia, se redespliega con otra dirección |
| `src/Faucet.sol` | El **grifo de pruebas**: solo se despliega si se pide (`DEPLOY_FAUCET=true`) |
| `src/HotelNFT.sol`, `src/HotelMarketplace.sol` | Generación antigua, **retirada del proyecto**; hay pruebas que impiden que vuelva |
| `test/` | 20 ficheros de prueba con **202 pruebas** (medido el 2026-10-21) |
| `script/Deploy.s.sol` | Despliegue con reparto de roles |
| `scripts/inject-data.ts` | Inyección de datos de prueba (habitaciones, operadores, ventas) |
| `scripts/e2e/m4…m7*.ts` | Los guiones de las pruebas de punta a punta |

## Los comandos que usarás casi siempre

```bash
pnpm typecheck            # comprueba los tipos de TypeScript
pnpm lint                 # revisa el estilo del código
pnpm test                 # todas las pruebas
pnpm test:contracts       # pruebas del contrato (Foundry)
pnpm test:e2e:m4          # prueba E2E de compra y reventa (y m5, m6, m7, f8)
pnpm test:load            # medidor de carga
pnpm test:dr              # prueba de copia y restauración de la base de datos
pnpm contracts:build      # compila el contrato
pnpm --filter @hotel/contracts sync    # sincroniza el registro de despliegue
pnpm --filter @hotel/web dev           # arranca la web (y worker, mcp, monitor igual)
```

## Reglas que no se rompen en este proyecto

- **No se hace `push` sin orden expresa del responsable.**
- **No ejecutes dos suites a la vez** en el mismo ordenador.
- Los **E2E locales exigen el worker parado** (el worker indexa lo mismo y pisaría los datos).
- Las contraseñas y claves **nunca** van dentro del código ni del repositorio.

## Deuda conocida (cosas imperfectas, dichas a la cara)

- El comando raíz `pnpm deploy:anvil` quedó **corregido** (antes apuntaba a un script que no
  existía); el comando canónico sigue siendo `forge script script/Deploy.s.sol:Deploy …`.
- El HTTP del worker **no pide identificación** y permite peticiones desde cualquier origen:
  no lo expongas a internet sin cerrarlo o ponerle un escudo delante.
- La generación antigua (`HotelNFT` / `HotelMarketplace`) se retiró del proyecto y hay
  pruebas-guía que impiden reintroducirla.

---

*Volver: [01 · Arquitectura](README.md) · Manual técnico:
[`RepoTecnico/Manuales/01-arquitectura/01-monorepo.md`](../../../RepoTecnico/Manuales/01-arquitectura/01-monorepo.md)*
