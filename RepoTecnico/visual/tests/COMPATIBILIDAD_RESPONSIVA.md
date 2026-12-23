# Pruebas de compatibilidad responsiva — PC / Tablet / Teléfono

**Proyecto:** Hotel Marina del Sol — prototipos visuales Bootstrap 5.3  
**Fecha:** 2026-12-23  
**Script:** `RepoTecnico/visual/tests/compatibilidad.spec.mjs`  
**Resultado global:** **163/163 comprobaciones OK · 0 fallos**  
**Navegador:** Chromium (Playwright) · **Servidor local** estático del repositorio

## 1. Viewports probados

| Dispositivo | Resolución | Breakpoint Bootstrap | Notas |
|---|---|---|---|
| **PC** | 1440×900 | `xl` (≥1200 px) | Sidebar fija, grid de 3 columnas, navegación completa |
| **Tablet** | 768×1024 | `md` (≥768 px) | Grid de 2 columnas, sidebar administrativa como cajón, táctil |
| **Teléfono** | 375×812 | `xs` (<576 px) | 1 columna, menú hamburguesa, táctil, sin scroll horizontal |

## 2. Criterios comprobados

- Sin scroll horizontal en ningún viewport (documento y body).
- Cabecera fija/sticky visible tras hacer scroll; pie fijo inferior visible al fondo del viewport.
- **Público:** hero, buscador de reserva, ≥6 secciones con `id` (habitaciones, servicios, galería, ubicación, testimonios), navegación colapsada + hamburguesa funcional en tablet y teléfono, anclajes, grid 3/2/1 columnas.
- **Administrativo:** barra superior sticky, sidebar fija en PC y cajón lateral con apertura/cierre en tablet y teléfono, 4 KPIs, tabla con scroll interno (sin desbordar la página), aviso flotante y menú de usuario.
- **Operativo:** encabezado fijo con barra de actividades (`aria-current`), pie fijo, sidebar fija en PC y navegación alternativa en pantallas pequeñas, formulario **no flotante** con título/cuerpo/botones (Limpiar, Cancelar, Aceptar), widgets de fecha/hora/ubicación/archivo/email, notificación flotante al guardar y acción Limpiar.
- **Táctil:** controles interactivos (botones, pestañas, enlaces de navegación, campos) con área ≥ 44×44 px en tablet y teléfono.

## 3. Resultado por layout y viewport

| Layout | Viewport | Comprobaciones OK | Estado |
|---|---|---:|---|
| Layout Público (landing) | PC (1440×900) | 18/18 | ✅ OK |
| Layout Público (landing) | Tablet (768×1024) | 21/21 | ✅ OK |
| Layout Público (landing) | Teléfono (375×812) | 21/21 | ✅ OK |
| Layout Administrativo (AdminLTE) | PC (1440×900) | 13/13 | ✅ OK |
| Layout Administrativo (AdminLTE) | Tablet (768×1024) | 16/16 | ✅ OK |
| Layout Administrativo (AdminLTE) | Teléfono (375×812) | 16/16 | ✅ OK |
| Layout Operativo (suite) | PC (1440×900) | 18/18 | ✅ OK |
| Layout Operativo (suite) | Tablet (768×1024) | 20/20 | ✅ OK |
| Layout Operativo (suite) | Teléfono (375×812) | 20/20 | ✅ OK |

### Fallos detallados

Ninguno. Todas las comprobaciones pasaron.

## 4. Evidencias

- Capturas por layout y viewport: `RepoTecnico/visual/assets/screenshots/<layout>-<viewport>.png` (y `-full.png` de página completa).
- Imagen-resumen: `RepoTecnico/visual/assets/preview-visual.png`.
- Resultado máquina-legible: `RepoTecnico/visual/tests/resultados_compatibilidad.json`.

## 5. Cómo re-ejecutar

```bash
node RepoTecnico/visual/tests/compatibilidad.spec.mjs
```

Sale con código `1` si cualquier comprobación falla y regenera capturas, JSON e informe.
