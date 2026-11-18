# Mantenimiento y terminal con PIN: guía del jefe y del técnico

> **Para quién es esta guía:** jefe de mantenimiento (usa el ordenador), técnico de mantenimiento y
> camareras que usan el terminal fijo (el del taller o el del office).

![Portada: manuales del hotel Marina del Sol](imagenes/doc-portada-hotel.svg)

## Empezar en 5 minutos

1. **Jefe:** entra en el ordenador con tu usuario, contraseña y el código de 6 dígitos de tu aplicación de
   autenticación. Abre **Mantenimiento** en el menú.
2. **Jefe:** conecta tu cartera desde el bloque «Sesión» del menú lateral. La cartera solo se usa para
   **firmar** acciones críticas; tu contraseña y el código siguen siendo el acceso.
3. **Técnico:** en el terminal del taller, pulsa tu nombre, teclea tu PIN y elige una tarea de tu lista.
4. Haz tu trabajo y ciérralo con una nota y, si puedes, una foto.
5. El jefe revisa y valida el cierre en menos de 24 horas.

<!-- GENERAR_IMAGEN: doc-suite-mantenimiento.svg -->
![Esquema: de la incidencia al cierre validado](imagenes/doc-suite-mantenimiento.svg)
```mermaid
flowchart LR
    A[Incidencia o tarea] --> B{¿Hace falta bloquear la habitación?}
    B -- Sí --> C[Firmar con la cartera ⛓]
    B -- No --> D[Técnico trabaja]
    C --> D
    D --> E[Cierre con evidencia]
    E --> F[Validación del jefe en 24 h]
```

## 1. Ver el día

- **Tablero**: incidencias abiertas, preventivo vencido, habitaciones bloqueadas y áreas críticas.
- **Incidencias**: lista con prioridad y estado. Pulsa una para ver el historial y el detalle.
- **Preventivo**: tareas por fecha; las de áreas críticas (piscina, bomba, ascensor, generador) exigen
  firma.
- **Áreas comunes**: el preventivo de piscinas, ascensores y demás zonas compartidas se lleva aquí, con
  sus propias tareas y su registro.
- **Validaciones**: cola de cierres que esperan el visto bueno del jefe, con el tiempo que les queda.

## 2. Bloquear una habitación (acción con firma ⛓)

1. Abre la incidencia de la habitación averiada.
2. Pulsa **Bloquear para venta**.
3. Revisa la ventana que aparece: acción, habitación y motivo.
4. Confirma y firma en tu cartera.
5. La habitación deja de venderse hasta que se desbloquee. Desbloquear se hace igual: con firma.

> **Qué significa ⛓**: la acción queda registrada en la cadena con tu dirección y la hora. Solo quien
> tiene el rol puede firmarla; la web nunca firma por ti.

## 3. Cerrar una tarea

1. Escribe qué has hecho (y repuestos, si aplica).
2. Si la tarea es de un área crítica, firma el cierre.
3. Si no hay foto, la app te avisa pero te deja continuar.
4. El jefe verá el cierre como **pendiente de validación**.

## 4. El terminal con PIN

El terminal es el aparato fijo donde el técnico y la camarera trabajan sin ordenador ni cartera.

### 4.1 Entrar y salir

- Pulsa tu nombre y teclea tu PIN (4–6 dígitos, sin cifras repetidas).
- Si fallas **5 veces**, el terminal se bloquea 15 minutos. Tu jefe puede desbloquearte.
- La sesión se cierra sola a los **5 minutos** sin actividad y, como máximo, a las 8 horas.
- El PIN caduca cada **90 días**; el sistema te pedirá cambiarlo. También puedes cambiarlo tú desde
  **Cambiar PIN**.

### 4.2 Trabajar

1. Verás **solo tus tareas y habitaciones** del turno.
2. Pulsa **Empezar** cuando llegues; al terminar, escribe qué has hecho y adjunta evidencia si es posible.
3. Pulsa **Cerrar**: la tarea queda pendiente de validación de tu jefe.
4. Si ves una avería, usa **Reportar avería**.
5. La camarera usa el mismo terminal para marcar la limpieza y el consumo de suministros.

### 4.3 Cosas importantes

- El terminal **necesita conexión**: si se cae la red, avisa y no deja escribir; no guarda cambios
  offline.
- No puedes ver importes, huéspedes ni configuración: es intencionado.
- Si otra persona cambió la tarea mientras la tenías abierta, el sistema te avisa del conflicto.
- Tu PIN es personal; no lo compartas.

<!-- GENERAR_IMAGEN: doc-suite-terminal-pin.svg -->
![Esquema: entrada y trabajo en el terminal](imagenes/doc-suite-terminal-pin.svg)
```mermaid
flowchart LR
    A[Elegir operario] --> B[Teclear PIN]
    B --> C{¿Correcto?}
    C -- No --> D[Reintentar / bloqueo a los 5 fallos]
    C -- Sí --> E[Mis tareas del turno]
    E --> F[Avanzar y cerrar]
    F --> G[Validación del jefe]
```

## 5. Si algo no funciona

| Síntoma | Qué hacer |
|---|---|
| «Requiere firma» y el botón no responde | Conecta la cartera y comprueba que estás en la red del hotel |
| «No autorizado» | Tu sesión caducó: vuelve a entrar con contraseña + código |
| El cierre se queda «pendiente de validación» | Es normal: el jefe tiene 24 h; si vence, escala al administrador |
| El terminal no me deja entrar | PIN caducado o bloqueado: pide al jefe que lo renueve o desbloquee |
| «PIN incorrecto» | Revisa el teclado; al quinto intento se bloquea 15 minutos |
| «Sin conexión» en el terminal | El terminal necesita red; avisa a la jefa y usa el parte en papel |
