# Recepción y publicación: el día en el mostrador y la venta de habitaciones

> **Para quién es esta guía:** recepcionista del hotel y propietario/administración (para publicar la
> ficha de una habitación y acuñar su venta).

![Portada: manuales del hotel Marina del Sol](imagenes/doc-portada-hotel.svg)

## Empezar en 5 minutos

1. Entra en el ordenador con tu usuario, contraseña y código de 6 dígitos.
2. Abre **Recepción**: verás las reservas del día y las 50 habitaciones.
3. Para un check-in, escanea el QR del huésped o busca la reserva por su código.
4. Para un check-out, verifica la habitación y confirma; los cargos aceptados se liquidan.
5. Si necesitas publicar o retirar una habitación de la venta, usa el botón de publicación.

```mermaid
flowchart LR
    A[Llega el huésped] --> B{¿Tiene QR?}
    B -- Sí --> C[Escanear y registrar check-in]
    B -- No --> D[Buscar por código de reserva]
    D --> C
    C --> E[Estancia activa]
    E --> F[Check-out: verificar y liquidar]
    F --> G[Habitación pendiente de limpieza]
```

## 1. El panel del día

- **Reservas:** llegadas, estancias activas y salidas.
- **Habitaciones:** estado de venta y estado operativo de cada una.
- **Incidencias:** puedes reportar una avería sin firma.
- **Daños:** consulta y resuelve reclamaciones de cargos.

## 2. Check-in

1. Escanea el QR con el lector o introduce el código del resguardo.
2. El sistema comprueba que es válido y que no se ha usado.
3. Si el QR falla, usa el **check-in de contingencia** (queda registrado y auditado).
4. La estancia pasa a activa y la habitación a ocupada.

## 3. Check-out

1. Abre la estancia y verifica la habitación.
2. Si hay daños, registra el cargo; si hay cargos pendientes, resuélvelos.
3. Confirma la salida: se liquidan los cargos aceptados.
4. La habitación pasa a **pendiente de limpieza** y aparece en la lista del ama de llaves.

## 4. Publicar o retirar la venta (recepción)

- Puedes **pausar** o **volver a publicar** la venta de una habitación desde la ficha.
- La acción queda registrada y no exige cartera (es operación de recepción).
- Si el sistema de reservas externo (PMS) no responde, la operación manual sigue disponible y la web lo
  avisa.

## 5. Publicar la ficha y acuñar la venta (propietario)

Publicar una habitación de verdad (con ficha y noches a la venta) es una acción **firmada** del
propietario, no de recepción:

1. La ficha se edita en **Administración → Habitación**: datos, servicios, espacios y galería de fotos
   (JPG, máximo 2 MB por foto).
2. Antes de publicar, el sistema calcula una **huella del contenido** y comprueba los mínimos:
   descripción y al menos una foto.
3. El propietario confirma con su **código de 6 dígitos** y **firma con la cartera**. La web verifica la
   firma y que sea reciente; solo entonces la ficha queda **publicada**.
4. Dejar constancia en la cadena va después y se reintenta solo: si falla, la publicación sigue válida y
   queda marcada como pendiente, visible en su cola.
5. La **ventana de venta** (cuántos días por delante se venden) es configurable; el acuñado de las noches
   se hace por lotes, se puede reanudar si se corta y **no repite noches ya acuñadas**.

## 6. Si algo no funciona

| Síntoma | Qué hacer |
|---|---|
| El QR no se lee | Introduce el código del resguardo o usa contingencia |
| «Este resguardo ya se usó» | No se puede repetir; revisa con el huésped y abre una incidencia |
| No veo una reserva | Búscala por código; si no aparece, comprueba la sincronización con el PMS |
| No puedo publicar la habitación | La ficha puede estar incompleta o bloqueada por mantenimiento |
| La publicación pide firma y no sale | Comprueba que el propietario tiene cartera conectada y acepta el código de 6 dígitos |
| Faltan noches en la venta | Reanuda el acuñado de la ventana: no se repiten las noches que ya existen |
