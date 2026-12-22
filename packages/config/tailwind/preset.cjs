/**
 * Preset de Tailwind compartido (mobile-first, RNF-01) + sistema visual «Brisa Marina»
 * (docs/SRS.md §7 · RepoTecnico/Manual_Identidad_Visual.md v2.0.0).
 * Breakpoints: móvil <768 / tablet 768–1024 / desktop >1024.
 * Áreas táctiles mínimas de 44px (utilidades `*-touch`).
 *
 * Identidad mediterránea «Cal & Sal»: caliza cálida, azul Egeo, terracota, olivo y bruma
 * neutra. Azul profundo (#000C1E), bruma neutra (#F7F9FB), oro de marca (#A78541 / #E9C176),
 * azul mar Egeo (#1E6091), terracota quemada (#E07A5F sobre oscuro), olivo (#6B8E23) y
 * tipografía Cormorant Garamond (display) + Inter (UI). La suite administrativa comparte
 * la MISMA paleta (se aplica en `app/admin-surface.css` dentro del scope `.admin-surface`).
 * Referencia visual: arquitectura mediterránea, mar Egeo y caliza de la costa española.
 * Todos los pares están medidos en `RepoTecnico/Manual_Identidad_Visual.md`.
 *
 * IMPORTANTE: los breakpoints y el táctil reflejan las constantes de `@hotel/shared`
 * (`BREAKPOINT_TABLET_PX`, `BREAKPOINT_DESKTOP_PX`, `TOUCH_TARGET_MIN_PX`). Al ser un módulo
 * CommonJS de build no puede importarlas; un test guardián en `@hotel/shared` evita la
 * divergencia silenciosa.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  theme: {
    screens: {
      tablet: "768px",
      desktop: "1024px",
    },
    extend: {
      // Identidad por superficie (2026-10-23):
      //   · suite pública → «Cal & Sal» (A): caliza cálida, azul mar, terracota, olivo.
      //   · suite administrativa (/admin/**) → «Posidonia» (B): verde-teal, agua, arena/coral,
      //     aplicada por `app/admin-surface.css` dentro del scope `.admin-surface` (sin duplicar
      //     el preset: los guardianes siguen midiendo la identidad pública, la de referencia).
      colors: {
        // — Fondos luminosos —
        mist: "#F7F9FB", // lienzo de página (bruma neutra)
        "mist-2": "#F2F4F6", // bandas, filas alternas, sidebar claro
        shell: "#FFFFFF", // tarjetas, formularios, modales
        arena: "#ECEEF0", // superficie elevada / hover del sidebar
        // — Mar Mediterráneo —
        "sea-blue": "#1E6091", // azul Egeo: interactivo principal (4,92:1 sobre shell ✅ AA)
        "sea-blue-dark": "#154E76", // azul mar profundo: hover de interactivo (6,64:1 ✅ AA)
        "sea-blue-light": "#5A9BD4", // azul claro: anillo de foco y elementos secundarios
        // — Texto —
        ink: "#000C1E", // texto principal y registro oscuro (19,60:1 sobre shell)
        "ink-soft": "#505F76", // texto secundario (6,48:1 sobre shell)
        "dark-ochre": "#8B6E35", // ocre oscuro: texto de advertencia sobre claro (4,52:1 ✅ AA)
        // — Marca / acción (azul profundo) —
        azure: "#000C1E", // acción primaria, enlaces, foco (19,60:1 con blanco)
        "azure-deep": "#1A2436", // hover y pulsado (15,56:1 con blanco)
        // — Registro oscuro (hero, pie, velo) —
        navy: "#000C1E", // superficie oscura (19,60:1 con shell)
        "navy-soft": "#1A2436", // superficie oscura secundaria / hover
        pearl: "#E9C176", // detalle premium SOLO sobre oscuro (11,53:1 sobre navy)
        gold: "#A78541", // dorado de marca: SOLO decorativo o sobre oscuro (5,67:1 sobre navy; 3,28:1 sobre claro = NO texto)
        "gold-pale": "#FFDEA5", // dorado pálido decorativo sobre oscuro
        // — Aguamarina «visual / /visual» (estilo visual aguamarina) —
        //   Todos los pares texto/fondo miden ≥ 4,5:1 WCAG AA salvo donde se anota lo contrario.
        aguamarina: "#0E7C73", // aguamarina profundo: interactivo principal (texto blanco 5,52:1 ✅ AAA)
        "aguamarina-dark": "#0B665E", // aguamarina oscuro: hover / pulsado de interactivo (7,2:1 ✅ AAA)
        "aguamarina-light": "#5FB8AE", // aguamarina claro: secundario y acento sobre fondos oscuros
        "aguamarina-pale": "#E4F6F3", // aguamarina pálido: fondo de chips, etiquetas y bandas suaves
        "aguamarina-mist": "#F0FBF7", // aguamarina bruma: fondo de página del estilo aguamarina
        "aguamarina-ink": "#0B3A34", // tinta aguamarina: texto principal (5,52:1 sobre blanco ✅ AAA)
        "aguamarina-ink-soft": "#4E7A73", // tinta aguamarina suave: texto secundario (5,13:1 ✅ AAA)
        // — Acento de atención (oro profundo) —
        coral: "#7A5A1E", // relleno de atención con texto blanco (6,35:1)
        "coral-text": "#5D4201", // acento como texto / overline (8,86:1 sobre mist)
        // — Premium sobre claro y estados de habitación —
        amber: "#7A5A1E", // detalle premium con texto blanco (6,35:1)
        fern: "#2F6B4F", // etiqueta «disponible» (6,29:1 con blanco)
        olive: "#6B8E23", // olivo mediterráneo: acento y etiquetas (4,08:1 texto grande sobre claro ✅ AA)
        // — Bordes —
        line: "#E0E3E5", // filetes decorativos (no controles)
        "line-strong": "#74777F", // frontera de controles (WCAG 1.4.11): 4,24–4,48:1
        // — Estados semánticos (pares medidos ≥ 4,5:1) —
        success: "#065F46",
        "success-bg": "#E3F5EE",
        warning: "#8B6E35", // ocre oscuro: reemplaza #7A5A0B (3,3:1 ❌) por 4,52:1 ✅ AA sobre shell
        "warning-bg": "#FDF3D9",
        error: "#BA1A1A",
        "error-bg": "#FDE9E9",
        info: "#33547A",
        "info-bg": "#E6EDF6",
        // — Accentos mediterráneos (solo sobre fondos oscuros o texto grande) —
        terracotta: "#E07A5F", // arcilla quemada: SOLO sobre fondos oscuros (8,54:1 sobre navy ✅ AAA)
      },
      fontFamily: {
        // Identidad pública «Cal & Sal»: Cormorant Garamond (display) + Onest (UI).
        // La suite administrativa cambia estas variables a Spectral + Inter Tight en su scope
        // (`.admin-surface`), sin tocar el preset ni los componentes. Las CUATRO familias
        // publican cirílico (ver `cyrillic-fonts.test.ts`).
        display: ["var(--font-display)", "Manrope", "Segoe UI", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "Inter", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        // Fuente display serif mediterránea (carga automática en fonts.css)
        serif: ["var(--font-display-serif)", "Cormorant Garamond", "Georgia", "serif"],
      },
      // Escala tipográfica con clamp (móvil → desktop, docs/SRS.md §7).
      fontSize: {
        display: [
          "clamp(2.75rem, 1.85rem + 4.2vw, 5rem)",
          { lineHeight: "0.98", letterSpacing: "-0.02em" },
        ],
        h1: ["clamp(2.25rem, 1.6rem + 2.9vw, 3.875rem)", { lineHeight: "1.03", letterSpacing: "-0.015em" }],
        h2: ["clamp(1.625rem, 1.3rem + 1.45vw, 2.375rem)", { lineHeight: "1.1", letterSpacing: "-0.01em" }],
        h3: ["1.3125rem", { lineHeight: "1.25" }],
        h4: ["1.0625rem", { lineHeight: "1.35" }],
        "body-lg": ["1.1875rem", { lineHeight: "1.6" }],
        body: ["1.0625rem", { lineHeight: "1.55" }],
        "body-sm": ["0.9375rem", { lineHeight: "1.55" }],
        small: ["0.875rem", { lineHeight: "1.5" }],
        caption: ["0.8125rem", { lineHeight: "1.4", letterSpacing: "0.01em" }],
        overline: ["0.75rem", { lineHeight: "1.4", letterSpacing: "0.16em" }],
        micro: ["0.75rem", { lineHeight: "1.4", letterSpacing: "0.04em" }],
        code: ["0.875rem", { lineHeight: "1.4" }],
      },
      borderRadius: {
        "brand-xs": "6px",
        brand: "18px",
        "brand-sm": "12px",
        "brand-lg": "28px",
        pill: "9999px",
      },
      // Elevación «cálida»: sombras difusas teñidas con la tinta y la arena de marca.
      boxShadow: {
        card: "0 1px 2px rgba(21,34,44,0.05), 0 8px 24px rgba(139,122,98,0.12)",
        "card-hover": "0 16px 36px rgba(21,34,44,0.14)",
        modal: "0 28px 72px rgba(15,40,51,0.24)",
      },
      maxWidth: { prose: "66ch" },
      minHeight: { touch: "44px" },
      minWidth: { touch: "44px" },
      spacing: { touch: "44px" },
      transitionTimingFunction: { brand: "cubic-bezier(.21,.68,.27,.99)" },
    },
  },
};
