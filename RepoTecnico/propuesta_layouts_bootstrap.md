# Propuesta: Estructura de Layouts (Público / Administrativo / Operativo) con Bootstrap

**Proyecto:** Hotel Marina del Sol — noches de hotel como NFTs (piloto/PoC)
**Fecha:** 2026-12-22
**Estado:** Propuesta de diseño (pre-implementación)
**Autor:** Lead Agent

---

## 1. Contexto y motivación

La aplicación web (`apps/web`, Next.js 15 App Router) utiliza actualmente **Tailwind CSS** como framework de estilos y distribuye sus pantallas en tres familias de layouts:

| Familia | Layout actual | Acceso | Estilo |
|---------|--------------|--------|--------|
| Público | `PublicShell` | Sin sesión / cualquier usuario | Identidad «Atelier», cabecera fija + pie fijo |
| Administrativo | `AdminLayout` | Solo `DEFAULT_ADMIN_ROLE` | Sidebar izquierdo, topbar, content-header, pie (estilo AdminLTE) |
| Operativo | `PublicShell` + `FrontOfficeShell` / `SuiteNav` | `RECEPTION_ROLE`, `HOUSEKEEPING`, `MAINTENANCE`, etc. | Barra de píldoras superior + contenido |

**Problemas detectados:**
- No existe un contrato único que defina los 3 layouts solicitados (Público / Administrativo / Operativo).
- Los formularios de las suites operativas usan diálogos flotantes (`ModalShell`), lo que dificulta su uso en tabletas y teléfonos.
- No hay una estructura centralizada de validación de datos de entrada.
- Las notificaciones/avisos se muestran de forma dispersa (notices inline, diálogos, consola).
- No hay widgets dedicados con iconos para fecha, hora, ubicación, archivos y email.
- Tailwind genera CSS utilitario por clase usada; el requerimiento pide **Bootstrap** para reducir el consumo del navegador (CSS estático y cacheable).

---

## 2. Objetivo

Modificar el proyecto para que la interfaz se construya sobre **Bootstrap** con **3 tipos de layout**:

1. **Público** — sin restricción de rol, estilo **landing page por secciones** al modelo de https://lidotel.com/?lang=es (hero, habitaciones, servicios, ubicación, contacto, reservas en secciones verticales).
2. **Administrativo** — solo usuarios con rol `Administrador`, estilo **AdminLTE** (sidebar fijo + navbar + content + footer).
3. **Operativo** — accesible por administradores y usuarios con perfil Operativo (Front Office, Housekeeping, Mantenimiento, Ama de llaves, etc.), distribución simple en 3 secciones (cabecera, cuerpo, pie fijo), adaptable a móviles y tabletas.

Además se añadirá:
- Estructura de validación de datos.
- Avisos/notificaciones flotantes a pantalla completa.
- Widgets con iconos para fecha, hora, ubicación, archivos y email.
- Formularios no flotantes con distribución Título / Cuerpo / Botones (Limpiar, Cancelar, Aceptar).

---

## 3. Alcance de los 3 layouts

### 3.1 Layout Público (`PublicLayout`) — Landing page por secciones (estilo lidotel.com)

**Propósito:** Página de inicio pública del hotel visible para cualquier visitante sin sesión. Se implementa como una **landing page distribuida en secciones verticales**, siguiendo el modelo de referencia de https://lidotel.com/?lang=es, donde el usuario desplaza hacia abajo y encuentra cada bloque de información como una sección independiente con su propio fondo, título y llamada a la acción.

**Distribución por secciones (de arriba a abajo):**

| Sección | Contenido | Comportamiento |
|---------|-----------|----------------|
| **0. Cabecera fija superior** | Logo del hotel (izquierda), navegación principal con anclaje a secciones (habitaciones, servicios, ubicación, contacto), barra de wallet (si está conectada), botón de reserva rápida y menú desplegable en móvil. | `position: sticky` o `fixed` en la parte superior, siempre visible al desplazarse. |
| **1. Hero / Portada** | Imagen o video de fondo del hotel, titular principal, subtítulo, formulario rápido de reserva (fecha entrada/salida, huéspedes) y botón principal de llamada a la acción. | Ocupa el ancho completo y alto de pantalla (o una fracción grande), con overlay de color para legibilidad del texto. |
| **2. Habitaciones / Tipos de alojamiento** | Tarjetas por tipo de habitación (simple, doble, suite) con foto, descripción breve, precio por noche y botón «Reservar». | Grid responsivo de Bootstrap (`.row` + `.col-*`), 1 columna en móvil, 2-3 en escritorio. |
| **3. Servicios del hotel** | Lista de servicios (Wi-Fi, piscina, restaurante, spa, aparcamiento, etc.) con icono representativo y texto corto. | Sección con fondo alternado, iconos de Bootstrap Icons o similar. |
| **4. Galería de imágenes** | Muestrario de fotos del hotel (instalaciones, habitaciones, zonas comunes) en formato de cuadrícula con lightbox al hacer clic. | Grid de imágenes responsiva con efecto hover. |
| **5. Ubicación / Cómo llegar** | Mapa del hotel (iframe o widget de mapa), dirección, teléfono, email y formulario de contacto rápido. | Widget de ubicación con icono 📍, integrado con el widget de email y teléfono. |
| **6. Testimonios / Reseñas** | Comentarios de huéspedes con nombre, foto opcional y puntuación. | Carrusel o tarjetas apiladas. |
| **7. Pie de página fijo inferior** | Copyright, enlaces de idioma (ES/EN/RU), etiqueta de versión desplegada, enlaces legales y redes sociales. | `position: fixed`, `bottom: 0`, ancho completo, mismo estilo que el pie del panel administrativo. |

**Cambios respecto al estado actual:** `PublicShell` se reimplementa por completo sobre **Bootstrap** como contenedor de estas secciones en lugar de un shell genérico con cabecera + main + pie. Cada sección es un `<section>` semántico con `id` para navegación por anclaje desde la cabecera. Se mantienen los mismos `data-testid` críticos para no romper pruebas E2E existentes.

---

### 3.2 Layout Administrativo (`AdminLayout`)

**Propósito:** Back-office del hotel (gestión de habitaciones, usuarios, contratos, flags, fondos, royalty, etc.).

**Acceso:** Solo usuarios con rol `DEFAULT_ADMIN_ROLE` (el owner). Validación en servidor al render del layout.

**Estilo:** AdminLTE (sidebar izquierda fija, barra superior, área de contenido, pie inferior).

**Distribución:**

| Sección | Contenido | Comportamiento |
|---------|-----------|----------------|
| Sidebar izquierda | Marca, acordeón de secciones, grupo Sistemas, bloque de sesión (usuario + roles + wallet) | Fijo en escritorio, plegable a mini (solo iconos); cajón fuera de pantalla en móvil |
| Barra superior | Botón hamburguesa (móvil), marca, bloque de sesión (wallet, chips de rol), Ayuda, etiqueta de versión | `sticky` |
| Content-header | Migas de pan (`breadcrumb`) derivadas de la ruta | Se oculta si no hay migas |
| Cuerpo | Contenido de la página administrativa | `max-w-6xl`, scroll independiente |
| Pie inferior | Nombre del hotel + texto de pie | Fijo en la parte inferior |

**Cambios respecto al estado actual:** El `AdminLayout` existente ya sigue el estilo AdminLTE, pero está construido con **Tailwind**. Se reimplementará sobre **Bootstrap** manteniendo la misma estructura y los mismos `data-testid` para no romper pruebas E2E existentes.

---

### 3.3 Layout Operativo (`OperativoLayout`)

**Propósito:** Suite de operaciones del hotel (Front Office / Recepción, Housekeeping, Mantenimiento, Ama de llaves, etc.).

**Acceso:** Usuarios con rol `DEFAULT_ADMIN_ROLE` (owner) **y** usuarios con perfil Operativo (`RECEPTION_ROLE`, `HEAD_MAINTENANCE`, `HEAD_KEEPER`, `MAINTENANCE_TECH`, `HOUSEKEEPER`, `HOUSEKEEPING`, `MAINTENANCE`). Validación en servidor al render del layout.

**Distribución simple en 3 secciones:**

#### 3.3.1 Encabezado (fijo superior)

```
[ Logo del hotel ]  [ Barra de actividades (cambia según flujo operativo) ]  [ Menú de Usuario ]
```

- **Logo del hotel:** marca circular con nombre y subtítulo.
- **Barra de actividades:** cambia según la función operativa activa (p. ej. en Recepción: Reservas / Check-in / Check-out / Incidencias; en Mantenimiento: Abiertas / En curso / Resueltas / Preventivo). Implementada como pestañas horizontales con `aria-current`.
- **Menú de Usuario:** avatar/ínicio de sesión, nombre del usuario, roles activos, opción de cerrar sesión.

#### 3.3.2 Pie (fijo inferior)

- **Mismo contenido y estilo que el pie del panel administrativo:** nombre del hotel, versión desplegada, enlaces de idioma.
- **Fijo en la parte inferior de la ventana** (`position: fixed`, `bottom: 0`).

#### 3.3.3 Cuerpo

- Cambia según la función operativa activa.
- Puede incorporar una **barra lateral** (sidebar) para agrupar funciones secundarias (p. ej. en Mantenimiento: Incidencias / Preventivo / Áreas comunes / Informes).
- **Adaptabilidad:** en escritorio, la barra lateral puede estar fija a la izquierda; en tabletas y teléfonos, se colapsa a un menú desplegable o cajón lateral accesible.

#### 3.3.4 Formularios (no flotantes)

**Distribución común obligatoria:**
1. **Título:** `<h2>` descriptivo de la acción (p. ej. «Nueva incidencia de mantenimiento», «Check-in de huésped»).
2. **Cuerpo del Formulario:** campos organizados en grupos lógicos, con etiquetas, widgets de entrada y mensajes de validación inline.
3. **Botones de Acción:** fila alineada a la derecha con:
   - **Limpiar** (borra el formulario)
   - **Cancelar** (descarta y vuelve)
   - **Aceptar** (guarda/confirma, color primario)

**No se usarán diálogos/modales flotantes para formularios operativos.** Los modales (`ModalShell`) se reservan solo para confirmaciones destructivas (archivar, eliminar, revocar) que requieran interrupción del flujo.

---

## 4. Estructura de validación de datos

Se define una capa de validación única, reutilizable por cliente y servidor, para asegurar que los datos incorporados al sistema sean correctos antes de persistirlos.

### 4.1 Esquemas de validación

Se adoptará una biblioteca de validación de esquema (ej. **Zod** o similar, isomorfa para cliente/servidor) con esquemas centralizados en `packages/shared/src/validation/`:

| Esquema | Campos | Reglas |
|---------|--------|--------|
| `roomForm` | número, tipo, capacidad, camas, m², descripción ES, descripción EN, precio base | Número 101-130 o 201-220; tipo en catálogo; capacidad ≥1; camas ≥1; m² > 0; descripción ES obligatoria (D-21); al menos 1 imagen (D-20) |
| `reservation` | habitación, check-in, check-out, canal, precio, moneda | Fechas futuras; check-out > check-in; precio ≥ 0 |
| `incident` | habitación, tipo, prioridad, descripción | Tipo en catálogo; prioridad LOW/MEDIUM/HIGH; descripción obligatoria |
| `user` | usuario, contraseña, rol, email | Usuario único; contraseña ≥ 12 caracteres; email válido; rol en catálogo de back-office |
| `publication` | habitación, contenido hash, firma wallet, issuedAt | Hash válido; firma EIP-191 verificable; issuedAt dentro de ±5 min |

### 4.2 Capa de validación

```
┌─────────────────────────────────────────┐
│  Capa de presentación (React/Bootstrap) │
│  - Validación inline en campos (onBlur) │
│  - Mensajes de error bajo cada campo    │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│  Capa de validación de esquema (Zod)    │
│  - Esquemas compartidos cliente/servidor│
│  - Validación previa al envío (POST)    │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│  Capa de servidor (Next.js Route/API)   │
│  - Re-validación de entrada (defensa en │
│    profundidad)                         │
│  - Rechazo con 400 + detalle de errores │
└─────────────────────────────────────────┘
```

### 4.3 Validación en cliente

- Cada formulario operativo y administrativo declara su esquema Zod correspondiente.
- Al perder el foco (`onBlur`) de un campo, se valida ese campo individualmente y se muestra un mensaje de error debajo si es inválido.
- Al pulsar «Aceptar», se valida todo el formulario; si hay errores, no se envía y se resalta el primer campo inválido.

### 4.4 Validación en servidor

- Cada ruta de API (`POST`, `PATCH`, `PUT`) re-valida el cuerpo con el mismo esquema antes de escribir en la base de datos.
- Si falla, responde `400 Bad Request` con el detalle de campos inválidos.

---

## 5. Avisos / Notificaciones / Información (flotantes a pantalla completa)

Todos los avisos del sistema (éxito, error, advertencia, información) se mostrarán como **notificaciones flotantes** que cubren el ancho completo de la pantalla, en lugar de mensajes inline dispersos.

**Comportamiento:**
- Aparecen en la parte superior del cuerpo (debajo de la cabecera fija) o como toasts en la esquina superior derecha.
- Cada notificación incluye: icono representativo, título, mensaje, y botón de cierre («×»).
- Auto-desaparición tras 5-8 segundos para avisos informativos y de éxito; permanencia hasta cierre manual para errores y advertencias.
- Accesible: anuncio a lectores de pantalla mediante `aria-live="polite"` o `aria-live="assertive"` para errores críticos.

**Tipos:**
| Tipo | Icono | Color | Comportamiento |
|------|-------|-------|----------------|
| Éxito | ✅ | Verde | Auto-ocultar 5s |
| Información | ℹ️ | Azul | Auto-ocultar 5s |
| Advertencia | ⚠️ | Ámbar | Permanente hasta cerrar |
| Error | ❌ | Rojo | Permanente hasta cerrar |

---

## 6. Widgets e Iconos representativos

Para los tipos de dato especiales se crearán componentes reutilizables con iconografía clara:

| Tipo de dato | Widget | Icono representativo |
|--------------|--------|----------------------|
| **Fecha** | Selector de calendario con navegación mes/año | 📅 / `calendar` |
| **Hora** | Selector de hora (HH:MM) con incrementos de 15 min | 🕐 / `clock` |
| **Ubicación** | Campo de texto con botón de «buscar en mapa» / selector de habitación | 📍 / `map-pin` |
| **Archivos** | Área de arrastrar y soltar con vista previa de miniatura | 📎 / `paperclip` / `image` |
| **Email** | Campo de entrada con validación de formato en tiempo real | ✉️ / `mail` |

Todos los widgets incluirán:
- Etiqueta asociada (`<label>`).
- Mensaje de ayuda opcional debajo.
- Estado de validación (válido / inválido / pendiente) con color de borde correspondiente.
- Icono al inicio del campo o como parte del botón de acción del widget.

---

## 7. Migración a Bootstrap

**Motivo:** El requerimiento especifica que toda la interfaz se construya con **Bootstrap** para reducir el consumo del navegador. Bootstrap genera un CSS estático y cacheable (un solo archivo), mientras que Tailwind genera clases utilitarias dinámicamente en el HTML, lo que puede aumentar el tamaño del DOM y el trabajo del motor de estilos en dispositivos con recursos limitados (tabletas, teléfonos).

**Plan de migración:**

1. **Instalar dependencias:**
   - `bootstrap` (CSS y JS bundlés)
   - `react-bootstrap` (componentes React sobre Bootstrap) — opcional, se puede usar Bootstrap puro con clases CSS.

2. **Mantener Tailwind temporalmente** durante la transición para no romper páginas ya construidas.

3. **Reimplementar layouts sobre Bootstrap:**
   - `PublicLayout` → contenedor `.container-fluid` con secciones `<section>` apiladas verticalmente (hero, habitaciones, servicios, galería, ubicación, testimonios), navbar superior `.navbar sticky-top` y pie `.footer fixed-bottom` (estilo landing page lidotel.com).
   - `AdminLayout` → sidebar `.sidebar` (columna fija izquierda), navbar superior `.navbar`, content `.content`, pie `.footer`.
   - `OperativoLayout` → barra superior `.navbar`, cuerpo `.row` con `.col` opcional para sidebar lateral, pie `.fixed-bottom`.

4. **Componentes de formulario sobre Bootstrap:**
   - `.form-label`, `.form-control`, `.form-select`, `.form-text`, `.is-invalid`, `.is-valid`.
   - Botones `.btn btn-primary` (Aceptar), `.btn btn-secondary` (Cancelar), `.btn btn-outline-secondary` (Limpiar).

5. **Notificaciones flotantes sobre Bootstrap:**
   - `.toast` o `.alert` positionados con `.position-fixed top-0 start-50 w-100`.

6. **Eliminar Tailwind** una vez completada la migración de todos los layouts y componentes.

**Impacto estimado:** Se deben reescribir los archivos de layout (`PublicShell`, `AdminLayout`, `FrontOfficeShell`, `SuiteNav`) y los componentes de formulario (`RoomFormDialog`, `CredentialForm`, formularios de mantenimiento/housekeeping/ama-de-llaves) para usar clases de Bootstrap en lugar de utilidades de Tailwind.

---

## 8. Mapa de archivos afectados

| Archivo | Cambio |
|---------|--------|
| `apps/web/src/app/layout.tsx` | Root layout: seleccionar el shell correcto según la ruta (Público / Administrativo / Operativo) |
| `apps/web/src/components/layout/PublicShell.tsx` | Reimplementar sobre Bootstrap como **landing page por secciones** (hero, habitaciones, servicios, galería, ubicación, testimonios) con navbar fija y pie fijo inferior. |
| `apps/web/src/components/admin/AdminLayout.tsx` | Reimplementar sobre Bootstrap (estilo AdminLTE) |
| `apps/web/src/components/layout/PublicShell.tsx` | Reimplementar sobre Bootstrap |
| `apps/web/src/components/reception/FrontOfficeShell.tsx` | Integrar en `OperativoLayout` |
| `apps/web/src/components/ui/SuiteNav.tsx` | Reimplementar sobre Bootstrap |
| `apps/web/src/components/layout/SiteHeader.tsx` | Reimplementar sobre Bootstrap |
| `apps/web/src/components/layout/SiteFooter.tsx` | Reimplementar sobre Bootstrap (fijo inferior) |
| `apps/web/src/components/ui/ModalShell.tsx` | Mantener solo para confirmaciones destructivas (no formularios) |
| `apps/web/src/components/admin/rooms/RoomFormDialog.tsx` | Convertir a formulario no flotante (Título / Cuerpo / Botones) |
| `apps/web/src/components/admin/CredentialForm.tsx` | Convertir a formulario no flotante |
| `packages/shared/src/validation/` | **Nuevo:** esquemas Zod de validación |
| `apps/web/src/lib/validation.ts` | **Nuevo:** helpers de validación cliente/servidor |
| `apps/web/src/components/ui/Notification.tsx` | **Nuevo:** componente de notificación flotante |
| `apps/web/src/components/ui/widgets/` | **Nuevo:** widgets Fecha, Hora, Ubicación, Archivos, Email con iconos |
| `apps/web/package.json` | Añadir `bootstrap`, `react-bootstrap` (opcional); evaluar remover `tailwindcss` |

---

## 9. Criterios de aceptación

1. Existen 3 layouts claramente diferenciados: Público, Administrativo, Operativo.
2. El layout Administrativo solo se renderiza si la sesión tiene rol `DEFAULT_ADMIN_ROLE`.
3. El layout Operativo se renderiza si la sesión tiene rol de administrador **o** perfil Operativo.
4. El layout Operativo tiene cabecera fija (logo + barra de actividades + menú de usuario), pie fijo inferior (igual que el admin), y cuerpo adaptable con barra lateral opcional.
5. Los formularios operativos no son flotantes: tienen Título, Cuerpo y Botones (Limpiar / Cancelar / Aceptar).
6. Existe una estructura de validación de datos con esquemas compartidos cliente/servidor.
7. Los avisos/notificaciones se muestran como notificaciones flotantes a pantalla completa.
8. Existen widgets con iconos para fecha, hora, ubicación, archivos y email.
9. La interfaz está construida sobre **Bootstrap** (clases de Bootstrap en lugar de utilidades de Tailwind en los layouts migrados).
10. El layout Público es una **landing page por secciones** con hero, habitaciones, servicios, galería, ubicación y testimonios, con navegación por anclaje desde la cabecera fija (estilo lidotel.com).
11. Las pruebas existentes (`publish.test.ts`, `bulk.test.ts`, `rooms.test.ts`, `board-day-dialog.test.ts`, etc.) siguen pasando.

---

## 10. Riesgos y consideraciones

| Riesgo | Mitigación |
|--------|------------|
| Romper pruebas E2E existentes que dependen de `data-testid` y clases CSS | Conservar todos los `data-testid` actuales; mapear clases de Tailwind a clases de Bootstrap manteniendo la semántica |
| Doble carga de CSS (Tailwind + Bootstrap) durante la migración | Migrar por secciones (layout primero, luego componentes) y remover Tailwind al final |
| Complejidad de validación isomorfa (cliente + servidor) | Usar una biblioteca de esquema isomorfa (Zod) y compartir los esquemas entre `packages/shared` y `apps/web` |
| Adaptabilidad en móviles/tabletas para el layout operativo | Usar el sistema de grid de Bootstrap (`.col-`, `.col-sm-`, `.col-md-`, `.col-lg-`) y componentes colapsables (`.collapse`, `.offcanvas`) |

---

## 11. Pasos siguientes recomendados

1. **Semana 1:** Crear la carpeta `packages/shared/src/validation/` con los esquemas Zod iniciales (`roomForm`, `reservation`, `incident`, `user`, `publication`).
2. **Semana 2:** Instalar Bootstrap y reimplementar `PublicShell` y `SiteHeader`/`SiteFooter` sobre Bootstrap.
3. **Semana 3:** Reimplementar `AdminLayout` sobre Bootstrap (estilo AdminLTE) y verificar acceso por rol.
4. **Semana 4:** Crear `OperativoLayout` con cabecera, pie fijo y cuerpo con barra lateral opcional; migrar formularios a distribución no flotante.
5. **Semana 5:** Implementar notificaciones flotantes y widgets (fecha, hora, ubicación, archivos, email).
6. **Semana 6:** Remover Tailwind y ejecutar suite completa de pruebas.

---

**Fin de la propuesta.**
