# Decisiones de plataforma Anlu ES

| | |
|---|---|
| **Documento** | Decisiones de plataforma v1.0 |
| **Fecha de resolución** | 2026-12-16 |
| **Proyecto** | `hotel-room-mcp-trazable` — Hotel Marina del Sol |
| **Resuelto por** | Responsable del proyecto |
| **Referencias** | `Plan_Adaptacion_Plataforma_AnluES_v1.0.md` · `Proceso_Despliegue_Vertical_AnluES_v1.0.md` · `../Viejo/RepoTecnico/Propuesta_Despliegue_Infraestructura_Global_AnluES_v1.0.md` |
| **Estado** | Decisiones registradas. Algunas condicionan la viabilidad de producción o requieren confirmación de plataforma/Legal |
| **Clasificación** | Interna. No contiene secretos. |

---

## 1. Objetivo

Registrar las decisiones D-01…D-14 que bloqueaban el arranque de la adaptación a la
infraestructura global Anlu ES y dejar constancia de sus consecuencias operativas. Las
decisiones se resolvieron una a una el 2026-12-16; D-04 ya estaba aprobada previamente.

---

## 2. Decisiones

| ID | Decisión | Respuesta adoptada | Consecuencia / condición |
|---|---|---|---|
| **D-01** | Disponibilidad del nodo de estado | **No autorizar 24×7** | No se puede aprobar producción con la infraestructura actual. El alcance queda limitado a staging/desarrollo dentro del horario de `vm-stateful-es`. Debe revisarse antes de cualquier solicitud de producción |
| **D-02** | Región y datos personales | **Solicitar excepción de región UE** | La región `us-central1` no se considera aprobada para datos personales de huéspedes. Se solicita a la plataforma una excepción/región UE; la decisión de región y la base legal quedan pendientes de esa respuesta |
| **D-03** | Ruta de despliegue | **Híbrida: Cloud Run + `PlatformGrant` vm-compose** | Servicios stateless por Cloud Run y pipeline central; PostgreSQL, Redis y acceso al Anvil global mediante `PlatformGrant`/adaptador de plataforma |
| **D-04** | Anvil a usar | **Anvil global de la plataforma** (`evm-anvil`, chainId 31337) | Ya estaba aprobada. No se crea ni se reinicia una instancia propia; el estado y los backups de la cadena son responsabilidad de la plataforma |
| **D-05** | Redis | **Contenedor `hotel-redis` en la VM de estado** | Incluido en el `PlatformGrant`; contraseña, persistencia AOF/RDB y healthcheck |
| **D-06** | Medios subidos por admin | **Bucket GCS `hotel-media` con IAM mínimo** | Se elimina la escritura local en runtime; SA con permisos solo sobre el bucket |
| **D-07** | Exposición pública de la web | **No exponer públicamente por ahora** | Resuelta por el criterio de no generar coste. No se contrata HTTPS LB ni Cloud Armor ni certificado; la tienda queda accesible solo en staging/red privada. Cualquier exposición futura requiere nueva decisión |
| **D-08** | Backups y RPO | **Dumps + snapshots verificados (RPO ~24 h)** | Se prueba la restauración; para producción se acepta un RPO de ~24 h salvo que se revise. El estado del Anvil global se coordina con la plataforma |
| **D-09** | Proveedor del asistente IA | **Proveedor externo con API key en Secret Manager** | El proveedor y su presupuesto se definen al configurar el secreto; la clave no se expone al cliente y no se reutilizan claves anteriores |
| **D-10** | SMTP | **Deshabilitar el correo saliente por ahora** | No habrá correos de confirmación, avisos ni alertas por email. Las pruebas que dependan de correo usan doble local o quedan fuera de alcance; para producción se necesitará SMTP o un canal alternativo |
| **D-11** | Dominio y staging | **Sin dominio propio por ahora; staging por URL interna/IAP** | Coherente con D-07. No se compra dominio ni certificado; no hay exposición pública hasta nueva decisión |
| **D-12** | Administración de contratos | **EOA en Secret Manager con acceso restringido y rotación** | Se acepta el riesgo de rol único. Se exige custodia, rotación documentada y registro de cada uso; revisar si se migra a multisig antes de producción |
| **D-13** | Versionado | **Semver con tags `vX.Y.Z` y `version_source: git_tag`** | Cada release tendrá tag protegido; la versión y el commit se registran en el ledger |
| **D-14** | Limpieza total y reescritura de historial | **Limpieza total: purgar el historial y sanear el árbol activo** | Se rotan todas las credenciales, se retira el archivo del índice, se reescribe el historial en todos los remotos y se verifica con `gitleaks`; requiere ventana coordinada. Bloquea el onboarding hasta completarse |

---

## 3. Consecuencias sobre la viabilidad

### 3.1 Producción

La combinación de decisiones deja **la producción no aprobada** en el estado actual:

- **D-01** impide garantizar disponibilidad 24×7 del nodo de estado.
- **D-02** mantiene pendiente la región y la base legal para datos personales.
- **D-07** y **D-11** descartan la exposición pública de la tienda.
- **D-10** deja sin correo saliente ni alertas por email.

Por tanto, el alcance inmediato es **staging y operación interna** sujeta al horario de la VM de
estado. El proceso de fases verticales puede ejecutarse en V0 y en las fases que no requieran
producción pública; cualquier avance a producción requiere revisar y resolver estas condiciones.

### 3.2 Decisiones que hay que revisar antes de producción

| Decisión | Motivo de revisión |
|---|---|
| D-01 | Sin 24×7 no hay operación hotelera fuera de horario |
| D-02 | La región UE y la base legal deben confirmarse con plataforma/Legal |
| D-07 | Sin exposición pública no hay tienda para huéspedes |
| D-10 | Sin SMTP no hay confirmaciones ni alertas por correo; se necesita proveedor o canal alternativo |

### 3.3 Decisiones con riesgo aceptado

- **D-12:** administración con EOA. Riesgo de rol único aceptado; se compensa con acceso
  restringido, custodia, rotación y registro de operaciones.
- **D-08:** RPO de ~24 h. Aceptado para el alcance actual; debe reevaluarse para producción.

### 3.4 Arquitectura confirmada

- Cloud Run para los cuatro servicios stateless, por pipeline central.
- PostgreSQL, Redis y acceso al Anvil global (`evm-anvil`, chainId 31337) mediante
  `PlatformGrant`/adaptador de plataforma.
- Medios en GCS `hotel-media`; sin estado local en contenedores.
- Versiones semver con tags y digest de imagen.

---

## 4. Acciones siguientes

1. **D-02:** abrir la solicitud de excepción de región UE a la plataforma y recabar el visto
   bueno legal/DPIA.
2. **D-14:** planificar la ventana de rotación de credenciales y reescritura del historial de
   Git; verificar con `gitleaks` histórico y coordinar a los colaboradores.
3. **D-09:** definir proveedor, tarifa y alcance del asistente; crear el secreto en Secret
   Manager cuando se apruebe.
4. **D-10:** decidir si se habilita un SMTP aprobado o un canal alternativo para alertas antes
   de producción.
5. **D-07/D-11:** mantener staging interno; si el cliente pide apertura pública, volver a
   decidir exposición y dominio.
6. **D-01:** si se pretende producción, volver a solicitar 24×7 o un nodo de estado dedicado.
7. **F0 restante:** nombrar responsables RACI, abrir tickets/MR a la plataforma y cerrar el
   alcance de V0 con el proceso de fases verticales.
8. **D-12:** documentar el procedimiento de custodia, rotación y uso de la EOA.

---

## 5. Vigencia y cambios

Estas decisiones se registraron el 2026-12-16. Un cambio de cualquiera de ellas se documenta en
una nueva versión de este archivo, con fecha, motivo y responsable, y se reevalúa la viabilidad
de las fases afectadas. Las decisiones D-01, D-02, D-07 y D-10 son condiciones de producción y
no deben darse por superadas sin una nueva resolución expresa.

---

## 6. Decisiones derivadas

Decisiones abiertas a partir de las anteriores. Se resuelven y registran una a una.

| ID | Decisión | Respuesta | Fecha |
|---|---|---|---|
| **P-01** | Aprobación del proceso de despliegue vertical y de la secuencia V0–V8 | **Aprobado tal cual** | 2026-12-16 |
| **P-02** | Responsables RACI y responsable del proceso | **Asignación mínima por defecto**: el responsable del proyecto es custodio/coordinador; Plataforma/SRE es co-custodio; cada fase nombra Owner, QA, Seguridad y Producto en su brief antes de C0 | 2026-12-17 |
| **P-03** | Autorización de trabajo en `us-central1` con datos sintéticos mientras se tramita la excepción UE | **Sí, solo staging con datos sintéticos y sin datos personales reales**, dentro del horario de la VM de estado. Producción sigue bloqueada | 2026-12-17 |
| **P-04** | Proveedor y presupuesto del asistente IA (D-09) | **Gateway OpenCode de la plataforma** (`ASSISTANT_PROVIDER=opencode`), `LLM_GATEWAY_API_KEY` en Secret Manager, techo de 5 USD/mes | 2026-12-17 |
| **P-04b** | Modo de presupuesto del asistente | **`hard`**: el asistente se corta al agotar el techo; la navegación manual sigue disponible | 2026-12-17 |
| **P-05** | Canal alternativo para correo/alertas (D-10) | **Ninguno por ahora**: operar sin correo; avisos y alertas solo en panel interno/logs de la plataforma | 2026-12-17 |
| **P-06** | Ventana y coordinación para la purga del historial (D-14) | **Ventana inmediata el 2026-12-18**, coordinada por el responsable del proyecto, con respaldo, rotación de credenciales, purga en todos los remotos y verificación con `gitleaks` | 2026-12-17 |
| **P-07** | Alcance y orden de arranque de V0 | **V0 estricto según el proceso**: cerrar D-14, solicitar catálogo/SA/secretos/`PlatformGrant`, pipeline central y 4 servicios con `/health`, ledger y rollback en staging. V1 se abre al cerrar V0 | 2026-12-17 |
| **P-08** | Modelo de entorno staging vs producción en el catálogo central | Pendiente de respuesta de Plataforma (sufijo de servicio o campo `environment`) | — |
| **P-09** | Arranque de worker/monitor con correo deshabilitado (D-10) | **Implementado**: `EMAIL_ENABLED=false` permite arrancar sin SMTP; por defecto `true` mantiene la validación fail-fast. Catálogo central actualizado con `EMAIL_ENABLED=false` | 2026-12-17 |
| **P-10** | Contratos de staging necesarios para el arranque de worker/mcp en V0 | **Ampliar V0**: desplegar `HotelNights`, `HotelOperations` y `NightAuction` en el Anvil global de staging y registrar direcciones/bloques. El catálogo público y las compras siguen en V1 | 2026-12-17 |

### 6.1 Consecuencias de las decisiones derivadas

- El trabajo inmediato de V0 se hace en staging sobre `us-central1` con datos sintéticos y dentro
  del horario de la VM de estado; no se usan datos personales reales ni se abre producción.
- El asistente usará el gateway OpenCode con techo de 5 USD/mes y modo `hard`. No se necesita
  aprovisionar Vertex AI para esta decisión.
- Se opera sin correo saliente ni alertas por email; el monitor deberá limitarse a logs/panel o
  a un canal alternativo que se decida más adelante.
- Con `EMAIL_ENABLED=false`, el worker no inicia el consumidor ni la reconciliación SMTP y el
  monitor usa `DisabledAlerter`; las notificaciones y alertas no se entregan. Antes de una
  producción con correo habrá que activar SMTP y volver a habilitar el consumidor.
- La purga del historial del 2026-12-18 es un bloqueo de arranque: hasta completarla no se
  considera cerrada la seguridad de F1 ni se abre V0.
- El orden de V0 no incluye la lectura del catálogo; V1 no se abre hasta que V0 esté `CERRADA`.

---

**Fin del documento.**
