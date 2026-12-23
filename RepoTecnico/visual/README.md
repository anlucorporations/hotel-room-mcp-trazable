# RepoTecnico/visual — prototipos visuales Bootstrap 5.3

Prototipos de la nueva imagen visual del Hotel Marina del Sol aplicando
[`../propuesta_layouts_bootstrap.md`](../propuesta_layouts_bootstrap.md) y el
[`SISTEMA_DISENO.md`](design-system/SISTEMA_DISENO.md).

## Entregables

| Archivo | Descripción |
|---|---|
| `assets/preview-visual.png` | **Imagen-resumen**: los 3 layouts en PC, tablet y teléfono |
| `layouts/publico-landing.html` | Layout Público — landing por secciones (lidotel.com) |
| `layouts/administrativo-adminlte.html` | Layout Administrativo — AdminLTE |
| `layouts/operativo-suite.html` | Layout Operativo — cabecera/pie fijos + formulario no flotante |
| `assets/visual.css` | Tokens y estilos de los prototipos |
| `assets/screenshots/` | Capturas por layout y viewport (`-full.png` de página completa) |
| `tests/COMPATIBILIDAD_RESPONSIVA.md` | Informe de compatibilidad PC/Tablet/Teléfono |
| `tests/compatibilidad.spec.mjs` | Pruebas automatizadas Playwright |

## Ejecutar las pruebas

```bash
pnpm visual:test
# o directamente:
node RepoTecnico/visual/tests/compatibilidad.spec.mjs
```

Viewports: **PC 1440×900**, **Tablet 768×1024** y **Teléfono 375×812**.
El script regenera capturas, imagen-resumen, JSON e informe; sale con código 1
si alguna comprobación falla.
