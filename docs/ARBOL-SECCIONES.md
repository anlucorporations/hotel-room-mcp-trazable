# Árbol de secciones del proyecto

**Fuente:** `apps/web/src/app/` (Next.js App Router), `apps/web/src/components/layout/navigation.ts`
(cabecera pública) y `apps/web/src/components/admin/adminNav.ts` (back-office). **Diseño del
back-office:** distribución AdminLTE (sidebar fijo izquierdo, navbar superior sticky, `content-header`
con migas, `main` y pie) implementado en `apps/web/src/components/admin/AdminLayout.tsx`.

## 1. Raíz del proyecto (página principal)

Todas las secciones derivan de la página principal:

```
https://hotel.tail528be9.ts.net  (/, "Home / Inicio")
```

La home (`apps/web/src/app/page.tsx`) es la única entrada pública y desde ella se enlazan, a través
de la cabecera (`SiteHeader`) y de las secciones de la home (`HomeSections`), todas las demás secciones
públicas: habitaciones, catálogo, subastas, reserva, empresa, instalaciones, servicios, planes, reseñas,
contacto, experiencias, actividades, reventa, mis-noches, histórico, asistente y ayuda.

## 2. Árbol de secciones públicas

```
/
├── /habitaciones          (habitación/detalle: /habitaciones/[room])
├── /catalogo
├── /subastas
├── /reservar
├── /empresa
├── /instalaciones
├── /servicios
├── /planes
├── /resenas
├── /contacto
├── /experiencias
├── /actividades
├── /reventa
├── /mis-noches            (├── /mis-noches/cargos ── /mis-noches/cargos/[id]
│                          └── /mis-noches/mis-reventas)
├── /historico
├── /asistente
├── /ayuda                 (├── /ayuda/[slug] ── /ayuda/huesped / /ayuda/huesped/[slug]
│                          └── /ayuda/totp-qr)
├── /checkin
├── /recepcion             (├── /recepcion/habitaciones
│                          ├── /recepcion/reservas ── /recepcion/reservas/[id]
│                          ├── /recepcion/danos
│                          └── /recepcion/incidencias)
├── /mantenimiento         (├── /mantenimiento/tablero
│                          ├── /mantenimiento/incidencias ── /mantenimiento/incidencias/[id]
│                          ├── /mantenimiento/preventivo
│                          ├── /mantenimiento/informes
│                          ├── /mantenimiento/areas-comunes
│                          └── /mantenimiento/validaciones)
├── /ama-de-llaves         (├── /ama-de-llaves/asignaciones
│                          ├── /ama-de-llaves/turnos
│                          ├── /ama-de-llaves/inspecciones
│                          ├── /ama-de-llaves/suministros
│                          ├── /ama-de-llaves/informes
│                          └── /ama-de-llaves/danos)
├── /terminal              (├── /terminal/cambiar-pin
│                          └── /terminal/reportar)
├── /housekeeping
├── /privacidad
└── /terminos
```

### Notas públicas
- La cabecera pública (`SiteHeader`) muestra **primarios** (Inicio, Habitaciones, Catálogo, Subastas,
  Reservar) y dos desplegables accesibles ("El hotel" y "Descubre") que agrupan el resto.
- Las suites de recepción, mantenimiento y ama de llaves son terminales de módulo del personal; se
  alcanzan desde la cabecera pública / menú de wallet y cada una valida su propio acceso en servidor.

## 3. Árbol de secciones administrativas (back-office)

Todas bajo `/admin`, con plantilla AdminLTE (`AdminLayout`): sidebar acordeón (una sección abierta a la
vez, resincronizada con la ruta), navbar superior, `content-header` con migas, `main` y pie.

```
├── /admin                         (pantalla de acceso sin sesión: usuario + contraseña + TOTP)
├── /admin/dashboard               · Métricas
├── /admin/royalty
├── /admin/fondos
├── /admin/roles
├── /admin/resenas
├── /admin/pausa
├── /admin/contenido
├── /admin/actividades
├── /admin/subastas
├── /admin/habitacion              · Habitaciones
│   └── /admin/habitacion/publicar · Publicar (minteo de noche)
├── /admin/caducadas               · Caducadas (quemado)
├── /admin/housekeeping/lenceria   · Lencería
├── /admin/mantenimiento/incidencias
├── /admin/mantenimiento/preventivo
├── /admin/sistemas                · Sistemas (owner)
│   ├── /admin/sistemas/contratos
│   ├── /admin/sistemas/usuarios
│   ├── /admin/sistemas/finanzas
│   ├── /admin/sistemas/operaciones
│   └── /admin/sistemas/ajustes
└── /admin/seguridad               · Seguridad de la cuenta (vía menú de usuario)
```

### Acordeón del sidebar (`ADMIN_NAV_SECTIONS`)
1. `habitacion` → `/admin/habitacion`, `/admin/habitacion/publicar`
2. `recepcion` → `/admin/caducadas`
3. `housekeeping` → `/admin/housekeeping/lenceria`
4. `actividades` → `/admin/actividades`
5. `mantenimiento` → `/admin/mantenimiento/incidencias`, `/admin/mantenimiento/preventivo`
6. `administracion` → `/admin/dashboard`, `/admin/royalty`, `/admin/fondos`, `/admin/roles`,
   `/admin/resenas`
7. `plataforma` → `/admin/pausa`, `/admin/contenido`
8. `sistemas` → `/admin/sistemas`, contratos, usuarios, finanzas, operaciones, ajustes

Cada entrada exige un rol on-chain (`DEFAULT_ADMIN_ROLE`, `RECEPTION_ROLE`, `BURNER_ROLE`, etc.) salvo
las que declaran `role: null` (cualquier sesión válida).

## 4. Menú de usuario en la navbar superior

Desde **2026-12-21** (`data-testid="admin-session-block"`), todo el menú de usuario del panel
Administración —bloque de sesión (usuario + roles de la sesión), `WalletMenu` (conectar / cambiar red /
desconectar, Mi seguridad, Salir) y los chips de rol— se renderiza en la **navbar superior**
(`Topbar`, `apps/web/src/components/admin/AdminLayout.tsx`), a la derecha de la marca y junto al
enlace de Ayuda y la etiqueta de versión. El sidebar conserva únicamente las secciones del acordeón.

La distribución AdminLTE (sidebar, navbar, `content-header` con migas, `main`, pie) se mantiene intacta
y está cubierta por 28 tests de regresión en `apps/web/src/components/admin/admin-shell.test.ts`.
