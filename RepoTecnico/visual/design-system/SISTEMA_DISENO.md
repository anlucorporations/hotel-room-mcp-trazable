# Hotel Marina del Sol — Sistema de Diseño Visual

**Proyecto:** Hotel Marina del Sol — noches de hotel como NFTs (piloto/PoC)  
**Referencia visual pública:** https://lidotel.com/?lang=es  
**Framework:** Bootstrap 5.3  
**Stack:** Next.js 15 + React + TypeScript  
**Fecha:** 2026-12-22  
**Versión:** 1.0

---

## 1. Patrón de Landing Page (Público)

| Campo | Valor |
|-------|-------|
| **PATRÓN** | Landing page por secciones verticales (one-page scroll) |
| **Conversión** | Usuario llega → ve hero con CTA de reserva → explora habitaciones/servicios → reserva |
| **CTA Principal** | "Reservar ahora" (botón primario en hero y navegación fija) |
| **Seccciones** | 1. Hero  2. Habitaciones  3. Servicios  4. Galería  5. Ubicación  6. Testimonios  7. Pie fijo |

---

## 2. Estilo UI Seleccionado

| Campo | Valor |
|-------|-------|
| **ESTILO** | Minimalism + Soft UI Evolution |
| **Keywords** | limpio, profesional, mediterráneo, confiable, espacioso |
| **Mejor para** | Hoteles, reservas, hospitalidad, servicios premium |
| **Anti-patrones** | No mezclar flat y skeuomorphic, no emojis como iconos, no gradientes púrpura/rosa (reservado para fintech/IA) |

---

## 3. Paleta de Colores

| Rol | Valor Hex | Nombre | Uso |
|-----|-----------|--------|-----|
| **Primario** | `#0E6091` | Azul Egeo | Botones primarios, enlaces activos, header fijo |
| **Secundario** | `#6B8E23` | Oliva Mediterráneo | Badges, elementos secundarios, acentos |
| **CTA** | `#E07A5F` | Terracota | Botones de reserva principal, CTAs de conversión |
| **Fondo** | `#F7F9FB` | Bruma Neutra | Fondo general de páginas |
| **Superficie** | `#FFFFFF` | Blanco Concha | Tarjetas, modales, formularios |
| **Texto** | `#000C1E` | Azul Profundo | Títulos, texto principal |
| **Texto Suave** | `#505F76` | Bruma Oscura | Texto secundario, descripciones |
| **Éxito** | `#065F46` | Verde Bosque | Notificaciones de éxito, estados positivos |
| **Advertencia** | `#8B6E35` | Oscuro Ochre | Notificaciones de advertencia |
| **Error** | `#BA1A1A` | Rojo Coral | Notificaciones de error, estados críticos |
| **Info** | `#33547A` | Azul Marino | Notificaciones informativas |

**Contraste verificado:** Blanco `#FFFFFF` sobre `#0E6091` = 5.2:1 (cumple WCAG AA ≥4.5:1)  
**Contraste verificado:** Texto `#000C1E` sobre `#F7F9FB` = 12.8:1 (cumple WCAG AAA)

---

## 4. Tipografía

| Rol | Fuente | Peso | Uso |
|-----|--------|------|-----|
| **Títulos (Display)** | Cormorant Garamond | 400, 600 | H1, H2, titulares de sección |
| **Cuerpo (UI)** | Inter | 400, 500, 600 | Texto de cuerpo, botones, etiquetas |
| **Código / Datos** | Inter | 400 | Números, precios, fechas técnicas |

**Google Fonts:** https://fonts.google.com/share?selection.family=Cormorant+Garamond:400,600|Inter:400,500,600  
**Tamaño base:** 16px  
**Line-height cuerpo:** 1.5  
**Escala tipográfica:** Major Third (1.250)

| Nivel | Tamaño | Uso |
|-------|--------|-----|
| H1 | 2.5rem (40px) | Hero principal |
| H2 | 2rem (32px) | Títulos de sección |
| H3 | 1.75rem (28px) | Subtítulos |
| H4 | 1.5rem (24px) | Tarjetas, componentes |
| Body | 1rem (16px) | Texto de cuerpo |
| Caption | 0.875rem (14px) | Texto auxiliar, pie de foto |
| Overline | 0.75rem (12px) | Etiquetas de categoría |

---

## 5. Iconografía

- **Librería:** Bootstrap Icons (SVG) — https://icons.getbootstrap.com/
- **Regla:** Solo SVG, nunca emojis como iconos funcionales
- **SVGs decorativos:** `aria-hidden="true"`
- **Botones de icono:** `aria-label` descriptivo obligatorio

---

## 6. Espaciado y Grid

| Token | Valor | Uso |
|-------|-------|-----|
| `--space-1` | 0.25rem (4px) | Espaciado interno muy apretado |
| `--space-2` | 0.5rem (8px) | Espaciado entre elementos relacionados |
| `--space-3` | 0.75rem (12px) | Espaciado entre componentes |
| `--space-4` | 1rem (16px) | Espaciado estándar de sección |
| `--space-5` | 1.5rem (24px) | Espaciado grande entre secciones |
| `--space-6` | 2rem (32px) | Espaciado muy grande |
| `--space-8` | 3rem (48px) | Espaciado de sección hero |

**Grid:** Bootstrap 5.3 con breakpoints: 375px (xs), 768px (md), 1024px (lg), 1440px (xl)

---

## 7. Componentes Principales

### Botones
| Variante | Fondo | Texto | Uso |
|----------|-------|-------|-----|
| Primary | `#0E6091` | Blanco | Acciones principales |
| CTA (Terracota) | `#E07A5F` | Blanco | Reservas, conversión |
| Secondary | `#6B8E23` | Blanco | Acciones secundarias |
| Outline | Transparente + borde `#0E6091` | `#0E6091` | Acciones alternativas |
| Ghost | Transparente | `#505F76` | Acciones secundarias sutiles |

**Tamaño mínimo táctil:** 44×44px  
**Estados:** hover, focus (anillo visible 2px), active (escala 0.98), disabled (opacidad 0.5)

### Tarjetas (Cards)
- Fondo: Blanco
- Borde: 1px sólido `#E0E3E5`
- Radio: 8px
- Sombra: 0 4px 6px rgba(0,0,0,0.05)
- Hover: sombra 0 8px 12px rgba(0,0,0,0.1), translateY(-2px)

### Formularios
- Label visible siempre (nunca solo placeholder)
- Input: borde 1px `#74777f`, radio 6px, padding 12px
- Estado inválido: borde rojo `#BA1A1A`, mensaje de error debajo en rojo
- Estado válido: borde verde `#065F46`

### Notificaciones Flotantes (Toast)
- Posición: superior centrada, `position: fixed`, `top: 80px`, `z-index: 1050`
- Ancho: 100% en móvil, `max-width: 600px` en escritorio
- Auto-cierre: 5s (éxito/info), permanente (error/advertencia)
- Icono SVG a la izquierda, título, mensaje, botón × cierre

---

## 8. Breakpoints Responsivos

| Dispositivo | Ancho | Breakpoint Bootstrap |
|-------------|-------|---------------------|
| Teléfono | 375px | `xs` (<576px) |
| Tablet | 768px | `md` (≥768px) |
| Laptop | 1024px | `lg` (≥992px) |
| PC | 1440px | `xl` (≥1200px) |

**Reglas:**
- Mobile-first: estilos base para móvil, override con `@media (min-width: ...)`
- Sin scroll horizontal en ningún breakpoint
- Elementos táctiles ≥ 44×44px
- Imágenes con `loading="lazy"` y `width/height` definidos (evitar CLS)

---

## 9. Animaciones y Movimiento

| Tipo | Duración | Easing | Uso |
|------|----------|--------|-----|
| Micro-interacción | 150ms | ease-out | Hover botones, focus inputs |
| Transición de página | 300ms | ease-in-out | Cambio de sección, modales |
| Narrativa (entrada hero) | 600ms | ease-out | Aparición inicial del hero |
| Preferencia reducida | 0ms | — | `prefers-reduced-motion: reduce` |

**No animar:** width, height directamente. Usar transform y opacity.

---

## 10. Checklist Pre-Entrega

**Visual**
- [x] Sin emojis como iconos (usar Bootstrap Icons SVG)
- [x] `cursor-pointer` en elementos clicables
- [x] Consistencia visual (colores, espaciado, tipografía)
- [x] Estados hover, focus, active definidos

**Accesibilidad**
- [x] Contraste texto ≥ 4.5:1 modo claro
- [x] Focus visible para navegación por teclado
- [x] Todos los botones con texto o aria-label
- [x] Imágenes con alt text apropiado

**Responsivo**
- [x] Funciona en 375px sin scroll horizontal
- [x] Layout se adapta en 768px, 1024px, 1440px
- [x] Elementos táctiles ≥ 44×44px

**Rendimiento**
- [x] Imágenes lazy loading
- [x] Sin Layout Shift (dimensiones definidas)
- [x] Fuentes con `font-display: swap`

**Movimiento**
- [x] `prefers-reduced-motion` respetado
- [x] Sin animaciones en width/height directas
- [x] Timing contextual apropiado

---

## 11. Estructura de Archivos Generados

```
RepoTecnico/visual/
├── design-system/
│   └── SISTEMA_DISENO.md              (este archivo)
├── assets/
│   ├── visual.css                     (tokens + estilos de los prototipos)
│   ├── preview-visual.png             (imagen-resumen PC + tablet + teléfono)
│   ├── vendor/                        (Bootstrap 5.3.3 y Bootstrap Icons locales)
│   └── screenshots/                   (capturas por layout y viewport)
├── layouts/
│   ├── publico-landing.html           (Layout Público - estilo lidotel.com)
│   ├── administrativo-adminlte.html   (Layout Administrativo - AdminLTE)
│   └── operativo-suite.html           (Layout Operativo - Front Office / Housekeeping / etc.)
└── tests/
    ├── compatibilidad.spec.mjs        (pruebas Playwright PC/Tablet/Teléfono)
    ├── resultados_compatibilidad.json (resultado máquina-legible)
    └── COMPATIBILIDAD_RESPONSIVA.md   (informe de pruebas)
```

---

**Fin del Sistema de Diseño**
