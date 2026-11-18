# Ama de llaves y suministros: turnos, inspecciones y alertas

> **Para quién es esta guía:** jefa de ama de llaves (ordenador) y camareras (terminal del office),
> además de administración para los suministros.

![Portada: manuales del hotel Marina del Sol](imagenes/doc-portada-hotel.svg)

## Empezar en 5 minutos

1. **Jefa:** entra en el ordenador con tu usuario, contraseña y código de 6 dígitos. Abre **Ama de llaves**.
2. Crea el turno del día y asigna habitaciones a cada camarera.
3. **Camarera:** en el terminal del office, entra con tu PIN y verás solo tus habitaciones.
4. Marca cada habitación como limpia al terminar; si algo está roto, repórtalo.
5. La jefa inspecciona y certifica (o devuelve la limpieza).

<!-- GENERAR_IMAGEN: doc-suite-ama-de-llaves.svg -->
![Esquema: turnos, limpieza e inspección](imagenes/doc-suite-ama-de-llaves.svg)
```mermaid
flowchart LR
    A[Check-out o tarea] --> B[Habitación pendiente de limpieza]
    B --> C[Camarera limpia y marca]
    C --> D{¿Inspección correcta?}
    D -- Sí --> E[Certificada y lista]
    D -- No --> F[Devuelta con observaciones]
    F --> C
```

## 1. Turnos y asignaciones

- Un turno tiene fecha y etiqueta: **mañana**, **tarde** o **noche**.
- Cada habitación se asigna a una camarera; no se puede repetir la misma habitación en el mismo turno.
- El tablero muestra el estado de cada habitación (limpia, sucia, ocupada, pendiente, en inspección).
- Cuando un cliente deja la habitación o se arregla una avería, el sistema **crea la necesidad de
  limpieza** y la camarera la ve en su terminal: no hay que apuntarla a mano.

## 2. Para la camarera (terminal)

1. Entra con tu PIN y abre **Mis habitaciones**.
2. Elige una y marca el avance: **empezar** y **terminar**.
3. Registra el consumo de suministros si lo hubo.
4. Si ves una avería, usa **Reportar avería**; no necesitas cartera.
5. Al terminar, cierra sesión (o se cierra sola a los 5 minutos).

## 3. Para la jefa: inspeccionar

1. Abre **Inspecciones** y la habitación pendiente.
2. Elige el tipo: **check-out** o **servicio diario**.
3. Resultado: **aprobada** o **rechazada** con observaciones.
4. Si quieres, firma la certificación con tu cartera (es opcional).
5. Rechazar devuelve la limpieza a la camarera con tus notas.

> La inspección **no libera la venta por sí sola**: la habitación se libera tras la limpieza, como
> cuenta el manual del ciclo de vida de las habitaciones.

## 4. Suministros

- Si un producto baja del umbral (en o por debajo), aparece una **alerta**.
- La alerta se recuerda cada día hasta que repongas; al superar el umbral se cierra sola.
- La jefa puede cambiar el umbral de cada producto en administración.

```mermaid
flowchart LR
    A[Stock bajo] --> B[Alerta abierta]
    B --> C[Recordatorio diario]
    C --> D{¿Se repone?}
    D -- Sí --> E[Alerta cerrada]
    D -- No --> C
```

## 5. Plazo de validación de tareas (24 horas)

- Cuando un técnico cierra una tarea, queda **pendiente de validación** de su jefe.
- Si pasan **24 horas**, la tarea se marca como vencida y **escala al administrador**.
- Una tarea vencida **no bloquea la habitación**, pero **no cuenta como completada** hasta que se valide.
- En la cola **Mantenimiento → Validaciones** verás el tiempo restante de cada tarea.

## 6. Si algo no funciona

| Síntoma | Qué hacer |
|---|---|
| No veo mis habitaciones | Comprueba que estás en el turno correcto; pide a la jefa que revise la asignación |
| El PIN no funciona | Puede estar bloqueado o caducado: la jefa lo renueva desde Sistemas → Usuarios |
| «Sin conexión» en el terminal | El terminal necesita red; avisa a la jefa y usa el parte en papel |
| Una inspección rechazada no me llega | La habitación vuelve a tu lista con las observaciones |
| No aparece una alerta aunque el stock es bajo | Comprueba el umbral del producto y que el worker esté activo |
| La alerta no se cierra al reponer | Verifica que el stock superó el umbral (no basta con igualarlo) |
| Una tarea venció y no la veo | Está en la vista del administrador; pídele que la reabra o valide |
