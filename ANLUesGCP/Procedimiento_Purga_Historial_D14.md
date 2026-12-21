# Procedimiento de purga del historial y rotación de credenciales (D-14)

| | |
|---|---|
| **Documento** | Procedimiento D-14 v1.0 |
| **Fecha** | 2026-12-17 |
| **Ventana aprobada** | **2026-12-18**, coordinada por el responsable del proyecto (P-06) |
| **Alcance** | Repositorio `hotel-room-mcp-trazable` y todos sus remotos; credenciales expuestas por el archivo retirado |
| **Referencias** | D-14, P-06, F1-T1 del plan, requisitos 5.8, 5.11, 9.3, 9.14 |
| **Estado** | Preparado — **no ejecutado**. La ventana es el 2026-12-18 |
| **Clasificación** | Interna. No contiene secretos. |

> **No copiar valores de credenciales en este documento, en el repositorio ni en los tickets.**
> La rotación se registra solo por nombre de secreto y fecha. La purga del historial es una
> operación destructiva sobre los remotos: requiere ventana coordinada, respaldo y aviso previo.

## 0. Preparación del entorno

Comprobado el 2026-12-17 (sin ejecutar la purga):

- `git-filter-repo` instalado en un entorno aislado y disponible como
  `~/.local/bin/git-filter-repo` (`a40bce548d2c`).
- `gitleaks` 8.28.0 descargado de la release oficial, con checksum SHA-256 verificado, y
  disponible como `~/.local/bin/gitleaks`.
- Antes de la ventana: `export PATH="$HOME/.local/bin:$PATH"` y confirmar que ambos
  comandos resuelven.

La instalación no ejecuta ninguna operación sobre los remotos ni modifica el repositorio.

---

## 1. Objetivo

Eliminar de todo el historial de Git el archivo de credenciales del entorno anterior
(`Viejo/RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md`), retirar las referencias sensibles del
árbol activo, rotar e invalidar las credenciales expuestas y verificar el resultado con un
escáner histórico, de modo que el repositorio pueda ser admitido por la plataforma Anlu ES.

---

## 2. Condiciones previas (go/no-go)

No iniciar la ventana si alguna de estas condiciones no se cumple:

- [ ] Aviso a todos los colaboradores y a la plataforma con la ventana y el impacto en clones,
      forks, MRs y SHAs.
- [ ] Respaldo completo de cada remoto (mirror) y del repositorio local, verificado y almacenado
      fuera del repositorio.
- [ ] Herramientas disponibles en el entorno controlado: `git` y `git-filter-repo` (o mecanismo
      aprobado equivalente), y `gitleaks`. Instalar desde fuentes aprobadas si faltan.
- [ ] Rotación de credenciales expuestas ejecutada o programada en la misma ventana, con
      responsables confirmados para cada sistema.
- [ ] Ventana confirmada por Plataforma y por el responsable del proyecto; sin merges ni pushes
      durante la reescritura.
- [ ] Plan de comunicación de los nuevos SHAs y de re-clonado preparado.
- [ ] Decide y documenta qué hacer con los forks y copias externas (revocarlos o sincronizarlos
      con el historial nuevo).

**Dudas que deben resolverse antes de ejecutar:** confirmar si los tres remotos
(`origin` GitLab, `github` y `codecrypto`) deben recibir la reescritura o si alguno es un espejo
de solo lectura que se recrea; confirmar si la plataforma exige conservar tags antiguos. Si
existe duda, la ventana se aplaza y no se fuerza ningún remoto.

---

## 3. Inventario de credenciales a rotar

Se rotan **todas** las credenciales que pudieron quedar expuestas en el archivo y en cualquier
referencia histórica. No se reutiliza ningún valor en Anlu ES.

| Categoría | Acción | Responsable |
|---|---|---|
| Contraseña maestra de PostgreSQL y contraseñas de roles de la app | Rotar y revocar sesiones; crear valores nuevos para Anlu ES | Plataforma + proyecto |
| Contraseñas de operadores de back-office y códigos de rescate | Rotar; invalidar sesiones/TOTP existentes | Proyecto |
| Semillas TOTP / secretos MFA | Regenerar | Proyecto |
| Claves de relayer, burner, recepción, administración y despliegue | Rotar; verificar saldos/roles y transferir si aplica | Proyecto + plataforma |
| Tokens de GitLab/GitHub/otros servicios | Revocar y emitir nuevos con mínimo privilegio | Proyecto |
| Claves de API de proveedores (RPC, correo, etc.) | Revocar y emitir nuevas | Proyecto |
| Credenciales de la plataforma anterior | Revocar en GCP/GitLab; no reutilizar | Plataforma |
| Secretos de la app en Anlu ES | Crear de nuevo con versiones fijadas en Secret Manager | Plataforma + proyecto |

**Registro de rotación:** anotar en `ANLUesGCP/evidencias/D-14-purga-historial/rotacion.md` solo
categoría, sistema, fecha, responsable y estado. Nunca el valor.

---

## 4. Purga del historial (entorno controlado)

> Ejecutar sobre un **mirror** o clon de trabajo dedicado, en la ventana aprobada. No ejecutar
> desde el checkout de desarrollo habitual. Los comandos son orientativos; adaptar nombres y
> remotos al procedimiento aprobado.

### 4.1 Respaldo

```bash
# Respaldo por remoto (mirror) fuera del árbol de trabajo
git clone --mirror <REMOTE_URL> /ruta/segura/backup-<remoto>.git
git -C /ruta/segura/backup-<remoto>.git bundle create \
  /ruta/segura/backup-<remoto>-$(date -u +%Y%m%dT%H%M%SZ).bundle --all
```

Verificar que el bundle se puede leer/restaurar antes de continuar. Conservar los respaldos
cifrados y con acceso restringido. No subirlos al repositorio.

### 4.2 Retirar el archivo del árbol activo

El archivo ya está fuera del índice en el commit base actual; confirmar que no aparece en
`git ls-files` y que sigue excluido en `.gitignore`. Si la copia local debe conservarse para la
rotación, guardarla fuera del repositorio, cifrada y con acceso restringido; eliminarla al
terminar la ventana.

### 4.3 Reescribir el historial

```bash
# Desde un clon de trabajo de la reescritura (mirror para incluir todas las ramas y tags)
git clone --mirror <REMOTE_URL> /ruta/segura/rewrite
cd /ruta/segura/rewrite

# Eliminar la ruta de todo el historial, todas las ramas y todos los tags
git filter-repo --path "Viejo/RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md" --invert-paths --force

# Confirmar que el objeto ya no está en el historial reescrito
git log --all -- "Viejo/RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md"
git rev-list --all --objects | grep -F "DESPLIEGUE_INICIAL.con-credenciales.md" || true
```

Si `gitleaks` histórico (paso 5) detecta otros secretos confirmados, repetir la purga para cada
ruta o patrón hallado, con revisión de Seguridad. No ampliar la purga a contenidos no confirmados
sin aprobación.

### 4.4 Forzar la actualización de remotos

```bash
# Revisar la lista de remotos y su estado antes de escribir
git remote -v
git for-each-ref --format='%(refname)' | head

# Empujar todas las ramas y tags reescritos; eliminar refs que ya no existan
git push --force --prune <REMOTE> --all
git push --force <REMOTE> --tags
```

Repetir en cada remoto que deba conservar el historial corregido. Si un remoto es de solo
lectura, coordinar su recreación con su propietario. **No usar `--force` sobre un remoto sin
ventana confirmada.**

### 4.5 Protección de ramas y tags

Restablecer las protecciones de `main` y de los tags de release si la reescritura las alteró.
Verificar que no quedan ramas de trabajo antiguas que reintroduzcan el archivo.

---

## 5. Verificación

```bash
# 1. Clon nuevo de cada remoto corregido, con TODAS las ramas y tags
git clone --mirror <REMOTE_URL> /ruta/verificacion/clon.git
cd /ruta/verificacion/clon.git
git fetch --all --prune --tags

# 2. El archivo no debe existir en ningún commit, rama ni tag
git log --all -- "Viejo/RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md"
git rev-list --all --objects | grep -F "DESPLIEGUE_INICIAL.con-credenciales.md" || true

# 3. Escaneo de secretos en todo el historial (usa .gitleaksignore)
gitleaks git . --log-opts="--all"

# 4. Escaneo del árbol activo (modo directorio, no el historial)
gitleaks dir .
```

> **Importante:** un `git clone` normal solo trae la rama por defecto. Para verificar la purga
> hay que revisar **todas** las ramas remotas y tags (`--mirror` + `git fetch --all`); de lo
> contrario quedan ramas antiguas con el fichero o con fixtures sin revisar. En el ensayo del
> 2026-12-18 esto fue la diferencia: la rama obsoleta `Hotel-DSH` aportaba 10 hallazgos que el
> clon superficial no veía (ver `evidencias/D-14-purga-historial/ensayo-2026-12-18.md`).

**Ensayo del 2026-12-17:** la allowlist `.gitleaksignore` contiene los 49 fingerprints exactos
de los hallazgos históricos de fixtures (claves públicas de Anvil, placeholders y scripts de
E2E), revisados sin valores de secretos. Sobre un clon purgado, el escaneo histórico con
`.gitleaksignore` da `no leaks found`. El escaneo del árbol activo en modo `dir` sigue
detectando 23 coincidencias en fixtures de prueba (`.gitlab-ci.yml`, `setup-env.ts`, pool E2E,
scripts y `Viejo/RepoComplemento`); deben justificarse o allowlistarse por Seguridad antes de
declarar limpio el árbol activo. Ninguna es una credencial de producción conocida.

**Criterios de éxito:** clon nuevo sin la ruta en el historial; `gitleaks` histórico sin
hallazgos con la allowlist exacta revisada; árbol activo sin credenciales reales (los fixtures
listados, justificados o allowlistados por Seguridad); rotación de las credenciales expuestas
acreditada; remotos actualizados con los mismos SHAs; documentación de evidencia sin secretos.

**Evidencia:** salidas de los comandos anteriores y enlaces a los remotos, sin valores de
credenciales. Guardar en `ANLUesGCP/evidencias/D-14-purga-historial/`.

---

## 6. Comunicación y cierre

- Avisar a colaboradores de que deben **re-clonar** (los clones antiguos conservan el historial
  viejo) y de los nuevos SHAs.
- Restablecer el servicio normal de merges solo tras la verificación.
- Registrar el cierre en la bitácora (B-0xx), actualizar la matriz de requisitos y retirar los
  respaldos con secretos cuando ya no sean necesarios.
- Si la rotación de alguna credencial no se completó, mantener el bloqueo de onboarding y
  registrar el pendiente con responsable y fecha.

---

## 7. Rollback

- **Reescritura fallida:** restaurar los remotos desde los mirrors/bundles del §4.1 y comunicar
  la incidencia. Las credenciales rotadas **no se revierten**: se mantienen los valores nuevos.
- **Remoto parcialmente actualizado:** detener los pushes, restaurar el remoto afectado desde su
  respaldo y repetir la sincronización controlada.
- **Fork o copia externa con historial antiguo:** revocar accesos o forzar su recreación desde el
  remoto corregido; no dejar una copia con el archivo.

---

## 8. Registro de ejecución

| Fecha/hora UTC | Paso | Resultado | Evidencia | Responsable |
|---|---|---|---|---|
| 2026-12-18 15:41 | Respaldo mirror + bundle de `origin`, `github` y `codecrypto` | OK; fuera del repositorio, permisos 700 | `~/backups/d14-2026-12-18/` | Responsable del proyecto |
| 2026-12-18 15:42 | Reescritura aislada de la rama `Hotel-DSH-GCP-v4` | OK; 431 → 430 commits; ruta con 0 apariciones; árbol sin cambios | `/tmp/d14-rewrite` (eliminado); `ejecucion-2026-12-18.md` | Responsable del proyecto |
| 2026-12-18 15:48–15:53 | `push --force-with-lease` de la rama en los 3 remotos | OK; cabecera `dcf986b` en los 3; solo cambió esa rama | `ejecucion-2026-12-18.md` §3 | Responsable del proyecto |
| 2026-12-18 15:55 | Verificación en clon nuevo de cada remoto | 0 apariciones, `gitleaks`: no leaks found (los 3) | `ejecucion-2026-12-18.md` §4 | Responsable del proyecto |
| 2026-12-18 | Purga de `origin/main` | **Pospuesta por decisión del responsable**: se deja como está por ahora; `main` de `origin` aún contiene `01ff7b9` | `ejecucion-2026-12-18.md` §5 | Responsable del proyecto |
| 2026-12-18 | Rotación de credenciales y aviso de re-clonado | Rotación **en curso**; aviso de re-clonado pendiente | — | Responsables de cada sistema |

---

**Fin del procedimiento.**
