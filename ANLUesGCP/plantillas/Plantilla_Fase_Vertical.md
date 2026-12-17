# Fase vertical — <Vn · nombre del incremento>

> Copiar esta plantilla a `ANLUesGCP/evidencias/<Vn-slug>/fase.md` al abrir la fase.
> Mantener el paquete actualizado en cada compuerta. **No incluir secretos ni datos personales.**

| | |
|---|---|
| **ID** | V<n> |
| **Nombre** | <incremento vertical> |
| **Estado** | BORRADOR / LISTA / CONSTRUIDA / EN_STAGING / EN_VERIFICACION / EN_APROBACION / APROBADA / CERRADA / RECHAZADA / BLOQUEADA |
| **Responsable de fase** | <nombre o rol> |
| **Integrador técnico** | <nombre o rol> |
| **QA / Verificación** | <nombre o rol> |
| **Plataforma / SRE** | <nombre o rol> |
| **Seguridad** | <nombre o rol, o «no aplica»> |
| **Producto / negocio** | <nombre o rol> |
| **DPO / Legal** | <nombre o rol, o «no aplica»> |
| **Release Manager** | <nombre o rol> |
| **Commit candidato** | `<SHA completo>` |
| **Rama / MR** | `<rama>` · `<URL del MR>` |
| **Tag de release** | `<vX.Y.Z>` (al promover) |
| **Fecha de apertura / cierre** | `<YYYY-MM-DD>` / `<YYYY-MM-DD>` |

---

## 1. Brief de la fase

### 1.1 Objetivo y alcance

<Qué capacidad entrega la fase y por qué es un corte vertical completo. Indicar qué queda fuera.>

### 1.2 Servicios y activos afectados

| Servicio / activo | Cambio | Catálogo / SA / secretos afectados |
|---|---|---|
| `<hotel-web|hotel-worker|hotel-mcp|hotel-monitor>` | <cambio> | <entradas, versiones> |
| `<contratos|BD|Redis|bucket|otro>` | <cambio> | <requisito o grant> |

### 1.3 Dependencias y decisiones

| Dependencia / decisión | Estado | Evidencia o responsable |
|---|---|---|
| <D-xx, ticket de plataforma, contrato, dependencia externa> | <aprobada/pendiente> | <enlace> |

### 1.4 Riesgos y rollback

| Riesgo | Impacto | Mitigación | Responsable |
|---|---|---|---|
| <riesgo> | <alto/medio/bajo> | <acción> | <rol> |

**Estrategia de rollback:** <revisión anterior, migración reversible, restauración de backup,
desactivación por flag o corrección hacia delante>. **Rollback target:** <revisión / tag /
digest / backup>.

---

## 2. Criterios de aceptación

Cada criterio tiene un ID y al menos una prueba asociada.

| ID | Criterio de aceptación | Requisito(s) | Prueba(s) | Resultado | Evidencia |
|---|---|---|---|---|---|
| `AC-Vn-01` | <criterio verificable> | <p. ej. 3.5, 6.3> | `T-Vn-001` | <OK / FALLO / PENDIENTE> | <enlace> |
| `AC-Vn-02` | | | | | |

---

## 3. Matriz de pruebas

Marcar `N/A` con motivo y aprobador cuando un tipo no aplique.

| Tipo | ID / comando | Descripción breve | Entorno | Resultado | Evidencia | Observaciones |
|---|---|---|---|---|---|---|
| Unitaria / componente | `<comando>` | | C1 / CI | | | |
| Contratos / ABI | `<comando>` | | C1 / C4 | | | |
| Integración | `<comando>` | | C1 / C4 | | | |
| E2E funcional | `<comando>` | | C3 / staging | | | |
| Regresión | `<comando>` | | C3 / staging | | | |
| Wallet / cadena | `<comando>` | | C3 / C4 | | | |
| Datos / migración | `<comando>` | | C4 | | | |
| Seguridad | `<comando>` | | C5 | | | |
| Resiliencia | `<comando>` | | C5 | | | |
| Observabilidad | `<comando>` | | C5 | | | |
| Accesibilidad | `<comando>` | | C5 | | | |
| Rendimiento / carga | `<comando>` | | C5 | | | |
| Backup / restore | `<comando>` | | C5 / C7 | | | |
| Documentación / runbook | `<revisión>` | | C7 | | | |

---

## 4. Checklist de compuertas

### C0 · Preparación

- [ ] Brief con alcance dentro/fuera y objetivo claro.
- [ ] Criterios de aceptación con ID y requisitos enlazados.
- [ ] Matriz de pruebas completa, con `N/A` justificados.
- [ ] Servicios, migraciones, secretos, catálogo, SA e ingress identificados.
- [ ] Rollback y rollback target definidos.
- [ ] Riesgos registrados; sin decisiones bloqueantes pendientes.
- [ ] Revisión y aprobación de C0 registradas en el MR.

**Evidencia C0:** <enlaces> · **Aprobado por:** <roles y fecha>

### C1 · Construcción y artefacto

- [ ] Pipeline completo en verde sobre el commit candidato.
- [ ] Dependencias fijadas por lockfile; sin secretos en código, CI, build args ni imagen.
- [ ] Imágenes `linux/amd64` publicadas por digest en `microservices-repo` (sin `latest`).
- [ ] Escaneo de imagen y dependencias sin críticos abiertos; SBOM conservado.
- [ ] Guardianes documentales y preflight de catálogo en verde.
- [ ] Artefactos de test/cobertura publicados.

**Digests:** <servicio> `<sha256:…>` · **Pipelines:** <enlaces> · **Aprobado por:** <rol y fecha>

### C2 · Despliegue en staging

- [ ] Desplegado por el pipeline central (no manual).
- [ ] Todos los servicios del alcance responden 2xx en `/health` sin autenticación.
- [ ] Fila(s) en el Deployment Ledger con digest, commit y revisión.
- [ ] Labels, SA de runtime, versiones de secretos e ingress conformes.
- [ ] Revisión anterior y rollback target registrados.
- [ ] URL de staging y remediaciones documentadas.

**URL de staging:** <URL> · **Ledger:** <enlace/consulta> · **Aprobado por:** <rol y fecha>

### C3 · Verificación funcional

- [ ] Todos los criterios de aceptación ejecutados sobre staging.
- [ ] Regresión de fases cerradas en verde.
- [ ] Sin defectos S1/S2 abiertos; S3 con aceptación y fecha.
- [ ] Pruebas en escritorio y móvil cuando aplique.

**Informe:** <enlace> · **Aprobado por:** QA / Producto, <fecha>

### C4 · Verificación de integración

- [ ] Interfaces, eventos/colas y cadena reconciliados.
- [ ] Migraciones y datos íntegros; plan de reversión comprobado.
- [ ] Idempotencia, reintentos y fallos de dependencias verificados.
- [ ] ABI/contratos sin deriva inesperada.

**Informe:** <enlace> · **Aprobado por:** Integrador / QA, <fecha>

### C5 · Seguridad y no funcionales

- [ ] Escaneos y revisión de autorización/IDOR sin hallazgos bloqueantes.
- [ ] Secretos fuera de bundle, imagen y logs; API key solo en servidor.
- [ ] IAM de mínimo privilegio y exposición conformes.
- [ ] Accesibilidad, rendimiento, resiliencia y observabilidad aplicables en verde.
- [ ] Backup/restore verificado si cambia estado o datos críticos.
- [ ] `N/A` justificados y aprobados.

**Informe:** <enlace> · **Aprobado por:** Seguridad / Plataforma / QA, <fecha>

### C6 · Aprobación de integración

- [ ] Paquete de evidencia completo y sin secretos.
- [ ] C0–C5 en verde o con `N/A` aprobado.
- [ ] Defectos residuales y condiciones con responsable y fecha.
- [ ] Al menos dos aprobaciones independientes registradas en GitLab.
- [ ] Decisión registrada en §6 de este documento.

**Solicitud:** <enlace al MR> · **Decisión:** APROBADA / CON CONDICIONES / RECHAZADA / BLOQUEADA

### C7 · Producción y cierre

- [ ] Aprobación en entorno protegido y pipeline central ejecutado.
- [ ] Mismo digest aprobado en C1; health y smoke de producción en verde.
- [ ] Fila del ledger de producción y rollback target vigentes.
- [ ] Ventana de observación sin S1/S2; alertas entregadas si aplica.
- [ ] Release notes/changelog y tag si corresponde.
- [ ] Matriz requisito → fase, manuales y runbook actualizados.
- [ ] Paquete archivado en `ANLUesGCP/evidencias/<Vn-slug>/`.

**URL / ledger de producción:** <enlaces> · **Aprobado por:** Release Manager / Producto / Plataforma, <fecha>

> Excepción de C7 (solo fases habilitadoras o funcionalidad desactivada): <motivo, fecha, responsable>.

---

## 5. Defectos y condiciones

### 5.1 Defectos

| ID | Severidad | Descripción | Estado | Workaround / plan | Responsable | Fecha |
|---|---|---|---|---|---|---|
| `<DEF-Vn-01>` | S1/S2/S3/S4 | | | | | |

### 5.2 Condiciones de la aprobación

| ID | Condición (no bloqueante) | Responsable | Fecha compromiso | Estado | Evidencia de cierre |
|---|---|---|---|---|---|
| `<COND-Vn-01>` | | | | | |

---

## 6. Registro de aprobación de integración

| | |
|---|---|
| **Candidato aprobado** | commit `<SHA>` · digests `<…>` |
| **Alcance** | <AC incluidos y servicios> |
| **Decisión C6** | APROBADA / APROBADA CON CONDICIONES / RECHAZADA / BLOQUEADA |
| **Fecha y hora (UTC)** | `<YYYY-MM-DDThh:mm:ssZ>` |
| **Condiciones** | <IDs o «ninguna»> |
| **Riesgos residuales aceptados** | <riesgo, accountable, caducidad> |

### Aprobadores

| Rol | Nombre | Independiente del autor | Fecha | Firma / registro |
|---|---|---|---|---|
| Responsable de fase | | — | | <enlace GitLab> |
| Integrador técnico | | | | |
| QA / Verificación | | | | |
| Plataforma / SRE | | | | |
| Seguridad | | | | |
| Producto / negocio | | | | |
| DPO / Legal | | | | |

**Aprobación de producción (C7):** <entorno protegido, aprobadores y fecha>.

---

## 7. Cierre

| | |
|---|---|
| **Fecha de cierre** | `<YYYY-MM-DD>` |
| **Release / tag** | `<vX.Y.Z>` |
| **Requisitos actualizados** | <lista y enlace a la matriz> |
| **Documentación actualizada** | <docs, manuales, runbook, changelog> |
| **Siguiente fase desbloqueada** | `<Vn+1>` |
| **Lecciones aprendidas** | <cambios propuestos al proceso o a la matriz de pruebas> |

---

**Fin de la plantilla.**
