# Manual de identidad visual — Hotel Marina del Sol

> **Sistema**: **«Atelier»** — identidad **única** para toda la aplicación ·
> **Versión**: **3.0.0** · **Fecha**: **2026-11-12**
> **Alcance**: `apps/web` completo — escaparate público (home, catálogo, ficha, reserva, reventa,
> mis noches), Front Office, Housekeeping/Mantenimiento y `/admin/**` (back-office con scope
> `.admin-surface`). Web responsive ES/EN/RU. La app nativa queda fuera (D-49/D-50).
>
> **Sustituye a**: **«Cal & Sal»** (suite pública) y **«Posidonia»** (suite administrativa), edición
> **2.0.0**. Desde esta versión hay **una sola** paleta, **una sola** pareja tipográfica y **un solo**
> juego de componentes para toda la app: el scope `.admin-surface` deja de ser una segunda identidad
> y solo aísla overrides puntuales del back-office.
>
> **Fuentes de verdad** (este manual **no** las sustituye, las explica):
> `packages/config/tailwind/preset.cjs` (tokens) · `apps/web/src/lib/a11y/palette.ts` (espejo
> medible) · `apps/web/src/app/globals.css` (`:root` de runtime) ·
> `apps/web/src/app/admin-surface.css` (scope del back-office) ·
> `apps/web/src/app/fonts.css` + `apps/web/public/fonts/` (tipografías autohospedadas) ·
> `docs/DISENO-UX.md` (guía de producto) · `docs/ACCESIBILIDAD-WCAG.md` (certificación) ·
> [`analisis_visual.md`](../Viejo/RepoTecnico/analisis_visual.md) (Fase 1).
>
> **Cómo se verifica**: `node scripts/design/contrast-audit.mjs` (pares WCAG 2.1 con veredicto y
> corrección) · `pnpm --filter @hotel/web exec vitest run src/lib` (guardianes de paleta, contraste,
> frontera de controles, tipografía cirílica, tablas, paridad i18n y piezas de marca) ·
> `pnpm --filter @hotel/web exec playwright test e2e/a11y.spec.ts` (axe en navegador real) ·
> `node scripts/design/brand-sheet.mjs` (hoja de identidad generada desde el preset).
>
> **Regla de sincronía**: las tablas de este manual se **derivan del código**. Si un token cambia,
> cambian el preset, el espejo y el guardián — y este documento se actualiza en el mismo commit.

---

## 0. La identidad en una página

**«Atelier»** es un taller de hospitalidad: preciso, sereno y matérico. El azul profundo pone la
estructura, la bruma neutra deja respirar la fotografía y el oro aparece como un hilo fino —un
filete, un *overline*, un detalle— nunca como relleno. La referencia visual es la demo **«Hotel
Chain» de Chrome Labs** ([ver demo](https://googlechromelabs.github.io/webmcp-tools/demos/hotel-chain/)),
de la que se adoptan la paleta azul profundo + bruma + oro, la pareja Manrope/Inter, la cabecera
fija con desenfoque, el hero a sangre, el sobre-título dorado y las tarjetas de imagen con título
blanco.

| Atributo | Decisión de esta versión (3.0.0) |
|---|---|
| **Nombre** | «Atelier» |
| **Idea** | El taller donde se prepara la estancia: orden, luz neutra y un detalle dorado |
| **Lienzo** | `mist` `#F7F9FB` (bruma neutra) |
| **Tinta** | `ink` `#000C1E` (azul profundo, casi negro) |
| **Acción** | `azure` `#000C1E`; hover `azure-deep` `#1A2436` |
| **Registro oscuro** | `navy` `#000C1E` / `navy-soft` `#1A2436` (hero, pie, sidebar) |
| **Detalle** | `gold` `#A78541` (decorativo), `pearl` `#E9C176` y `gold-pale` `#FFDEA5` (solo sobre oscuro) |
| **Tipografía** | **Manrope** (display, 600–800) + **Inter** (UI, 400–700), autohospedadas |
| **Distribución** | Cabecera fija translúcida, hero a sangre, buscador flotante, contenedor 1440 px |
| **Alcance** | Toda la app, incluida la administración (`/admin/**`) |
| **Sustituye a** | «Cal & Sal» + «Posidonia» (v2.0.0); ambas quedan como histórico |

**Qué cambia.** Desaparecen las dos identidades simultáneas: la suite pública y la administrativa
comparten **la misma paleta, la misma tipografía y los mismos componentes**. Se retiran la caliza
cálida, el verde-teal, las cuatro familias serif y el detalle champagne de la edición anterior. La
administración conserva su distribución (sidebar, navbar, migas, `content-wrapper`) y su densidad,
pero se pinta con los tokens de Atelier.

**Qué no cambia.** Las rutas, los datos, la lógica de reserva, los estados honestos de degradación,
los guardianes de accesibilidad y las áreas táctiles de 44 px. El rediseño es **presentacional**.

### 0.1 Una identidad, dos superficies, un solo sistema

| Superficie | Identidad | Dónde se aplica | Qué la distingue |
|---|---|---|---|
| Suite pública | **Atelier** | `preset.cjs` + `globals.css` + componentes públicos | Narrativa editorial: hero a sangre, buscador flotante, tarjetas de imagen |
| Suite administrativa (`/admin/**`) | **Atelier** | Los mismos tokens dentro de `.admin-surface` (`app/admin-surface.css`) | Densidad operativa: sidebar, tablas, formularios y cifras |

El scope `.admin-surface` **no define una paleta distinta**: re-declara los mismos valores para
permitir overrides puntuales del back-office. Cualquier color nuevo se declara en el preset, no en
el scope.

---

## 1. Brief y concepto

**Qué es.** La plataforma de reservas del Hotel Marina del Sol (50 habitaciones, Alicante): noches
en propiedad y trazables, reserva directa desde la web y suites operativas para el personal.

**Personalidad.** *Serena, precisa y hospitalaria.* Atelier no decora: **compone**. El azul profundo
sostiene la jerarquía, la bruma neutra deja que la fotografía sea la protagonista y el oro marca el
detalle que merece atención (una categoría, una cita, un filete). La marca no grita y no usa el lujo
como ruido: lo usa como **una línea**.

**Tono.** Claro, directo y sin jerga delante del huésped — pero **honesto**: cuando algo no se puede
comprobar (RPC caído, contrato en pausa, tarifa no publicada), la interfaz lo dice; nunca ofrece una
acción que vaya a fallar (ADR-23, D-11).

**Público y contextos de uso.**

| Contexto | Quién | Qué necesita del sistema visual |
|---|---|---|
| Escaparate (`/`, `/catalogo`, `/habitaciones/[room]`, `/reservar`, `/reventa`, `/mis-noches`) | Huésped, comprador | Confianza, fotografía, jerarquía editorial, reserva sin fricción |
| Front Office (`/recepcion`) | Recepcionista | Densidad legible, estados claros, tablero del día |
| Housekeeping / Mantenimiento | Personal en movilidad | Un toque por acción, áreas de 44 px, contraste alto |
| Administración (`/admin/**`) | Propietario | Sidebar estable, formularios seguros, cifras verificables |

**Referencias y qué se tomó de cada una.**

| Referencia | Se adoptó | Se descartó |
|---|---|---|
| **«Hotel Chain»** de Chrome Labs ([demo](https://googlechromelabs.github.io/webmcp-tools/demos/hotel-chain/)) | El **azul profundo + bruma + oro** como trío cromático; **Manrope/Inter**; la **cabecera fija** con fondo translúcido y `backdrop-blur`; el **hero a sangre** con velo oscuro y sobre-título dorado; el **buscador flotante** superpuesto al hero; las **tarjetas de imagen** con radio grande y título blanco sobre degradado | Su condición de demo (datos de juguete, sin flujo de reserva real, sin estados degradados), su inventario de componentes limitado y la fotografía genérica de stock |
| **«Cal & Sal» + «Posidonia»** (v2.0.0) | El inventario de componentes y sus estados, la distribución AdminLTE del back-office (D-78/D-80/D-82), la narrativa de hero a sangre + barra de reserva flotante, la escala con `clamp`, las áreas de 44 px y toda la batería de guardianes | La **doble identidad**, la caliza cálida, el azul mar, el verde-teal, las cuatro familias serif (Cormorant, Onest, Spectral, Inter Tight) y el detalle champagne |
| **«Mediterráneo editorial»** (v1.x) | El registro oscuro editorial, la escala tipográfica modular y los guardianes de accesibilidad | Los 12 tokens cálidos, la fuente Fraunces y la cascada cirílica de respaldo |

**Lo que se toma de la referencia, en una frase.** De «Hotel Chain» se toma **la actitud**: una
interfaz de hotel que se apoya en una foto grande, un azul profundo que ordena y un dorado que
señala; no se copia su contenido ni su arquitectura de información.

---

## 2. Guía de estilo

### 2.1 Color por roles semánticos

Los roles son los que usa el producto; el **token** es el nombre con el que se escribe la clase
(`bg-mist`, `text-ink-soft`…). Los ratios están medidos con WCAG 2.1 (luminancia relativa) sobre los
valores reales del preset; se indica el fondo de cada medición.

| Rol | Token | Muestra | HEX | HSL | Contraste | Uso |
|---|---|---|---|---|---|---|
| `background` | `mist` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#F7F9FB;border:1px solid rgba(0,0,0,.18)"></span> | `#F7F9FB` | `hsl(210 33% 98%)` | 18,57:1 con `ink` | Lienzo de página |
| `background-alt` | `mist-2` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#F2F4F6;border:1px solid rgba(0,0,0,.18)"></span> | `#F2F4F6` | `hsl(210 18% 96%)` | 17,78:1 con `ink` | Bandas, filas alternas, sidebar claro |
| `surface` | `shell` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#FFFFFF;border:1px solid rgba(0,0,0,.18)"></span> | `#FFFFFF` | `hsl(0 0% 100%)` | 19,60:1 con `ink` | Tarjetas, formularios, modales |
| `surface-raised` | `arena` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#ECEEF0;border:1px solid rgba(0,0,0,.18)"></span> | `#ECEEF0` | `hsl(210 12% 93%)` | 16,85:1 con `ink` | Superficie elevada y hover del sidebar |
| `text-primary` | `ink` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#000C1E;border:1px solid rgba(0,0,0,.18)"></span> | `#000C1E` | `hsl(216 100% 6%)` | 19,60 / 18,57:1 | Texto principal y registro oscuro |
| `text-secondary` | `ink-soft` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#505F76;border:1px solid rgba(0,0,0,.18)"></span> | `#505F76` | `hsl(216 19% 39%)` | 6,48 / 6,14 / 5,88:1 | Texto secundario, ayudas, metadatos |
| `primary-brand` / `interactive` / `focus-ring` | `azure` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#000C1E;border:1px solid rgba(0,0,0,.18)"></span> | `#000C1E` | `hsl(216 100% 6%)` | 19,60:1 con `shell` | Acción primaria, enlaces, foco |
| `interactive-hover` | `azure-deep` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#1A2436;border:1px solid rgba(0,0,0,.18)"></span> | `#1A2436` | `hsl(219 35% 16%)` | 15,56:1 con `shell` | Hover y pulsado |
| `surface-dark` | `navy` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#000C1E;border:1px solid rgba(0,0,0,.18)"></span> | `#000C1E` | `hsl(216 100% 6%)` | 19,60:1 con `shell` | Hero, pie y sidebar de administración |
| `surface-dark-alt` | `navy-soft` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#1A2436;border:1px solid rgba(0,0,0,.18)"></span> | `#1A2436` | `hsl(219 35% 16%)` | 15,56:1 con `shell` | Superficie oscura secundaria y hover |
| `premium-dark` | `pearl` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#E9C176;border:1px solid rgba(0,0,0,.18)"></span> | `#E9C176` | `hsl(39 72% 69%)` | 11,53 / 9,15:1 | Detalle premium **solo** sobre oscuro |
| `brand-gold` | `gold` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#A78541;border:1px solid rgba(0,0,0,.18)"></span> | `#A78541` | `hsl(40 44% 45%)` | **3,28:1 sobre `mist`** | Filetes, iconos y decoración; **nunca texto sobre claro** |
| `brand-gold-pale` | `gold-pale` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#FFDEA5;border:1px solid rgba(0,0,0,.18)"></span> | `#FFDEA5` | `hsl(38 100% 82%)` | 15,16:1 sobre `navy` | Dorado pálido decorativo sobre oscuro |
| `accent-fill` | `coral` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#7A5A1E;border:1px solid rgba(0,0,0,.18)"></span> | `#7A5A1E` | `hsl(39 61% 30%)` | 6,35:1 con `shell` | Relleno de atención con texto blanco |
| `accent-text` | `coral-text` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#5D4201;border:1px solid rgba(0,0,0,.18)"></span> | `#5D4201` | `hsl(42 98% 18%)` | 9,35 / 8,86:1 | Acento y **overline** sobre claro |
| `premium-light` | `amber` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#7A5A1E;border:1px solid rgba(0,0,0,.18)"></span> | `#7A5A1E` | `hsl(39 61% 30%)` | 6,35:1 con `shell` | Etiqueta premium con texto blanco |
| `available` | `fern` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#2F6B4F;border:1px solid rgba(0,0,0,.18)"></span> | `#2F6B4F` | `hsl(152 39% 30%)` | 6,29:1 con `shell` | Estado «disponible» |
| `border` / `divider` | `line` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#E0E3E5;border:1px solid rgba(0,0,0,.18)"></span> | `#E0E3E5` | `hsl(204 9% 89%)` | 1,29 / 1,22:1 | Filetes **decorativos** (no controles) |
| `border-strong` | `line-strong` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#74777F;border:1px solid rgba(0,0,0,.18)"></span> | `#74777F` | `hsl(224 5% 48%)` | 4,48 / 4,24 / 4,06:1 | **Frontera de controles** (WCAG 1.4.11) |
| `success` / `success-bg` | — | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#065F46;border:1px solid rgba(0,0,0,.18)"></span> | `#065F46` / `#E3F5EE` | `hsl(163 88% 20%)` / `hsl(157 47% 93%)` | 6,79:1 | Confirmaciones |
| `warning` / `warning-bg` | — | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#8B6E35;border:1px solid rgba(0,0,0,.18)"></span> | `#8B6E35` / `#FDF3D9` | `hsl(36 44% 38%)` / `hsl(43 90% 92%)` | 4,52:1 | Avisos |
| `error` / `error-bg` | — | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#BA1A1A;border:1px solid rgba(0,0,0,.18)"></span> | `#BA1A1A` / `#FDE9E9` | `hsl(0 76% 42%)` / `hsl(0 83% 95%)` | 5,54:1 | Errores y bloqueos |
| `info` / `info-bg` | — | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#33547A;border:1px solid rgba(0,0,0,.18)"></span> | `#33547A` / `#E6EDF6` | `hsl(212 41% 34%)` / `hsl(214 47% 93%)` | 6,62:1 | Información y ayuda |
| Interactivo | `sea-blue` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#1E6091;border:1px solid rgba(0,0,0,.18)"></span> | `#1E6091` | `hsl(203 68% 34%)` | 4,92:1 sobre shell ✅ | Botones, enlaces, acciones |
| Interactivo-hover | `sea-blue-dark` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#154E76;border:1px solid rgba(0,0,0,.18)"></span> | `#154E76` | `hsl(203 68% 28%)` | 6,64:1 sobre shell ✅ | Hover y pulsado de interactivo |
| Focus-ring | `sea-blue-light` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#5A9BD4;border:1px solid rgba(0,0,0,.18)"></span> | `#5A9BD4` | `hsl(203 63% 59%)` | Anillo de foco (3,4:1 sobre shell) | Focus visible de accesibilidad |
| Ocre oscuro | `dark-ochre` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#8B6E35;border:1px solid rgba(0,0,0,.18)"></span> | `#8B6E35` | `hsl(36 44% 38%)` | 4,52:1 sobre shell ✅ | Texto de advertencia sobre claro |
| Olivo | `olive` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#6B8E23;border:1px solid rgba(0,0,0,.18)"></span> | `#6B8E23` | `hsl(81 50% 41%)` | 4,08:1 texto grande sobre shell ✅ | Etiquetas y acentos |
| Terracota | `terracotta` | <span style="display:inline-block;width:18px;height:12px;border-radius:2px;background:#E07A5F;border:1px solid rgba(0,0,0,.18)"></span> | `#E07A5F` | `hsl(13 65% 62%)` | 8,54:1 sobre navy ✅ (SOLO sobre oscuro) | Detalle decorativo sobre fondos oscuros |

**Notas de la tabla.**

- **El azul profundo es uno solo.** `ink`, `azure` y `navy` comparten el mismo HEX `#000C1E` porque
  el mismo azul es tinta, acción y registro oscuro. Son **roles distintos** con el mismo valor —no
  alias— y el guardián los mide por separado. Lo mismo ocurre con `azure-deep` / `navy-soft`
  (`#1A2436`).
- **`coral` y `amber` comparten valor** (`#7A5A1E`) por decisión de paleta, pero **no son
  intercambiables**: `coral` es relleno de atención y `amber` etiqueta premium. El rol manda.
- **El oro de marca `gold #A78541` no vale como texto sobre claro.** Sobre `mist` mide **3,28:1** y
  sobre `shell` **3,46:1**: incumple AA para texto normal (4,5:1) y la marca lo reserva a
  decoración. Para texto en claro se usa `coral-text #5D4201` (9,35:1 sobre `shell`; 8,86:1 sobre
  `mist`), que es el token del **overline**.
- **El overline nunca es `gold` sobre claro.** Sobre lienzo claro va con `coral-text`; sobre hero o
  pie oscuro puede ir con `pearl` (11,53:1 sobre `navy`) o `gold-pale` (15,16:1 sobre `navy`).
- **Los estados entran siempre con su banda**: `text-success` sobre `success-bg`, `text-warning`
  sobre `warning-bg`, etc. No se usa el color de estado suelto sobre un fondo arbitrario.

### 2.2 Tipografía

Dos familias, **una sola pareja en toda la app**, autohospedadas en `apps/web/public/fonts/` y
declaradas en `apps/web/src/app/fonts.css`:

- **Display/titulares — Manrope** (variable, 400–800). Se usa en **600–800** para titulares, precios
  y nombres de habitación. Trazo geométrico y hospitalario, con tracking negativo en tamaños
  grandes.
- **UI/texto — Inter** (variable, 400–700). Navegación, párrafos, formularios, botones, tablas y
  metadatos. Cuerpo base de **17 px**.
- **Cirílico**: ambas publican `latin` + `cyrillic` en los mismos ficheros variables
  (`manrope-*-400-800.woff2`, `inter-*-400-700.woff2`), de modo que **RU se pinta con las fuentes de
  marca**. Lo vigila `apps/web/src/lib/a11y/cyrillic-fonts.test.ts`.
- **Fallback**: `Manrope, "Segoe UI", system-ui, sans-serif` para display e
  `Inter, system-ui, -apple-system, sans-serif` para UI. Ningún build depende de
  `fonts.gstatic.com`.
- **Legibilidad**: cuerpo ≥ 16 px (17 px reales), interlineado ≥ 1,5 y medida de línea ≤ 66 ch
  (`max-w-prose`).

| Nivel | Familia | Tamaño rem | Tamaño px | Peso | Line-height | Letter-spacing | Uso |
|---|---|---|---|---|---|---|---|
| `display` | Manrope | `clamp(2.75rem, 1.85rem + 4.2vw, 5rem)` | 44 → 80 | 700 (600–800) | 0,98 | −0,02em | Titular del hero a sangre |
| `h1` | Manrope | `clamp(2.25rem, 1.6rem + 2.9vw, 3.875rem)` | 36 → 62 | 700 (600–800) | 1,03 | −0,015em | Título de página |
| `h2` | Manrope | `clamp(1.625rem, 1.3rem + 1.45vw, 2.375rem)` | 26 → 38 | 700 | 1,10 | −0,01em | Sección |
| `h3` | Manrope | `1.3125rem` | 21 | 600 | 1,25 | — | Subtítulo y tarjeta destacada |
| `h4` | Manrope | `1.0625rem` | 17 | 600 | 1,35 | — | Cabecera de tarjeta |
| `body-lg` | Inter | `1.1875rem` | 19 | 400 | 1,60 | — | Entradilla editorial |
| `body` | Inter | `1.0625rem` | 17 | 400 | 1,55 | — | Texto base |
| `body-sm` | Inter | `0.9375rem` | 15 | 400 | 1,55 | — | Tablas densas y ayudas de personal |
| `small` | Inter | `0.875rem` | 14 | 400 / 500 | 1,50 | — | Etiquetas y ayudas |
| `caption` | Inter | `0.8125rem` | 13 | 400 | 1,40 | 0,01em | Pie de foto y metadatos |
| `overline` | Inter | `0.75rem` | 12 | 600 / 700 | 1,40 | **0,16em** | *Eyebrow* en mayúsculas (`coral-text`) |
| `micro` | Inter | `0.75rem` | 12 | 500 / 600 | 1,40 | 0,04em | Etiquetas y contadores |
| `code` | Mono del sistema | `0.875rem` | 14 | 400 | 1,40 | — | Hash, `tokenId`, direcciones (monoespaciada) |

**Reglas tipográficas.**

1. **Un `<h1>` por página** y jerarquía `h2` → `h3` sin saltos.
2. **Manrope solo en titulares y cifras de marca**; los párrafos largos van en Inter. No se usa
   Manrope para textos corridos ni Inter para el hero.
3. **No se añaden familias nuevas** (ni serif decorativas, ni una tercera sans). La identidad tiene
   dos.
4. **El overline va en mayúsculas, con 0,16em de tracking y `coral-text`** sobre claro. Su prima
   sobre oscuro es `pearl` o `gold-pale`.
5. **Los números de precio y ocupación usan `font-display` + `tabular-nums`** si están en tabla,
   para que las columnas no bailen.

### 2.3 Espaciado, radios, elevación y movimiento

**Espaciado (base 4 px).** Escala cerrada; no se inventan pasos intermedios (`10`, `18`, `36`…).

| Paso | Valor | Uso |
|---|---|---|
| `1` | 4 px | Separación de icono y texto, ajustes ópticos |
| `2` | 8 px | Interior de chips y botones pequeños |
| `3` | 12 px | Separación entre etiqueta y campo |
| `4` | 16 px | Gap de listas, padding de tarjetas compactas |
| `6` | 24 px | Gap de rejilla y padding de tarjeta |
| `8` | 32 px | Separación entre bloques de una sección |
| `12` | 48 px | Padding vertical de sección en tablet |
| `16` | 64 px | Padding vertical de sección en desktop |

**Radios de borde.**

| Token | Valor | Uso |
|---|---|---|
| `rounded-brand-xs` | 6 px | Chips, etiquetas densas y campos compactos |
| `rounded-brand-sm` | 12 px | Inputs, selects y botones |
| `rounded-brand` | 18 px | Tarjetas pequeñas y paneles |
| `rounded-brand-lg` | 28 px | Tarjetas de imagen, hero cards y modales |
| `rounded-pill` | 9999 px | Pastillas, filtros y avatares |

**Elevación.** Sombras difusas y teñidas de tinta y arena; nunca negras ni duras.

| Token | Valor | Uso |
|---|---|---|
| `shadow-card` | `0 1px 2px rgba(21,34,44,.05), 0 8px 24px rgba(139,122,98,.12)` | Tarjetas en reposo |
| `shadow-card-hover` | `0 16px 36px rgba(21,34,44,.14)` | Hover de tarjeta |
| `shadow-modal` | `0 28px 72px rgba(15,40,51,.24)` | Modales y buscador flotante |

**Movimiento.** Curva `ease-brand` `cubic-bezier(.21,.68,.27,.99)`, revelado escalonado ≤ 0,6 s,
hover de tarjeta `translateY(-5px)` + zoom suave de la foto. **Se respeta
`prefers-reduced-motion`**: animaciones y retardos se anulan.

### 2.4 Rejilla y breakpoints

La app es **mobile-first**. El contenedor máximo es **1440 px**; el hero es a sangre y no se limita.

| Rango | Breakpoint | Columnas | Gutter | Margen lateral | Uso |
|---|---|---|---|---|---|
| Móvil | < 768 px (base 320) | 4 | 16 px | 20 px | Una columna, acciones a ancho completo |
| Tablet | ≥ 768 px (`tablet:`) | 8 | 24 px | 32 px | Dos columnas, tablas densas, sidebar plegable |
| Desktop | ≥ 1024 px (`desktop:`) | 12 | 32 px | 40 px | Contenedor 1440 px, sidebar fija, dos columnas de contenido |

- **Contenedor**: `mx-auto w-full max-w-[1440px] px-5 tablet:px-8 desktop:px-10`.
- **Lectura**: `max-w-prose` (66 ch) para párrafos; el texto nunca ocupa todo el ancho de 1440 px.
- **Rejilla de tarjetas**: 1 columna en móvil, 2 en tablet, 3 en desktop (4 solo en catálogos
  amplios y con tarjetas de proporción 4/3).
- **Área táctil mínima**: 44 × 44 px en toda acción (`min-h-touch`, `min-w-touch`).

### 2.5 Estructura y distribución de referencia (home)

| Bloque | Composición | Reglas de implementación |
|---|---|---|
| **Cabecera fija** | Logo, navegación, cuenta; fondo blanco translúcido y desenfoque | `fixed` en la home y `sticky` en el resto; `bg-shell/85 backdrop-blur-xl supports-[backdrop-filter]:bg-shell/70` + filete `border-line`, texto `ink`. El hero compensa la altura con `pt-36`/`pt-40`. Se retiró el antiguo velo `.site-header--overlay`: la legibilidad viene del fondo claro translúcido |
| **Hero a sangre** | Foto, velo oscuro, overline dorado, titular `display` y entradilla, **alineado a la izquierda** | `relative min-h-[640px] tablet:min-h-[86vh]`; imagen `absolute inset-0 object-cover`; velo `bg-navy/75` (mínimo 75 %); contenedor `max-w-7xl`; overline `text-overline font-bold uppercase tracking-[0.3em] text-pearl`; titular `text-display font-extrabold leading-[0.95] tracking-tighter text-shell` con `max-w-[16ch]` |
| **Buscador flotante** | Barra de reserva superpuesta al borde inferior del hero | `relative z-10 -mt-14 tablet:-mt-16 mx-auto max-w-6xl`, `rounded-brand-lg bg-shell shadow-modal`; rótulos en `text-micro uppercase tracking-[0.16em] text-ink-soft`; campos con `border-line-strong` y `min-h-touch`; botón `bg-azure text-shell rounded-brand-sm` con icono de lupa |
| **Secciones** | Título `h2` con filete dorado, entradilla `body` en `ink-soft`, contenido en rejilla | Contenedor 1440 px y padding `py-20 tablet:py-28`; bandas alternas `bg-shell` sobre el lienzo `mist`; el título usa `.section-heading` (Manrope 800, tracking −0,03em) con filete `::before` de 56 × 2 px en `gold` (decorativo, nunca texto) |
| **Tarjetas con imagen** | Foto, radio grande, título blanco sobre degradado | `rounded-brand-lg overflow-hidden`; degradado `from-navy/85 to-transparent` (planes y habitaciones) y `from-navy/90` (galería); título `text-shell` y overline `text-pearl`; la foto escala a `1.03` en hover |
| **Banda de marca** | Dos columnas: imagen + contenido con lista de iconos circulares y CTA oscuro | `grid gap-8 tablet:grid-cols-2 items-center`; iconos `h-11 w-11 rounded-pill bg-arena text-azure`; CTA `bg-azure text-shell hover:bg-azure-deep` |
| **Cita centrada** | Texto grande, filete dorado y overline | `mx-auto max-w-prose text-center`; filete de 48 × 1 px con `bg-gold` (decorativo); overline en `coral-text` sobre claro |
| **Pie en 4 columnas** | Marca, tres columnas de enlaces y barra inferior | `bg-mist-2 border-t border-line`; wordmark `font-display text-[44px] font-extrabold tracking-tighter`; rótulos `text-overline font-bold uppercase tracking-[0.22em] text-coral-text`; enlaces `text-ink-soft hover:text-ink`; barra inferior `text-micro uppercase tracking-[0.14em]` |

**Proporción y ritmo.** El hero ocupa el 86 % del viewport como máximo; el buscador invade 56–64 px
del hero (`-mt-14`/`-mt-16`); las secciones respiran 80 px en móvil y 112 px en desktop
(`py-20 tablet:py-28`); las tarjetas usan 28 px de radio y el contenido interior 24 px. La home no
lleva más de **una** banda oscura completa (hero).

### 2.6 Superficies oscuras y velo del hero

- El **hero** es el bloque oscuro del escaparate: fotografía a sangre con **velo `navy` al 75 %**
  (`bg-navy/75`). Sobre una foto clara (peor caso, blanco) el compuesto es `#404956` → **9,11:1**
  con `shell`, **8,63:1** con `mist` y **5,36:1** con `pearl` (el sobre-título). Todos ≥ AA.
- **Mínimo admitido: 75 %.** Al 70 % el `pearl` cae a **4,43:1** (justo por debajo de AA para texto
  normal) y al 65 % a **3,68:1**; al 60 % el propio `mist` baja a **4,95:1** y el `pearl` a
  **3,07:1**. Por eso el velo no se reduce.
- Encima se aplica un *scrim* superior (`from-navy/80 via-navy/40 to-transparent`, 208 px) que
  garantiza la lectura de la cabecera sobre cualquier fotografía.
- Sin portada en la base, el hero cae a `bg-navy` plano (19,60:1 con blanco) y **no** desaparece.
- El **pie** ya **no** es oscuro: usa `bg-mist-2` con texto `ink` (17,78:1) y rótulos `coral-text`
  (8,48:1 sobre `mist-2`).
- La **cabecera translúcida** (`bg-shell/85` y `bg-shell/70` con `backdrop-filter`) mantiene el
  texto `ink` por encima de 19:1; el `backdrop-blur` es estético y **no sustituye** al velo del hero.
- La **perla** solo existe sobre `navy`/`navy-soft` (11,53 / 9,15:1); sobre claro **nunca** (1,70:1).
- El **oro `gold`** sobre `navy` mide **5,67:1**: vale como filete, icono o detalle, no como texto
  pequeño de interfaz. Sobre `navy-soft` baja a **4,50:1** (justo en el límite): solo decorativo.

## 3. Tokens: rol → valor → uso → token de código

| Rol | Valor | Uso | Token de código |
|---|---|---|---|
| `background` | `mist` `#F7F9FB` | Lienzo de página | `bg-mist` |
| `background-alt` | `mist-2` `#F2F4F6` | Bandas, filas alternas, sidebar claro | `bg-mist-2` |
| `surface` | `shell` `#FFFFFF` | Tarjetas, formularios, modales | `bg-shell` |
| `surface-raised` | `arena` `#ECEEF0` | Superficie elevada, hover del sidebar | `bg-arena` |
| `text-primary` | `ink` `#000C1E` | Texto principal | `text-ink` |
| `text-secondary` | `ink-soft` `#505F76` | Texto secundario y ayudas | `text-ink-soft` |
| `text-inverse` | `shell` / `mist` | Texto sobre `navy`/`navy-soft` | `text-shell`, `text-mist` |
| `primary-brand` / `interactive` | `azure` `#000C1E` | Acción primaria, enlace, foco | `bg-azure`, `text-azure`, `outline-azure` |
| `interactive-hover` | `azure-deep` `#1A2436` | Hover y pulsado | `hover:bg-azure-deep` |
| `surface-dark` | `navy` `#000C1E` | Hero, pie, sidebar | `bg-navy` |
| `surface-dark-alt` | `navy-soft` `#1A2436` | Oscuro secundario y hover | `bg-navy-soft` |
| `premium-dark` | `pearl` `#E9C176` | Detalle premium sobre oscuro | `text-pearl`, `border-pearl/30` |
| `brand-gold` | `gold` `#A78541` | Filete/icono decorativo | `bg-gold`, `border-gold` |
| `brand-gold-pale` | `gold-pale` `#FFDEA5` | Dorado pálido sobre oscuro | `text-gold-pale`, `bg-gold-pale` |
| `accent-fill` | `coral` `#7A5A1E` | Relleno de atención | `bg-coral` |
| `accent-text` | `coral-text` `#5D4201` | Acento y overline sobre claro | `text-coral-text`, `bg-coral-text` |
| `premium-light` | `amber` `#7A5A1E` | Etiqueta premium con blanco | `bg-amber` |
| `available` | `fern` `#2F6B4F` | Estado «disponible» | `bg-fern`, `text-fern` |
| `border` / `divider` | `line` `#E0E3E5` | Filete decorativo | `border-line`, `divide-line` |
| `border-strong` | `line-strong` `#74777F` | Frontera de control | `border-line-strong` |
| `success` / `success-bg` | `#065F46` / `#E3F5EE` | Confirmación | `text-success`, `bg-success-bg` |
| `warning` / `warning-bg` | `#7A5A0B` / `#FDF3D9` | Aviso | `text-warning`, `bg-warning-bg` |
| `error` / `error-bg` | `#BA1A1A` / `#FDE9E9` | Error | `text-error`, `bg-error-bg` |
| `info` / `info-bg` | `#33547A` / `#E6EDF6` | Información | `text-info`, `bg-info-bg` |
| `focus-ring` | `azure` + `mist-2` | Doble anillo de foco | `outline-azure` + `ring-mist-2` (global) |
| `container` | 1440 px | Ancho máximo de contenido | `max-w-[1440px]` |
| `measure` | 66 ch | Medida de lectura | `max-w-prose` |
| `touch` | 44 px | Área táctil mínima | `min-h-touch`, `min-w-touch` |

**Tokens no cromáticos.**

| Grupo | Tokens | Dónde se declaran |
|---|---|---|
| Tipografía | `display`, `h1`…`h4`, `body-lg`, `body`, `body-sm`, `small`, `caption`, `overline`, `micro`, `code` | `preset.cjs` → `fontSize` |
| Familias | `font-display` (Manrope), `font-sans` (Inter) | `preset.cjs` → `fontFamily`; runtime en `:root` |
| Radios | `brand-xs` 6 · `brand-sm` 12 · `brand` 18 · `brand-lg` 28 · `pill` 9999 | `preset.cjs` → `borderRadius` |
| Elevación | `card` · `card-hover` · `modal` | `preset.cjs` → `boxShadow` |
| Breakpoints | `tablet` 768 px · `desktop` 1024 px | `preset.cjs` → `screens` |
| Movimiento | `ease-brand` | `preset.cjs` → `transitionTimingFunction` |

---

## 4. Inventario de componentes (Atomic Design)

| Nivel | Componentes | Variantes y estados obligatorios |
|---|---|---|
| **Átomos** | `Button` (primario, secundario, ghost, peligro; `sm`/`md`/`lg`) · `Link` · `Badge` (suite, reventa, disponible) · `Chip` de filtro (`aria-pressed`) · `Input`/`Select`/`Textarea` (frontera `line-strong`) · `Checkbox`/`Toggle` · `Stars` (`role="img"` + `aria-label`) · `Overline` · `GoldRule` (filete decorativo) · `Divider` · `Icon` (trazo 2 px) · `Money` (ETH/EUR) | default · hover · **focus-visible** (doble anillo porcelana + azur) · active · **disabled** · loading · error |
| **Moléculas** | `Field` (etiqueta + ayuda + error) · `SearchBar` · `FilterBar` · `DateRangePicker` · `GuestSelector` · `NightCard` · `SuiteCard` · `ExperienceCard` · `TestimonialCard` · `QuoteBlock` · `BookingBar` · `StickySummary` · `ReservationSummary` · `OTPStep` · `QRPanel` · `LiveBadge` · `RoomStatusChip` · `IconList` · `SupplyRow` · `IncidentRow` · `MetricCard` · `ChatBubble`/`ChatComposer` | default · hover · focus · **vacío** · **degradado** |
| **Organismos** | `SiteHeader` · `PublicShell` · `Footer` · **`Hero`** · `CatalogGrid` · `HistoryTable` · **`DataTable`** · `DashboardGrid` · `MintForm` · **`AdminSidebar`/`AdminLayout`** · `DayBoard` · `HousekeepingBoard` · `MaintenanceBoard` · `ResaleManager` · `TxModal` · `OnboardingSheet` · `BrandBand` · `EmptyState` / `DegradedState` | default · cargando · vacío · **degradado** · error |
| **Plantillas** | `PublicShell` (escaparate) · `FrontOfficeShell` (recepción) · `StaffShell` (housekeeping/mantenimiento, móvil) · `AdminLayout` (sidebar fija en `navy`, navbar de Ayuda, cabecera con migas, `content-wrapper` y pie; con `gate`, el acceso se pinta bajo la misma plantilla, D-82) | — |
| **Páginas** | Home `/`, `/habitaciones` y `/habitaciones/[room]`, `/catalogo`, `/reservar`, `/reventa`, `/mis-noches`, `/recepcion`, `/admin/**` y las institucionales | — |

**Componentes clave de la identidad y su contrato.**

| Componente | Ficheros | Reglas que respeta |
|---|---|---|
| `SiteHeader` | `components/layout/SiteHeader.tsx` | `fixed` en la home y `sticky` en el resto; `bg-shell/85 backdrop-blur-xl` + filete `line`; navegación con foco visible y contraste `ink-soft`/`ink` |
| `Hero` | `components/home/Hero.tsx` | Velo `bg-navy/75` (peor caso: `shell` 9,11:1 y `pearl` 5,36:1); imagen de portada sin `lazy` (es el LCP); overline `pearl`; titular a la izquierda; cae a `bg-navy` sin foto |
| `BookingBar` | `components/booking/BookingBar.tsx` + `lib/booking.ts` | Flotante (`-mt-8`), `shadow-modal`, radio `brand-lg`; noche de hoy no vendible (D-4); salida > entrada; errores en línea (`role="alert"`); búsqueda en la URL |
| `NightCard` | `components/catalog/NightCard.tsx` | Imagen 4/3, `rounded-brand-lg`, título `shell` sobre degradado `navy`; enlace a ficha desde título y filete |
| `BrandBand` | `components/home/HomeSections.tsx` | Dos columnas, `IconList` con iconos circulares en `arena`, CTA `bg-azure`; se apila en móvil |
| `QuoteBlock` | `components/home/HomeSections.tsx` | Centrado, `max-w-prose`, filete `bg-gold` de 48 px y overline `coral-text` |
| `DataTable` | `components/ui/DataTable.tsx` | `<caption>` + `scope` col/row + región desplazable con nombre y `tabIndex={0}` |
| `AdminLayout` | `components/admin/AdminLayout.tsx` | Scope `.admin-surface`; cinco piezas (sidebar, navbar, cabecera con migas, `main`, pie); plegado por clase, nunca por `hidden` (`admin-shell.test.ts`) |

---

## 5. Directrices de implementación

### 5.1 Dónde vive cada token

| Pieza | Fichero | Para qué |
|---|---|---|
| **Tokens de Tailwind** | `packages/config/tailwind/preset.cjs` | **Fuente de verdad** de color, tipografía, radios, sombras, breakpoints y áreas táctiles. Genera clases (`bg-mist`, `text-h3`, `rounded-brand-lg`, `shadow-card`…) |
| **Espejo medible** | `apps/web/src/lib/a11y/palette.ts` | Mismos valores en TypeScript para tests de contraste y para SVG/gráficas que pintan valores, no clases. `a11y.test.ts` compara preset y espejo |
| **Runtime** | `apps/web/src/app/globals.css` (`:root`) | Variables CSS (`var(--navy)`), estilos base, foco global y `.section-heading` (filete dorado de sección) |
| **Scope del back-office** | `apps/web/src/app/admin-surface.css` (`.admin-surface`) | Re-declara los tokens de Atelier dentro del back-office y aísla overrides puntuales. **Generado**: no editar a mano; regenerar con `scripts/design/build-admin-surface.mjs` |
| **Tipografías** | `apps/web/src/app/fonts.css` + `apps/web/public/fonts/*.woff2` | `@font-face` de Manrope e Inter (latin + cyrillic), autohospedados |
| **Shell** | `apps/web/src/app/layout.tsx` | Importa `fonts.css`; declara `lang` y la estructura base |
| **Guardianes** | `apps/web/src/lib/**/*.test.ts` | Paleta, contraste, frontera de controles, cirílico, tablas, marca, i18n y shell admin |
| **Impresión y PDF** | `apps/web/scripts/build-manuals.mjs` (`PRINT_CSS`) | Paleta y tipografías del documento imprimible A4 y del PDF descargable. Las caras Manrope/Inter se **embeben como data URI** (el HTML es autocontenido y se imprime desde `file://`), para que el PDF salga con la marca aunque no haya fuentes en el sistema |
| **Ayuda de la plataforma** | `apps/web/src/lib/help/manuals.generated.ts` | **Generado** por el mismo script: navegación temas → secciones → subsecciones y descarga de PDF. Los marcadores `<!-- GENERAR_IMAGEN -->` y los bloques `mermaid` no llegan al lector |

### 5.2 Reglas de token

1. **Un solo origen.** Un color nuevo se declara en el **preset** y en el **espejo** (`palette.ts`)
   en el **mismo commit**; el test comparativo se pone rojo si divergen.
2. **Sin valores mágicos.** Ni `#000C1E` ni `text-[#123456]` en un componente. Todo sale de un
   token. La única excepción son los SVG generados, que leen `PALETTE` o `var(--…)`.
3. **Sin alias redundantes.** Si un rol ya tiene token, se usa ese: no hay `--primary`,
   `--brand-blue` ni `--dark`. `azure`, `ink` y `navy` comparten valor pero son roles distintos y se
   usan por su función, no por su parecido.
4. **Un token nuevo entra con su par.** Si va a usarse como texto, se declara la combinación
   texto/fondo en `DECLARED_TEXT_ON_BACKGROUND` con su ratio medido.
5. **El canal de impresión no es una segunda paleta.** `PRINT_CSS` repite los **mismos** valores
   HEX de este manual (no tiene tokens propios): si cambia un token, se actualiza también ahí y se
   regeneran los PDF (`node apps/web/scripts/build-manuals.mjs`). Los PDF publicados en
   `apps/web/public/manual/` son la copia que descarga la Ayuda.
6. **Un estado entra con su banda.** Si se usa como texto sobre su propio tinte
   (`bg-success-bg`), se mide también ese compuesto.
7. **Frontera de control siempre `line-strong`.** Nunca `line` (1,22–1,29:1). Lo vigila
   `control-boundary.test.ts`.
8. **Un nivel tipográfico nuevo** se añade en `preset.cjs` (`fontSize`); el escáner de la escala
   deriva sus exclusiones del propio preset.
9. **Una fuente nueva** debe declarar `subsets: ["latin", "cyrillic"]` o el guardián
   `cyrillic-fonts.test.ts` falla (locale RU).
10. **Una tabla de datos** usa `DataTable`; una `<table>` a mano necesita nombre accesible y
   `scope` (`table-semantics.test.ts`).
11. **Una ilustración o pieza de marca** usa solo colores de la paleta y `role="img"` + `<title>`
    (`brand-pieces.test.ts`).
12. **Un texto nuevo** entra en ES/EN/RU a la vez (`i18n-parity.test.ts`).

### 5.4 Versión desplegada en el navegador

La etiqueta de versión desplegada se muestra en **ambos shells** (público y administrativo) mediante el componente `VersionBadge` (`apps/web/src/components/ui/VersionBadge.tsx`):

- La **versión** (`APP_VERSION`) proviene de `NEXT_PUBLIC_APP_VERSION`, inyectada por Next.js en el build de Docker.
- La **fecha** (`RELEASE_DATE`) proviene de `NEXT_PUBLIC_BUILD_DATE`, inyectada del mismo modo.
- La etiqueta completa es `RELEASE_LABEL` = `${APP_VERSION} · ${RELEASE_DATE}`.
- En desarrollo (build sin metadatos, `HAS_RELEASE_METADATA=false`) **no se pinta nada**: una etiqueta `dev` sería ruido, no información.
- En la cabecera pública (`SiteHeader`) se muestra en tono claro sobre `shell/70`.
- En el navbar del back-office (`Topbar`/`AdminLayout`) se muestra en tono oscuro sobre `mist-2`, a la izquierda del enlace de Ayuda.

Esto permite que en **cualquier pantalla** se lea qué versión del artefacto está en uso, sin depender de la consola de GCP. El desplegador de Anlu ES (`anlu-deploy`) inyecta `NEXT_PUBLIC_APP_VERSION` y `NEXT_PUBLIC_BUILD_DATE` en el build de cada imagen.

### 5.3 Ejemplo correcto

```tsx
// ✅ Acción primaria: token de marca, radio del preset y área táctil de 44 px.
<button className="min-h-touch rounded-brand-sm bg-azure px-4 text-body-sm font-semibold text-shell transition-colors hover:bg-azure-deep">
  Reservar
</button>

// ✅ Campo: frontera de CONTROL (line-strong, no line) y texto secundario legible.
<label className="block text-small font-medium text-ink">
  Correo electrónico
  <input
    type="email"
    className="mt-1 min-h-touch w-full rounded-brand-sm border border-line-strong bg-shell px-3 text-body text-ink placeholder:text-ink-soft"
  />
</label>

// ✅ Tarjeta de imagen: radio grande, elevación y degradado que protege el título blanco.
<article className="overflow-hidden rounded-brand-lg bg-shell shadow-card transition-shadow hover:shadow-card-hover">
  <div className="relative aspect-[4/3]">
    <Image src={photo} alt="" fill className="object-cover" sizes="(min-width: 1024px) 33vw, 100vw" />
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/80 via-navy/40 to-transparent p-5">
      <h3 className="text-h3 font-semibold text-shell">{room.name}</h3>
    </div>
  </div>
</article>

// ✅ Overline sobre claro: coral-text, nunca gold.
<p className="text-overline font-semibold uppercase text-coral-text">Colección</p>
```

**Uso de tokens desde TypeScript o SVG.**

```ts
import { PALETTE } from "@/lib/a11y/palette";

// Gráficas: los valores se pintan, no se escriben a mano.
const stroke = PALETTE.gold;        // decorativo
const textFill = PALETTE.ink;       // texto y cifras
```

```css
/* Runtime: variables del :root para estilos en línea o SVG inline. */
.chart-rule { stroke: var(--gold); }
```

### 5.4 Ejemplo incorrecto

```tsx
// ❌ Valor mágico, radio inventado y oro como texto sobre claro.
<button className="rounded-[20px] bg-[#0B5C74] text-[#A78541]">Reservar</button>

// ❌ `line` como frontera de un control (1,22:1) y una altura que no llega a 44 px.
<input className="h-8 border border-line bg-white text-[#333]" />

// ❌ Perla sobre lienzo claro y overline con el oro de marca.
<span className="text-pearl">Premium</span>
<p className="text-overline text-gold">Colección</p>
```

---

## 6. Do's & don'ts

| ✅ Hazlo | ❌ No lo hagas |
|---|---|
| Usa `azure` para la acción principal y `azure-deep` para hover/pulsado | Inventar azules (`#0B5C74`, `#1D4ED8`) o usar `gold` como color de acción |
| Escribe el overline con `coral-text` `#5D4201` (9,35:1 sobre `shell`) | Pintar el overline con `gold` (3,28–3,46:1) sobre claro |
| Usa `pearl` y `gold-pale` **solo** sobre `navy`/`navy-soft` (11,53 / 15,16:1) | Usar `pearl` sobre `shell` (1,70:1) o `gold-pale` sobre `mist` |
| Reserva `gold` para filetes, iconos y detalles de 1 px | Escribir texto, precios o etiquetas en `gold` sobre fondo claro |
| Texto principal `ink`, secundario `ink-soft` (6,48:1 sobre `shell`) | Introducir grises nuevos tipo `#6B7280` o `text-black/60` |
| Frontera de controles con `line-strong` (4,48:1) y `min-h-touch` | Usar `line` como frontera de un input, select o botón (1,22–1,29:1) |
| Registro oscuro con `navy` y texto `shell`/`mist` (19,60 / 18,57:1) | Texto `ink` sobre `navy` (1,00:1) o `coral-text` sobre `navy` (2,10:1) |
| Velo del hero al **60 % o más** (65 % recomendado: 6,25:1) | Bajar el velo al 35 % (2,34:1) aunque el titular sea grande |
| Un `<h1>` por página y jerarquía `h2`/`h3` sin saltos | Saltar de `h1` a `h4`, o usar Manrope en párrafos largos |
| Tarjetas con radio 18–28 px y título blanco sobre degradado ≥ 60 % | Títulos blancos sobre foto sin velo ni degradado |
| Estados con su banda (`text-error` sobre `error-bg`) | Color de estado suelto sobre un fondo arbitrario |
| Degradar con honestidad («no se pudo comprobar») | Mostrar una acción que va a fallar o cifras no verificables |
| Una sola pareja tipográfica: Manrope + Inter | Terceras familias, serif decorativas o cargar 9 pesos |

---

## 7. Accesibilidad

### 7.1 Pares aprobados (texto sobre fondo, medidos)

| Texto | Fondo | Ratio | Uso |
|---|---|---|---|
| `ink` | `shell` / `mist` / `mist-2` | 19,60 · 18,57 · 17,78:1 | Texto principal |
| `ink` | `arena` | 16,85:1 | Texto sobre superficie elevada y hover del sidebar |
| `ink-soft` | `shell` / `mist` / `mist-2` / `arena` | 6,48 · 6,14 · 5,88 · 5,57:1 | Texto secundario |
| `azure` / `azure-deep` | `shell` | 19,60 · 15,56:1 | Enlaces, acciones y títulos de marca |
| `coral-text` | `shell` / `mist` / `mist-2` | 9,35 · 8,86 · 8,48:1 | Acento, overline y avisos como texto |
| `shell` | `azure` / `azure-deep` | 19,60 · 15,56:1 | Texto sobre acción primaria |
| `shell` | `coral` / `amber` / `fern` | 6,35 · 6,35 · 6,29:1 | Texto sobre rellenos de atención y etiqueta disponible |
| `pearl` | `navy` / `navy-soft` | 11,53 · 9,15:1 | Detalle premium sobre oscuro |
| `gold-pale` | `navy` | 15,16:1 | Dorado pálido decorativo sobre oscuro |
| `shell` / `mist` | `navy` | 19,60 · 18,57:1 | Registro oscuro (hero, pie) |
| `shell` | `navy-soft` | 15,56:1 | Hover y superficie oscura secundaria |
| `gold` | `navy` | 5,67:1 | Filete/icono de marca; no texto pequeño de interfaz |
| `success` / `warning` / `error` / `info` | su `*-bg` | 6,79 · 5,77 · 5,54 · 6,62:1 | Bandas de estado |
| `success` / `warning` / `error` / `info` | `mist` | 7,28 · 6,04 · 6,12 · 7,40:1 | Estados como texto sobre lienzo |
| `ink` | `success-bg` / `warning-bg` / `error-bg` / `info-bg` | 17,33 · 17,73 · 16,81 · 16,62:1 | Texto principal sobre banda de estado |
| `shell` | `success` / `warning` / `error` / `info` | 7,68 · 6,37 · 6,46 · 7,81:1 | Texto sobre relleno de estado |
| `line-strong` | `shell` / `mist` / `mist-2` | 4,48 · 4,24 · 4,06:1 | Fronteras de control (mínimo 3:1) |
| `shell` / `mist` / `pearl` | velo `navy` al 75 % (peor caso `#404956`) | 9,11 · 8,63 · 5,36:1 | Texto del hero sobre fotografía |

### 7.2 Pares prohibidos (medidos)

| Combinación | Ratio | Por qué se prohíbe |
|---|---|---|
| `gold` `#A78541` sobre `mist` | **3,28:1** | Incumple AA de texto normal (4,5:1); el oro es decoración |
| `gold` `#A78541` sobre `shell` | **3,46:1** | Igual: no se usa como texto sobre claro |
| `gold` `#A78541` sobre `arena` | 2,97:1 | Decorativo; nunca texto |
| `pearl` `#E9C176` sobre `shell` | **1,70:1** | El detalle premium solo existe sobre oscuro |
| `pearl` sobre `mist` | 1,61:1 | Ídem |
| `ink` / `azure` sobre `navy` | **1,00:1** | Mismo valor: el texto desaparece |
| `coral-text` sobre `navy` | 2,10:1 | El acento de texto es para fondos claros |
| `line` `#E0E3E5` como frontera de control sobre `shell` / `mist` | **1,29 · 1,22:1** | Incumple WCAG 1.4.11 (mínimo 3:1) |
| `shell` sobre velo `navy` al 35 % (`#A6AAB0`) | **2,34:1** | Ni siquiera vale para texto grande (3:1) |
| `shell` sobre velo `navy` al 55 % (`#737983`) | 4,37:1 / 4,14:1 (`mist`) | Solo texto grande; por debajo del mínimo de velo (60 %) |
| Texto deshabilitado | — | **Exento** por WCAG 2.1 · 1.4.3 (componentes inactivos) |

### 7.3 Teclado, foco y semántica

- **Foco visible global**: doble anillo `outline: 2px solid var(--azure)` + `box-shadow: 0 0 0 4px
  var(--mist-2)`, con `outline-offset: 2px`. Contraste ≥ 3:1 contra los colores adyacentes
  (WCAG 1.4.11 / 2.4.7). **No se elimina** con `outline-none` sin sustituto.
- **Área táctil** ≥ 44 × 44 px en toda acción (`min-h-touch`, `min-w-touch`).
- **Cabecera fija**: los destinos de ancla llevan `scroll-margin-top` (≥ 96 px) para que el foco no
  quede oculto bajo la cabecera; el primer elemento del DOM es un enlace «Saltar al contenido».
- **Formularios**: etiqueta asociada (`htmlFor`/`id`), ayuda con `aria-describedby`, error junto al
  campo con `role="alert"` y `aria-invalid`; nunca se usa el placeholder como etiqueta.
- **Buscador y reserva**: el resultado de la búsqueda se anuncia con `aria-live="polite"`; los
  errores no borran lo escrito.
- **Tablas**: `<caption>` (visible o solo para lectores), `scope="col"` y `scope="row"`, región
  desplazable con nombre accesible y `tabIndex={0}`.
- **Gráficas**: `role="img"` con nombre accesible, leyenda en HTML y **tabla de datos equivalente**
  dentro de un `<details>`.
- **Modales**: `aria-modal="true"`, foco atrapado, `Esc` para cerrar, devolución del foco al
  disparador y bloqueo del scroll de fondo.
- **Carruseles y citas**: sin autoplay; controles accesibles y pausa si hay movimiento.
- **Idioma**: `<html lang>` según la preferencia (ES/EN/RU); el cirílico lo cubren Manrope e Inter.
- **Movimiento reducido**: `prefers-reduced-motion` anula animaciones, retardos y zoom.
- **Escaneo real**: axe + Playwright en chromium y móvil sobre las rutas públicas y de personal,
  sin violaciones `critical`/`serious`.

---

## 8. Versionado y changelog

| Versión | Fecha | Cambios |
|---|---|---|
| **3.1.0** | **2026-12-22** | **Evolución mediterránea «Cal & Sal»**: se añaden **azul mar Egeo** (`#1E6091`, `sea-blue`) como interactivo primario con su oscuro de hover (`#154E76`) y su tono de foco (`#5A9BD4`); **ocre oscuro** (`#8B6E35`, `dark-ochre`) para texto de advertencia sobre claro (4,52:1 ✅ AA, sustituye al `#7A5A0B` que medía 3,3:1); **olivo** (`#6B8E23`) para etiquetas y acentos; **terracota** (`#E07A5F`) como detalle decorativo **solo sobre fondos oscuros** (8,54:1 sobre navy). Se añaden variables CSS `:root` para todos los nuevos roles y se espejan en el scope `.admin-surface`. La tipografía display se amplía con `Cormorant Garamond` (`--font-display-serif`) como alternativa serif mediterránea. **La versión desplegada (`NEXT_PUBLIC_APP_VERSION`) se muestra en el navegador** mediante `VersionBadge` en ambos shells (público y administrativo), junto con la fecha del build (`NEXT_PUBLIC_BUILD_DATE`). |
| **3.0.0** | **2026-11-12** | **Identidad única «Atelier»** para toda la app, inspirada en la demo «Hotel Chain» de Chrome Labs: azul profundo `#000C1E`, bruma neutra `#F7F9FB` y oro de marca `#A78541`/`#E9C176`; **Manrope + Inter** autohospedadas (latin + cyrillic) en toda la app; cabecera fija con blur, hero a sangre con velo y overline dorado, buscador flotante, contenedor 1440 px y tarjetas de imagen con radio 18–28 px; **se retiran «Cal & Sal» y «Posidonia»** como identidades simultáneas y el scope `.admin-surface` pasa a ser solo un aislamiento de overrides del back-office; escala, radios, sombras y breakpoints del preset se conservan; pares de §7 medidos con WCAG 2.1. |
| **2.0.0** | 2026-10-23 | **Dos identidades simultáneas**: suite pública «Cal & Sal» (caliza cálida, azul mar, terracota; Cormorant Garamond + Onest) y suite administrativa «Posidonia» (verde-teal, agua; Spectral + Inter Tight) aplicada con `.admin-surface`; cuatro familias con cirílico; distribución editorial de la suite pública (Wix wh-1061) y AdminLTE en el back-office. **Edición anterior, sustituida por 3.0.0.** |
| **1.x** | 2026-09 | «Mediterráneo editorial»: 12 tokens cálidos, escala con `clamp`, radio `brand-xs`, cascada cirílica de respaldo, frontera de controles y primeros guardianes; redistribución del back-office al estilo AdminLTE (D-78/D-80/D-82). **Histórico.** |

**Nota de migración.** Esta edición **reescribe el manual completo**. No queda ninguna referencia
vigente a «Cal & Sal» ni a «Posidonia» fuera de este changelog: sus manuales candidatos, sus
tipografías y sus tokens quedan como histórico y no deben citarse como fuente. La fuente vigente es
el preset y los ficheros que este manual enumera en §5.1.

---

## 9. Verificación y límites declarados

```bash
node scripts/design/contrast-audit.mjs                 # pares WCAG con veredicto y corrección
node scripts/design/brand-sheet.mjs                    # hoja de identidad (HTML + PNG) desde el preset
pnpm --filter @hotel/web exec vitest run src/lib       # guardianes de la identidad visual
pnpm --filter @hotel/web exec playwright test e2e/a11y.spec.ts   # axe en navegador real
```

**Evidencia visual.** La hoja de identidad se genera con el CSS del preset real y las fuentes del
build; los ratios se calculan al vuelo. Las capturas de home, catálogo, ficha, back-office y móvil
viven en `RepoTecnico/evidencias/`.

**Límites declarados** (no se certifican):

- El escaneo axe **con datos reales** del dashboard sigue pendiente (el spec fuerza vistas
  degradadas): es ajeno a la identidad visual.
- El guardián de **claves i18n referenciadas** no puede resolver las claves construidas con
  plantilla; están acotadas y declaradas en su propio test.
- La **cobertura de `apps/web`** no renderiza cada componente (Vitest corre en Node, sin DOM): los
  invariantes visuales se comprueban sobre el código y la paleta.
- La **app nativa** (llave NFC, conserjería) queda fuera de esta entrega (D-49/D-50) y el **modo
  noche** del personal sigue **propuesto y no aprobado**.
- Los pares de este manual son los **declarados en el código**; una imagen con texto incrustado no
  se puede medir (por eso las piezas de marca se generan sobre la paleta, con guardián propio).
- El scope `.admin-surface` es **generado**: cualquier ajuste manual se pierde en la siguiente
  regeneración de `scripts/design/build-admin-surface.mjs`.
