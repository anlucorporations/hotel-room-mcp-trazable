# Proceso de despliegue vertical por fases, pruebas y aprobación de integración

| | |
|---|---|
| **Documento** | Proceso de despliegue vertical v1.0 |
| **Fecha** | 2026-12-16 |
| **Proyecto** | `hotel-room-mcp-trazable` — Hotel Marina del Sol |
| **Commit base** | `53e1b8d` |
| **Destino** | GCP `plataforma-anlu-es` · `us-central1` · catálogo `plataforma-cicd` |
| **Referencias** | `Requisitos_para_Desplegar_Proyectos_v1.0.md` · `Plan_Adaptacion_Plataforma_AnluES_v1.0.md` · `Informe_Cumplimiento_Requisitos_AnluES_v1.0.md` · `../Viejo/RepoTecnico/Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md` |
| **Estado** | **Aprobado el 2026-12-16** por el responsable del proyecto, junto con la secuencia V0–V8. No se ha ejecutado ninguna fase todavía |
| **Clasificación** | Interna. No contiene secretos. |

---

## 1. Objetivo y decisión

El objetivo es **desplegar la plataforma en incrementos verticales** y disponer de un
procedimiento único, repetible y auditable para, en cada fase:

1. constatar que el incremento está construido y publicado como artefacto inmutable;
2. desplegarlo en un entorno real mediante el pipeline central;
3. probar el despliegue y el incremento completo de extremo a extremo;
4. verificar su integración con lo ya aprobado; y
5. **aprobar o rechazar su integración** antes de promoverlo y antes de abrir la siguiente fase.

**Decisión que se somete a aprobación:** ninguna fase se considera entregada por el hecho de
que su código esté fusionado, sus tests pasen en local o su imagen exista. Una fase solo está
integrada cuando el candidato inmutable ha sido desplegado, probado y aprobado según este
proceso. El plan `F0–F8` sigue siendo el **inventario de trabajo**; la ejecución se organiza en
fases verticales `V0–V8` (§10).

---

## 2. Principios rectores

| Principio | Implicación práctica |
|---|---|
| **Verticalidad** | Cada fase —salvo el habilitador V0— entrega una capacidad completa que cruza datos, contratos, servicios, interfaz y operación. No se admiten fases que sean solo «capa de datos», «solo backend» o «solo frontend» |
| **Entorno real** | La prueba de despliegue se hace sobre el servicio desplegado en staging mediante el pipeline central; no se acepta como evidencia una ejecución local ni un build distinto |
| **Evidencia antes que afirmación** | Un criterio de aceptación está cumplido cuando existe un resultado verificable (job, informe, consulta, log, captura) enlazado al criterio; no cuando alguien lo declara |
| **Inmutabilidad** | Se prueba y aprueba un commit y unos digests concretos. Cualquier cambio de código, imagen, secreto, configuración o contrato invalida el candidato y obliga a repetir las compuertas afectadas |
| **Verificación independiente** | Quien construye la fase no puede ser el único aprobador. La aprobación de integración exige al menos dos aprobadores independientes |
| **Reversibilidad** | Toda fase define de antemano su objetivo de rollback y se comprueba que es alcanzable antes de promoverla |
| **Seguridad y privacidad no negociables** | No se aceptan condiciones que dejen secretos expuestos, permisos excesivos, exposición no aprobada o datos personales fuera de la base legal aprobada |
| **Un solo tren de integración** | El desarrollo de fases puede solaparse, pero la integración en staging/producción es serial: una fase se cierra antes de abrir la siguiente en el tren |
| **Proporcionalidad** | Se aplican todas las pruebas exigibles; una prueba no aplicable se marca `N/A` con justificación y aprobación, nunca se omite en silencio |

---

## 3. Alcance y relación con el plan F0–F8

- **Aplica a** todas las fases verticales `V0–V8` (§10), incluidas las que solo habilitan
  plataforma. V0 es la única fase admitida sin capacidad funcional de producto, porque su
  incremento vertical es la cadena completa *commit → pipeline → imagen → catálogo → despliegue
  → healthcheck → ledger → rollback*.
- **No sustituye** los 94 requisitos normativos ni las prohibiciones de §9 del documento de
  requisitos. El proceso añade cómo se prueba y se aprueba cada fase; no relaja ningún
  requisito.
- **No autoriza** despliegues manuales, saltos de entorno, uso de `latest`, cambios de IAM,
  secretos o ingress fuera del catálogo central. Las excepciones solo existen en §13.
- **Relación con F0–F8:** las tareas `F*` se reagrupan por incremento entregable. Las
  dependencias de plataforma (decisiones, catálogo, SA, secretos, `PlatformGrant`, red) se
  cierran en V0 y siguen siendo condición de entrada de las fases funcionales que las usen.
- **Fuente de verdad de cumplimiento:** la matriz requisito → fase del plan se actualiza al
  cerrar cada fase vertical con las evidencias de este proceso.

---

## 4. Ciclo de vida de una fase

```text
BORRADOR ──C0──► LISTA ──C1──► CONSTRUIDA ──C2──► EN_STAGING
                                                   │
                                                   ▼
                                 C3 · C4 · C5 (verificación)
                                                   │
                                                   ▼
BORRADOR ◄──RECHAZADA────────────── C6 (aprobación de integración)
                                                   │
                                  APROBADA / CON CONDICIONES
                                                   │
                                                   ▼
                                        C7 (producción y cierre) ──► CERRADA
```

| Estado | Significado | Evidencia mínima para salir |
|---|---|---|
| `BORRADOR` | Se está definiendo el alcance | Brief de fase con criterios, matriz de pruebas, riesgos y rollback |
| `LISTA` | C0 superada; se puede construir | C0 firmada en el MR de la fase |
| `CONSTRUIDA` | C1 superada; existe candidato inmutable | Pipeline verde, 4 digests (o los del alcance), escaneos y artefactos |
| `EN_STAGING` | C2 superada; desplegado por pipeline central | Filas del ledger, revisions, health y URL de staging |
| `EN_VERIFICACION` | C3–C5 en curso | Informes de pruebas funcionales, integración, seguridad y NFR |
| `EN_APROBACION` | C6 en revisión | Paquete de evidencia completo y solicitud de aprobación |
| `APROBADA` / `CONDICIONES` | C6 resuelta | Acta de aprobación y condiciones con responsable y fecha |
| `CERRADA` | C7 superada y documentación al día | Verificación de producción (o excepción), release notes y matriz actualizada |
| `RECHAZADA` / `BLOQUEADA` | No puede integrarse en el estado actual | Defecto o bloqueo con responsable y plan de salida |

Una fase puede estar en desarrollo mientras otra se integra; **no puede haber dos fases
simultáneas en C6/C7 sobre el mismo entorno**. La fase anterior debe estar `CERRADA` antes de
que la siguiente entre en el tren de integración, salvo la excepción documentada de §13.

---

## 5. Roles y responsabilidades

Los roles se asignan nominalmente en el brief de cada fase; una misma persona puede cubrir más
de uno, pero **una aprobación no cuenta dos veces** y el autor no puede ser el único aprobador.

| Rol | Responsabilidad principal | Participa en |
|---|---|---|
| **Responsable de fase (Owner)** | Define alcance y criterios; conduce la fase; prepara el paquete de evidencia; responde por el resultado | C0–C7 |
| **Integrador técnico (Tech Lead)** | Coherencia técnica entre servicios, contratos y datos; revisa diseño, migraciones, riesgos e integración | C0, C1, C4, C6, C7 |
| **Verificación / QA** | Diseña y ejecuta las pruebas independientes contra staging; clasifica defectos; confirma criterios | C0, C3–C6 |
| **Plataforma / SRE** | Catálogo, identidades, secretos, red, pipeline central, despliegue, ledger, health y operación | C0, C2, C5–C7 |
| **Seguridad** | Secretos, IAM, exposición, claves, análisis de vulnerabilidades y revisión de cambios sensibles | C0, C5, C6 |
| **Producto / negocio** | Valida que el incremento satisface el criterio funcional y prioriza defectos | C0, C3, C6, C7 |
| **DPO / Legal** | Valida base legal, residencia y tratamiento de datos personales cuando aplique | C0, C5, C6 |
| **Release Manager** | Autoriza la promoción, custodia el candidato y las notas de versión, y coordina el tren | C6, C7 |

**Reglas de independencia:**

- C6 requiere al menos **dos aprobaciones independientes**; el Owner no puede ser único
  aprobador.
- Cambios de secretos, IAM, ingress/exposición, claves de firma o datos personales requieren
  aprobación explícita de Seguridad y, si procede, de DPO/Legal; no son opcionales ni delegables
  al Owner.
- Las aprobaciones se registran en GitLab (MR y entorno protegido) y en el acta de §9; una
  aprobación por chat o correo **no es válida**.

---

## 6. Compuertas de fase (C0–C7)

Cada compuerta es bloqueante. La tabla resume el criterio; la lista operativa está en la
`Plantilla_Fase_Vertical.md`.

| Compuerta | Cuándo | Criterios de salida | Evidencia mínima | Aprueba | Bloquea |
|---|---|---|---|---|---|
| **C0 · Preparación** | Antes de construir | Brief aprobado: alcance dentro/fuera, criterios de aceptación con ID, matriz de pruebas, servicios afectados, migraciones, secretos/catálogo/IAM necesarios, rollback, riesgos y dependencias. Sin decisiones bloqueantes pendientes | `fase.md` + MR de fase con revisión | Owner, Integrador, QA; Producto si hay alcance funcional | Todo el trabajo de la fase |
| **C1 · Construcción y artefacto** | Sobre el commit candidato | Pipeline verde entero; dependencias fijadas; imágenes `linux/amd64` publicadas por digest; escaneo sin críticos; sin secretos; guardianes documentales; preflight de catálogo; digest, SBOM y artefactos de test | URLs de jobs, digests, informes, cobertura, SBOM, resultados de escaneo | Automatización + Integrador (revisa desviaciones) | C2 |
| **C2 · Despliegue en staging** | Tras C1 | Pipeline central desplegó el candidato exacto; todos los servicios del alcance con health 2xx; fila en Deployment Ledger; labels, SA y versiones de secretos correctas; ingress y exposición conformes; revisión anterior y rollback target registrados | Salida de health, consulta/exportación del ledger, revisiones, URL de staging | Plataforma | C3–C7 |
| **C3 · Verificación funcional** | Tras C2 | Todos los criterios de aceptación con su prueba ejecutada; regresión de fases anteriores en verde; sin defectos S1/S2 abiertos; E2E sobre el servicio desplegado | Informes de pruebas con IDs, trazas/artefactos, clasificación de defectos | QA + Producto | C6 |
| **C4 · Verificación de integración** | Tras C3 | Interfaces entre componentes verificadas; eventos/colas y cadena reconciliados; migraciones y datos íntegros; idempotencia; reintentos y fallos controlados; contracts/ABI sin deriva | Informes de integración/E2E, consultas de reconciliación, métricas de cola, ABI | Integrador + QA | C6 |
| **C5 · Seguridad y no funcionales** | Tras C3 | Escaneos sin críticos; autorización/IDOR revisada; secretos fuera de bundle/imagen; a11y, rendimiento, resiliencia, observabilidad y backup/restore aplicables en verde; cada `N/A` justificado | Informe de seguridad, resultados de escaneo, pruebas de carga/resiliencia, alertas y logs | Seguridad, Plataforma, QA; DPO si aplica | C6 |
| **C6 · Aprobación de integración** | Tras C3–C5 | Paquete completo; todas las compuertas obligatorias verdes; defectos y riesgos residuales aceptados; condiciones con responsable y fecha; acta firmada y al menos dos aprobadores independientes | `aprobacion.md` + MR aprobado + enlace al ledger | Owner, Integrador, QA y especialistas obligatorios | C7 y fase siguiente |
| **C7 · Producción y cierre** | Tras C6 | Aprobación de entorno protegido; pipeline central con el **mismo digest**; health y smoke de producción; fila del ledger; ventana de observación; rollback target vigente; release notes; documentación, matriz de requisitos y manuales actualizados; fase cerrada | Ledger de producción, health/smoke, URL, revisiones, notas de versión, diffs documentales | Release Manager, Producto y Plataforma; entorno protegido | Cierre y siguiente fase |

**Notas de aplicación:**

- C1–C2 y las pruebas automatizadas de C3–C5 se ejecutan como jobs del pipeline; las compuertas
  manuales (C0, C6, C7) dejan acta y aprobación en GitLab.
- Una compuerta no puede darse por superada «a la espera de» un resultado. Si falta una
  evidencia, la fase permanece `EN_VERIFICACION` o `BLOQUEADA`.
- La promoción a producción **no reconstruye**: usa el mismo commit y los mismos digests
  aprobados en C1. Si hay que reconstruir, se obtiene un candidato nuevo y se repiten C1–C6.
- Las fases habilitadoras que no aportan capacidad de producto pueden cerrarse sin promoción a
  producción solo mediante excepción expresa de C7 (§13), con fecha y responsable.

---

## 7. Proceso de prueba por fase

### 7.1 Matriz mínima de pruebas

La matriz del brief de fase debe cubrir los tipos aplicables y marcar `N/A` con motivo cuando no
corresponda. Los resultados se incorporan al paquete de evidencia.

| Tipo de prueba | Qué demuestra | Compuerta | Evidencia |
|---|---|---|---|
| **Unitaria / componente** | Lógica de negocio y reglas modificadas | C1 | Informe y cobertura; sin caída de cobertura en módulos tocados (objetivo ≥ 80 %) |
| **Contratos / ABI** | Contratos y interfaces no se rompen; ABI esperada | C1, C4 | `forge test`, ABI y verificación de compatibilidad |
| **Integración** | Servicios, BD, cola, cadena y correo se entienden | C1, C4 | Tests de integración y trazas |
| **E2E funcional** | El recorrido de la capacidad funciona en staging desplegado | C3 | Resultado de Playwright/E2E y evidencia por criterio |
| **Regresión** | Lo aprobado en fases anteriores sigue funcionando | C3 | Smoke/E2E de regresión y comparativa |
| **Wallet / cadena** | Conexión de cartera, firmas, transacciones y eventos | C3, C4 | E2E con cartera, hashes de transacción y eventos indexados |
| **Datos / migración** | Esquema y datos íntegros; migración reversible o restaurando backup | C4 | Migración ejecutada, reconciliación y plan de reversión |
| **Seguridad** | Sin secretos expuestos, autorización correcta, imagen limpia | C5 | Escaneos, revisión de IAM/exposición/bundle, pruebas de autorización |
| **Resiliencia** | Reinicio, escalado, dependencia caída, timeout de arranque | C5 | Pruebas de reinicio/scale, inyección de fallo y recuperación |
| **Observabilidad** | Logs JSON con correlación, métricas y alertas verificadas | C5 | Muestras de log, paneles y prueba de alerta |
| **Accesibilidad** | Rutas públicas nuevas conformes WCAG AA | C5 | Informe axe/E2E y correcciones |
| **Rendimiento / carga** | SLO de latencia/errores para el flujo público o de recepción | C5 | Resultado de carga y comparativa con la línea base |
| **Backup / restore** | Datos nuevos o críticos recuperables | C5, C7 | Evidencia de copia, restauración y RPO/RTO |
| **Documentación / runbook** | Operación, rollback y ayuda actualizados | C7 | Diffs de docs, manuales regenerados y runbook |

### 7.2 Reglas de diseño y ejecución

1. **Trazabilidad obligatoria:** cada criterio de aceptación tiene un ID (`AC-Vn-xx`) y al menos
   una prueba ejecutable asociada. La matriz criterio → prueba → resultado → evidencia es parte
   obligatoria del paquete.
2. **Pruebas independientes del build local:** C3–C5 se ejecutan contra la URL de staging y los
   digests de C1. «Pasa en mi máquina» no es evidencia.
3. **Datos de prueba:** solo datos sintéticos o de staging. No se usan datos personales reales de
   producción. Los contratos de staging usan direcciones/registro propios y aislados.
4. **Determinismo:** un test inestable cuenta como fallido hasta que se corrige o se pone en
   cuarentena con aprobación de QA y fecha de salida; no se oculta con reintentos.
5. **Automatización primero:** las pruebas automatizables se ejecutan en CI y dejan artefacto.
   Las pruebas manuales exigen guion, ejecutor, fecha y evidencia; su necesidad se justifica.
6. **Evidencia sin secretos:** no se adjuntan tokens, contraseñas, claves, cookies ni datos
   personales. Se enlazan logs/artefactos del pipeline con acceso controlado.
7. **Cierre de datos:** al terminar la fase se documenta si staging se resetea, se conserva o se
   migra; no se deja estado oculto que afecte a la fase siguiente.

### 7.3 Severidad y criterios de salida

| Severidad | Definición | Efecto en C6 |
|---|---|---|
| **S1 · Crítica** | Pérdida o corrupción de fondos/datos, brecha de seguridad, indisponibilidad total, cargo incorrecto | Bloquea siempre |
| **S2 · Alta** | Flujo principal bloqueado o sin workaround, fallo de autorización, exposición indebida | Bloquea siempre |
| **S3 · Media** | Flujo secundario afectado con workaround documentado | No bloquea si Producto lo acepta y existe plan con fecha; Seguridad/Datos pueden bloquear |
| **S4 · Baja** | Cosmético o menor, sin impacto operativo | Se registra en backlog, no bloquea |

**Criterios de salida de pruebas:** 100 % de los criterios de aceptación de la fase ejecutados y
en verde; cero S1/S2 abiertos; S3 aceptados explícitamente con responsable y fecha; suite de
regresión de fases aprobadas en verde; toda desviación justificada y aprobada.

### 7.4 Entorno de staging

- Misma topología y mismo mecanismo de despliegue que producción (pipeline central, catálogo,
  SA propias, ingress interno, secretos versionados).
- Diferencias permitidas y documentadas: escalado (`min=0` permitido), dominio, tamaño,
  proveedor de correo de pruebas y datos sintéticos.
- La base de datos, Redis y los contratos de staging están aislados de producción; el uso del
  Anvil global se limita a las direcciones de contrato de staging y se registra por release.
- El servicio debe estar sano antes de iniciar C3 y no puede cambiar de versión durante la
  verificación. Si cambia, se vuelve a C2.

---

## 8. Aprobación de integración

### 8.1 Qué se aprueba

Se aprueba **un candidato inmutable** (commit SHA y digests de imagen), con un alcance concreto
descrito por sus criterios de aceptación, para incorporarse a la plataforma y, si aplica,
promoverse a producción. No se aprueba una rama, una intención ni un entorno mutable.

### 8.2 Mecanismo

1. El Owner publica el paquete de evidencia y solicita C6 por el MR de fase.
2. Los aprobadores verifican al menos: compuertas C0–C5, criterios de aceptación, defectos,
   riesgos, condiciones, digests y enlaces al ledger.
3. Se registran las aprobaciones en GitLab (MR con al menos dos aprobadores independientes) y se
   cumplimenta `aprobacion.md` con decisión, firmas, fecha y alcance del candidato.
4. La promoción a producción se autoriza en el **entorno protegido** por Release Manager,
   Producto y Plataforma, y ejecuta el pipeline central.
5. El acta y su enlace se incorporan al paquete de la fase y a la trazabilidad de requisitos.

### 8.3 Decisiones admitidas

| Decisión | Cuándo | Efecto |
|---|---|---|
| **APROBADA** | Todas las compuertas y aprobadores obligatorios en verde, sin condiciones | Habilita C7 y la siguiente fase |
| **APROBADA CON CONDICIONES** | Solo con acciones **no bloqueantes** (S3/S4, mejoras recomendadas) con responsable y fecha | Habilita C7 si las condiciones no afectan a la aceptación; se siguen hasta su cierre |
| **RECHAZADA** | Falla una compuerta, falta evidencia obligatoria, hay S1/S2 o un bloqueo de seguridad/datos | Vuelve a `BORRADOR`/`EN_VERIFICACION` con defectos asignados |
| **BLOQUEADA** | Dependencia externa o decisión pendiente (plataforma, legal, proveedor) | Se registra el bloqueo, su responsable y la condición de salida |

No se admite una aprobación condicional que consista en «completar la evidencia después» ni en
aplazar un requisito bloqueante. Las condiciones son seguimiento, no excepciones.

### 8.4 Validez e invalidación

La aprobación vale para el commit y los digests indicados. **Se invalida** y exige nueva
evaluación —total o de las compuertas afectadas— cualquier cambio posterior en:

- código fuente o dependencias de la fase;
- imagen publicada (nuevo digest);
- catálogo, SA, ingress, labels o configuración de runtime;
- secretos o versiones de secretos usados;
- direcciones de contrato, bloques de despliegue o datos de migración;
- alcance o criterios de aceptación.

Un cambio documental sin efecto en runtime puede aprobarse con verificación explícita del diff;
queda registrado como enmienda y no cambia la validez del candidato.

### 8.5 Conflictos, quórum y escalado

- El Owner puede preparar y pedir la aprobación, pero no firmar en solitario.
- Si una persona cubre varios roles, su firma cuenta una vez; se busca un aprobador
  independiente adicional (Plataforma, QA u otro proyecto).
- Las compuertas obligatorias para seguridad, datos o plataforma no se sustituyen por la firma
  del Owner.
- Una fase estancada más de dos días laborables en C6 sin decisión se escala al responsable del
  proyecto y a Plataforma; la ausencia de respuesta no equivale a aprobación.

### 8.6 Tren de integración

- Orden propuesto en §10; el orden puede cambiar solo con aprobación del responsable y
  manteniendo las dependencias.
- Se integra una fase cada vez. Los servicios de una fase se promueven como conjunto con el
  mismo commit; si un servicio falla, se revierte el conjunto al estado aprobado anterior.
- Antes de C2 de una fase nueva se ejecuta el smoke de regresión de las fases cerradas.
- El fallo de una fase no se arregla con un parche urgente fuera de proceso; se corrige con nueva
  iteración del candidato o se revierte.

---

## 9. Paquete de evidencia y trazabilidad

Cada fase tiene una carpeta propia:

```text
ANLUesGCP/evidencias/<Vn-slug>/
  fase.md              # brief, alcance, criterios y matriz de pruebas
  gates.md             # checklist C0–C7 con estado y enlaces
  aprobacion.md        # acta de decisión y firmas
  fase.json            # resumen legible por máquina
  pruebas/             # informes y artefactos por compuerta
  despliegue/          # pipeline, digests, ledger, health, revisiones
```

Reglas del paquete:

- No contiene secretos ni datos personales. Los logs con información sensible se referencian por
  enlace y no se copian.
- Cada enlace apunta a un artefacto del pipeline o a un documento versionado; las capturas sin
  trazabilidad no sustituyen resultados.
- El paquete de una fase cerrada es inmutable; las correcciones se registran como nueva versión
  con fecha y motivo.
- Campos mínimos de `fase.json`: `id`, `titulo`, `estado`, `commit_sha`, `rama`,
  `pipeline_ids`, `imagenes` (`servicio`, `digest`), `ledger_ids`, `pruebas` (resumen por tipo),
  `defectos_abiertos`, `condiciones`, `aprobadores`, `decision`, `fecha_aprobacion`,
  `requisitos_cubiertos`, `release_tag`.

La plantilla operativa es
[`plantillas/Plantilla_Fase_Vertical.md`](./plantillas/Plantilla_Fase_Vertical.md).

---

## 10. Secuencia propuesta de fases verticales

La secuencia es una propuesta que se confirma en la aprobación de este proceso. Cada fase
**termina en `CERRADA`** (con promoción a producción o con la excepción expresa de §13) antes de
que la siguiente entre en C6.

| Fase | Incremento vertical | Criterios de aceptación rectores | Depende de |
|---|---|---|---|
| **V0 · Fundación desplegable** | Cadena de despliegue completa: catálogo, identidades, secretos, pipeline central, 4 servicios con `/health`, ledger y rollback en staging, y despliegue de los contratos de staging con su registro de direcciones/bloques. Sin capacidad de producto | 4 servicios desplegados desde el mismo commit por pipeline central, por digest, health 2xx, filas del ledger, rollback probado; contratos `HotelNights`, `HotelOperations` y `NightAuction` desplegados y registrados; cero secretos; sin despliegues manuales | Decisiones D-01…D-14, catálogo, SA, red y `PlatformGrant` |
| **V1 · Catálogo público y lectura** | Lectura del catálogo y fichas desde los contratos registrados en V0, proxy RPC same-origin y medio aprobado | Catálogo carga desde datos/contratos; API key nunca en el bundle; listado y detalle de noches correctos; sin compra todavía; a11y de rutas públicas | V0 |
| **V2 · Compra primaria de una noche** | Conexión de cartera, compra, acuñación, indexación de eventos, «Mis noches» y aviso por correo | Compra extremo a extremo; NFT y evento indexado; idempotencia y manejo de fallos; correo enviado; sin doble acuñación; flujo de cartera en escritorio y móvil | V1 |
| **V3 · Reventa y subastas** | Listar reventa, compra secundaria con royalties, creación, puja y liquidación de subastas, avisos | Royalties aplicados; propiedad y saldos correctos; ciclo de subasta completo; reintentos de eventos y notificaciones; reconciliación | V2 |
| **V4 · Recepción y estancia** | Autenticación de back-office con MFA/TOTP, check-in con QR/JWS, check-out, cargos y estado de habitación; panel de recepción | Emisión y canje de QR/JWS válidos y no reutilizables; check-in/check-out sin estados inconsistentes; cargos correctos; permisos por rol | V2 |
| **V5 · Administración, contenidos y medios** | Publicación de días/noches, acuñación administrativa, contenidos y medios en almacenamiento compartido, finanzas, roles, pausa y caducadas | Publicar y mintear sin escritura local; medios servidos desde el bucket aprobado; permisos mínimos; fondos/roles/pausa verificados; operación auditada | V2, V4 |
| **V6 · Suites operativas** | Mantenimiento, ama de llaves, terminal con PIN, incidencias, daños y reclamaciones | Flujos de operación completos y auditados; autorización por rol; firmas y cargos conciliados; notificaciones | V4 |
| **V7 · Asistente IA y MCP** | Asistente web y MCP con herramientas, conocimiento y contexto de contratos; Vertex AI con ADC | Respuestas correctas y acotadas; permisos y cuotas; datos personales protegidos; degradación controlada si el proveedor falla | V1, V2 |
| **V8 · Producción plena y cierre** | Cierre de la operación productiva: SLO, DR, alertas, hypercare y desmantelamiento del legado | Restore probado; alertas entregadas de verdad; 2 semanas de hypercare; 94/94 requisitos con evidencia; legado sin tráfico ni credenciales | V0–V7 |

**Reglas de secuencia:**

- V0 incluye las tareas F0–F2 y F4, la base de runtime de F3 y el despliegue/registro de
  contratos de staging (F5-T2), ampliado por P-10 para que worker y mcp puedan arrancar con
  `CONTRACT_ADDRESS` válido. V8 agrupa F7 y F8. Las fases
  funcionales consumen el trabajo de F3/F5/F6 según su alcance.
- Las fases V1–V7 se promueven a producción cuando se aprueba C6/C7 y se cumple la condición de
  producción vigente; si una fase aún no debe mostrarse al público, se despliega con la
  capacidad desactivada por defecto y se activa en una fase posterior con nueva aprobación.
- V4 y V5 pueden desarrollarse en paralelo, pero se integran de forma serial. V7 no se integra
  antes de que los contratos y la lectura estén estables.
- La secuencia puede repriorizarse; no pueden omitirse las dependencias ni la aprobación.

---

## 11. Automatización objetivo y verificación del pipeline

El proceso exige que las compuertas automatizables lo estén cuando se ejecute V0. La
implementación concreta corresponde a F4 y debe cubrir como mínimo:

| Job / etapa | Compuerta | Contenido mínimo | Artefacto |
|---|---|---|---|
| `validate` | C1 | lint, typecheck, tests unitarios/integración, `forge test`, guardianes documentales, escaneo de secretos y dependencias, preflight de manifiesto | Informes, cobertura, resultados de escaneo |
| `build` | C1 | 4 imágenes `linux/amd64` con `--build-arg APP=<app>`, push por digest a `microservices-repo`, SBOM y escaneo de imagen | Digests, SBOM, resultados |
| `deploy:staging` | C2 | Trigger del pipeline central; sin credenciales de despliegue en el pipeline de aplicación | IDs del pipeline central, revisions y ledger |
| `verify:staging` | C3–C5 | Health, smoke, E2E, pruebas de integración y reconciliación; comprobación de la fila del ledger y del digest desplegado | Informes y evidencias |
| `approve:staging` | C6 | Aprobación manual con MR y firmas; no avanza sin las dos aprobaciones independientes | Acta y registro de aprobación |
| `deploy:production` | C7 | Entorno protegido + pipeline central con el mismo digest; verificación de health y smoke | Ledger, URL, revisiones, health |
| `verify:production` | C7 | Smoke, monitorización de la ventana y comprobación de rollback target | Evidencia de producción y cierre |

Requisitos del pipeline que este proceso hace bloqueantes:

- el pipeline de aplicación **solo construye, publica y dispara**; no tiene permisos de
  despliegue sobre Cloud Run, la VM de estado ni IAM;
- ninguna imagen se despliega por tag mutable; se usa el digest aprobado, sin `latest`;
- ningún job imprime secretos y el pipeline no usa claves JSON de larga duración (WIF);
- la fila del Deployment Ledger es requisito para C2 y C7; sin fila no hay aprobación;
- los artefactos de test, cobertura, escaneo, SBOM y health se conservan según la política de
  retención.

---

## 12. Integración con el catálogo y el Deployment Ledger

- Cada fase identifica los servicios del catálogo que despliega y las versiones de secretos
  fijadas. Un cambio de SA, target, secreto o ingress durante la fase exige MR al catálogo y
  reevaluación.
- La evidencia de despliegue incluye la fila del ledger con proyecto, servicio, `target_platform`,
  imagen/digest, commit, `commit_count`, rama, pipeline, job, revisión, revisión anterior,
  `health_result`, estado, aprobadores y `platform_grant_id` cuando aplique.
- El ledger se consulta y se enlaza; no se copian campos con secretos.
- La aprobación C6 no sustituye el registro central: el pipeline central y el adaptador de la
  plataforma siguen siendo la fuente de verdad del despliegue.

---

## 13. Excepciones, break-glass y aceptación de riesgos

- **No hay excepciones** para secretos expuestos, permisos excesivos, exposición no aprobada,
  datos personales sin base legal o ausencia de evidencia de una compuerta bloqueante.
- **Break-glass** solo puede usarlo Plataforma con procedimiento auditado, ticket y aprobación
  posterior. No cuenta como cumplimiento ordinario del proceso y exige postmortem y repetición
  de las compuertas afectadas.
- **Aceptación de riesgo:** solo para riesgos residuales no bloqueantes, con responsable
  accountable, fecha de caducidad y revisión; no puede aceptar incumplimientos de los requisitos
  normativos.
- **Fases sin promoción a producción:** V0 y, si se aprueba, una fase funcional que deba quedar
  desactivada pueden cerrarse con excepción de C7 documentada, con fecha y responsable. La
  excepción no exime de C1–C6 ni de mantener el rollback.
- Toda excepción se registra en el paquete de la fase y se reporta en la revisión del proceso.

---

## 14. Gobierno, métricas y mejora

- **Revisión de integración:** se convoca bajo demanda al completar C6, con Owner, Integrador,
  QA, Plataforma y especialistas obligatorios. Las decisiones se cierran en un plazo objetivo de
  dos días laborables tras un paquete completo.
- **Responsable del proceso:** el responsable del proyecto, con Plataforma como co-custodio.
  Los cambios al proceso se aprueban por MR y se versionan.
- **Métricas por fase** (para revisar tras V1 y al cierre): tiempo entre C0 y C6, porcentaje de
  compuertas superadas a la primera, defectos escapados a producción, tasa de rollback,
  porcentaje de pruebas automatizadas, tiempo medio de aprobación y completitud del paquete de
  evidencia.
- **Revisión de lecciones aprendidas** al cerrar cada fase: defectos, causa raíz, cambios en la
  matriz de pruebas o en las compuertas. El proceso se ajusta con evidencia, no por conveniencia.

---

## 15. Definición de terminado de una fase vertical

Una fase está terminada cuando:

- [ ] C0 aprobada y brief con criterios, matriz de pruebas, riesgos y rollback.
- [ ] C1 superada con candidato inmutable y digests publicados.
- [ ] C2 superada en staging por el pipeline central, con health y fila del ledger.
- [ ] C3, C4 y C5 superadas con evidencia enlazada; sin S1/S2 abiertos; `N/A` justificados.
- [ ] C6 aprobada con al menos dos aprobadores independientes y acta firmada.
- [ ] C7 superada en producción con el mismo digest, health/smoke, ledger y rollback target; o
      excepción documentada.
- [ ] Ventana de observación sin incidentes S1/S2 y alertas verificadas cuando aplique.
- [ ] Notas de versión/changelog y etiqueta de release si corresponde.
- [ ] El paquete de evidencia está completo, sin secretos y archivado en
      `ANLUesGCP/evidencias/<Vn-slug>/`.
- [ ] La matriz requisito → fase, el estado del proyecto, los manuales y el runbook están
      actualizados.
- [ ] La fase está en estado `CERRADA` y la siguiente queda desbloqueada.

---

**Fin del documento.**
