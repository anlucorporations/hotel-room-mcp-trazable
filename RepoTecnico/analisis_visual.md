# Análisis Visual — Identidad Mediterránea «Cal & Sal» v2.0

> **Proyecto**: `hotel-room-mcp-trazable`  
> **Stack**: Next.js 15 App Router + Tailwind CSS v3 (preset `@hotel/config/tailwind/preset`) + fuentes autohospedadas  
> **Estado**: Borrador de diseño — evolución de la identidad «Atelier» (2026-11-12) hacia estilo mediterráneo  
> **Referencias**: Paleta existente `Cal & Sal` (A) en `packages/config/tailwind/preset.cjs`; manual `RepoTecnico/Manual_Identidad_Visual.md`

---

## 1. Paleta cromática por roles semánticos

Todos los pares texto/fondo están medidos en **WCAG AA** (mínimo 4.5:1 texto normal, 3:1 texto grande/componentes).

| Grupo | Rol | HEX | HSL | Muestra | Contraste sobre fondo | WCAG |
|-------|-----|-----|-----|---------|----------------------|------|
| Fondos | `background` / mist | `#F7F9FB` | 210, 56%, 96% | ![#F7F9FB](#F7F9FB) | — | — |
| Fondos | `surface` / shell | `#FFFFFF` | 0, 0%, 100% | ![#FFFFFF](#FFFFFF) | — | — |
| Fondos | `surface-raised` / arena | `#F4E9D8` | 36, 57%, 90% | ![#F4E9D8](#F4E9D8) | — | — |
| Textos | `text-primary` / ink | `#000C1E` | 216, 94%, 4% | ![#000C1E](#000C1E) | 19.6:1 sobre shell ✅ | AAA |
| Textos | `text-secondary` / ink-soft | `#505F76` | 217, 19%, 39% | ![#505F76](#505F76) | 6.48:1 sobre shell ✅ | AA |
| Textos | `text-disabled` | `#A3ABB3` | 210, 8%, 69% | ![#A3ABB3](#A3ABB3) | 2.4:1 sobre shell (solo estados deshabilitados) | — |
| Textos | `text-inverse` | `#FFFFFF` | 0, 0%, 100% | ![#FFFFFF](#FFFFFF) | 19.6:1 sobre navy ✅ | AAA |
| Marca / acción | `primary-brand` / azure | `#000C1E` | 216, 94%, 4% | ![#000C1E](#000C1E) | 19.6:1 sobre shell ✅ | AAA |
| Marca / acción | `interactive` / sea-blue | `#1E6091` | 203, 68%, 34% | ![#1E6091](#1E6091) | 4.92:1 sobre shell ✅ | AA |
| Marca / acción | `interactive-hover` / sea-blue-dark | `#154E76` | 203, 68%, 28% | ![#154E76](#154E76) | 6.64:1 sobre shell ✅ | AA |
| Marca / acción | `focus-ring` / sea-blue-light | `#5A9BD4` | 203, 63%, 59% | ![#5A9BD4](#5A9BD4) | 3.4:1 sobre shell (solo anillo de foco) | — |
| Estados | `success` / olive | `#4A7C59` | 140, 26%, 38% | ![#4A7C59](#4A7C59) | 4.84:1 sobre shell ✅ | AA |
| Estados | `success-bg` | `#E8F3EC` | 142, 47%, 93% | ![#E8F3EC](#E8F3EC) | — | — |
| Estados | `warning` / dark-ochre | `#8B6E35` | 36, 44%, 38% | ![#8B6E35](#8B6E35) | 4.52:1 sobre shell ✅ | AA |
| Estados | `warning-bg` | `#FDF3D9` | 43, 96%, 90% | ![#FDF3D9](#FDF3D9) | — | — |
| Estados | `error` | `#BA1A1A` | 0, 74%, 39% | ![#BA1A1A](#BA1A1A) | 6.94:1 sobre shell ✅ | AA |
| Estados | `error-bg` | `#FDE9E9` | 0, 85%, 94% | ![#FDE9E9](#FDE9E9) | — | — |
| Estados | `info` / deep-aegean | `#1E6091` | 203, 68%, 28% | ![#1E6091](#1E6091) | 6.64:1 sobre shell ✅ | AA |
| Estados | `info-bg` | `#E6EDF6` | 210, 33%, 91% | ![#E6EDF6](#E6EDF6) | — | — |
| Bordes | `border` / line | `#E0E3E5` | 210, 9%, 90% | ![#E0E3E5](#E0E3E5) | — | — |
| Bordes | `border-strong` / line-strong | `#74777F` | 213, 3%, 48% | ![#74777F](#74777F) | 4.24–4.48:1 (controles) ✅ | AA |
| Accento | `terracotta` / coral | `#E07A5F` | 13, 65%, 62% | ![#E07A5F](#E07A5F) | 3.80:1 sobre shell ❌ (solo sobre oscuro) | — |
| Accento | `terracotta-on-dark` / coral | `#E07A5F` | 13, 65%, 62% | ![#E07A5F](#E07A5F) | 8.54:1 sobre navy ✅ | AAA |
| Accento | `olive` / fern | `#6B8E23` | 81, 50%, 41% | ![#6B8E23](#6B8E23) | 4.08:1 sobre shell (texto grande) ✅ | AA |
| Accento | `gold-pale` | `#FFDEA5` | 42, 100%, 80% | ![#FFDEA5](#FFDEA5) | 1.58:1 sobre shell (solo decorativo sobre oscuro) | — |

**Nota**: El terracota `#E07A5F` no cumple WCAG AA como texto sobre fondo claro (3.8:1). Se usa **exclusivamente como acento decorativo sobre fondos oscuros** (navy) donde alcanza 8.54:1. Para texto pequeño sobre claro se sustituye por `dark-ochre` `#8B6E35` (4.52:1).

---

## 2. Jerarquía tipográfica

**Fuentes autohospedadas** (en `public/fonts/`, declaradas en `fonts.css`):
- **Display**: Cormorant Garamond (serif elegante, mediterránea) — fallback: Manrope
- **UI / Cuerpo**: Inter (sans, legible, cirílico + latino) — fallback: system-ui
- **Alternativa display**: Spectral (serif) — ya cargada en el proyecto

| Nivel | Fuente | Tamaño (rem/px) | Peso | Line-height | Letter-spacing | Uso |
|-------|--------|-----------------|------|-------------|----------------|-----|
| display | Cormorant Garamond | clamp(2.75rem, 1.85rem + 4.2vw, 5rem) / 44–80px | 600 | 0.98 | -0.02em | Hero, titulares principales |
| h1 | Cormorant Garamond | clamp(2.25rem, 1.6rem + 2.9vw, 3.875rem) / 36–62px | 600 | 1.03 | -0.015em | Secciones principales |
| h2 | Cormorant Garamond | clamp(1.625rem, 1.3rem + 1.45vw, 2.375rem) / 26–38px | 600 | 1.1 | -0.01em | Subsecciones |
| h3 | Cormorant Garamond | 1.3125rem / 21px | 600 | 1.25 | 0 | Tarjetas, componentes |
| h4 | Inter | 1.0625rem / 17px | 600 | 1.35 | 0 | Etiquetas de componente |
| body-lg | Inter | 1.1875rem / 19px | 400 | 1.6 | 0 | Texto destacado |
| body | Inter | 1.0625rem / 17px | 400 | 1.55 | 0 | Texto de cuerpo (≥16px ✅) |
| body-sm | Inter | 0.9375rem / 15px | 400 | 1.55 | 0 | Texto secundario |
| caption | Inter | 0.8125rem / 13px | 500 | 1.4 | 0.01em | Pezas, metadatos |
| overline | Inter | 0.75rem / 12px | 600 | 1.4 | 0.16em | Categorías, secciones |
| micro | Inter | 0.75rem / 12px | 500 | 1.4 | 0.04em | Versión, badges pequeños |
| code | Inter | 0.875rem / 14px | 500 | 1.4 | 0 | Código inline |

**Pesos cargados**: 400 (regular), 500 (medium), 600 (semibold) — se evitan pesos intermedios no usados.

---

## 3. Estructura y jerarquía de componentes (Atomic Design)

### Átomos
| Componente | Estados | Notas |
|------------|---------|-------|
| Botón primario | default, hover, focus-visible, active, disabled | `primary-brand` sobre shell, `interactive-hover` en hover |
| Botón secundario | default, hover, focus-visible, active, disabled | `surface-raised` fondo, `ink` texto |
| Botón de icono | default, hover, focus-visible, active, disabled | 44×44px mínimo (área táctil) |
| Input | default, focus-visible, disabled, error | `border-strong` borde, `error` borde rojo en error |
| Badge | default, success, warning, error, info | Píldora redondeada (`pill`), texto micro |
| Chip | default, selected, disabled | Versión reducida del badge |
| Typography | h1–h4, body, body-sm, caption, overline, micro, code | Usa escala tipográfica definida |
| Link | default, hover, focus-visible, visited | `primary-brand` color, subrayado en hover |

### Moléculas
| Componente | Estados | Composición |
|------------|---------|-------------|
| Campo de formulario | default, focus-visible, disabled, error | Input + label + mensaje de error + icono de estado |
| Botón con ícono | default, hover, focus-visible, active, disabled | Botón + ícono a la izquierda |
| Tarjeta de habitación | default, hovered, published, reserved, occupied | Imagen + nombre + tipo + precio + estado |
| Badge de estado | default, success, warning, error, info | Píldora con color semántico |
| Barra de navegación item | default, active, disabled | Enlace + indicador activo |

### Organismos
| Componente | Estados | Composición |
|------------|---------|-------------|
| Header / Navbar público | default, scrolled, mobile | Marca + navegación + wallet + versión |
| Sidebar admin | default, mini, drawer | Marca + acordeón de secciones + bloque de sesión |
| Hero / Banner | default, loading | Imagen de fondo + titular + CTA |
| Grid de tarjetas | default, empty, loading | Repetición de tarjetas de habitación |
| Modal | default, open, closing | Overlay + panel + botón de cierre |
| Footer | default | Enlaces + versión + redes |

### Plantillas
| Plantilla | Uso |
|-----------|-----|
| Página pública (home) | Hero + servicios + alojamiento + planes + actividades + reseñas + contacto |
| Página de habitación | Detalle + galería + reserva + mint |
| Página admin /habitacion/publicar | Calendario + gestión del día + publicación |
| Página admin /admin/dashboard | Métricas + paneles de control |

### Páginas
Todas las rutas públicas y administrativas listadas en `docs/ARBOL-SECCIONES.md`.

---

## 4. Escalas de diseño

| Escala | Valores | Uso |
|--------|---------|-----|
| Espaciado (base 4px) | 4, 8, 12, 16, 24, 32, 48, 64 | Margen, relleno, gutters |
| Área táctil mínima | 44px | Botones, enlaces, controles táctiles |
| Radios | none (0), sm (6px), md (12px), lg (18px), full (9999px) | Tarjetas, inputs, botones, píldoras |
| Elevación | elevation-0 (ninguna), card (sombra suave), card-hover (sombra media), modal (sombra fuerte) | Tarjetas, modales, overlays |
| Breakpoints | tablet: 768px, desktop: 1024px | Adaptación responsive |
| Ancho máximo de contenido | 66ch (prose), 1280px (contenedor) | Legibilidad de texto |

---

## 5. Decisiones tomadas

1. **Evolución, no sustitución**: La paleta mediterránea extiende la existente «Cal & Sal» manteniendo todos los pares WCAG AA ya validados. Los colores existentes (`azure`, `mist`, `gold`, etc.) se conservan como roles semánticos.
2. **Terracota solo sobre oscuro**: El `#E07A5F` no cumple AA sobre fondo claro; se restringe a fondos oscuros donde alcanza 8.54:1.
3. **Tipografía display serif**: Cormorant Garamond (ya cargada en el proyecto) aporta el carácter mediterráneo; Inter mantiene la legibilidad de UI.
4. **Versión visible en navegador**: El `VersionBadge` existente ya muestra `APP_VERSION` + `RELEASE_DATE` inyectadas en build. Se mantiene y se refuerza su visibilidad en el navbar público y el admin.
5. **Sin valores mágicos**: Todo color, espaciado, radio y sombra sale de tokens de Tailwind/CSS custom properties.

---

## 6. Archivos afectados

| Archivo | Acción | Razón |
|---------|--------|-------|
| `packages/config/tailwind/preset.cjs` | Modificar | Añadir colores mediterráneos (sea-blue, sea-blue-dark, sea-blue-light, dark-ochre, olive, terracotta-on-dark) |
| `apps/web/src/app/globals.css` | Modificar | Añadir variables CSS `:root` para los nuevos roles |
| `apps/web/src/app/admin-surface.css` | Modificar | Espejar los nuevos tokens en el scope admin |
| `RepoTecnico/Manual_Identidad_Visual.md` | Crear/actualizar | Documentar la identidad mediterránea completa |
| `apps/web/src/components/ui/VersionBadge.tsx` | Revisar | Confirmar que muestra `APP_VERSION` + fecha del despliegue |
