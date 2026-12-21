# D-14 · Ejecución de la purga del historial (2026-12-18)

| | |
|---|---|
| **Fecha** | 2026-12-18 (UTC) |
| **Autorización** | Responsable del proyecto: reescribir **solo** la rama `Hotel-DSH-GCP-v4` en los 3 remotos |
| **Alcance ejecutado** | Rama `Hotel-DSH-GCP-v4` en `origin` (GitLab), `github` y `codecrypto` |
| **Fuera del alcance autorizado** | Resto de ramas y tags; en particular la rama `main` de `origin` |
| **Resultado** | Archivo sensible eliminado del historial de la rama en los 3 remotos y verificado; rotación de credenciales **en paralelo, pendiente de confirmar** |
| **Clasificación** | Interna. Sin valores de secretos. |

## 1. Respaldo previo

Antes de reescribir y empujar se guardó un mirror y un bundle de cada remoto, fuera del
repositorio y con permisos restrictivos (`700`):

- `/home/anlucorporationses/backups/d14-2026-12-18/{origin,github,codecrypto}.git`
- `/home/anlucorporationses/backups/d14-2026-12-18/backup-{origin,github,codecrypto}-all.bundle`

Los respaldos contienen el historial antiguo con el archivo sensible. Deben conservarse solo
hasta cerrar la ventana y retirarse (idealmente cifrados) después. **No** se han subido al
repositorio.

## 2. Reescritura

Se reescribió un clon aislado de la rama `Hotel-DSH-GCP-v4` (431 commits) con:

```bash
git clone --no-local --branch Hotel-DSH-GCP-v4 --single-branch <repo> /tmp/d14-rewrite
cd /tmp/d14-rewrite
git filter-repo --path "Viejo/RepoTecnico/DESPLIEGUE_INICIAL.con-credenciales.md" --invert-paths --force
```

| Comprobación | Resultado |
|---|---|
| Commits de la rama | 431 → 430 |
| Árbol de la rama antes/después | Idéntico (`ccd0435e…`); no se perdió contenido activo |
| Ruta en `git log --all` | 0 apariciones |
| Ruta en `git rev-list --all --objects` | 0 apariciones |
| `gitleaks git . --log-opts="--all"` | `no leaks found` |

## 3. Actualización de remotos

La rama se actualizó con `--force-with-lease` y la cabecera antigua de cada remoto como
condición:

| Remoto | Cabecera antes | Cabecera después | Resultado |
|---|---|---|---|
| `origin` (GitLab) | `58fed6456d6e355007608a0162b8ce98b60965f7` | `dcf986bb929a7cfebadbda7c61dc4ad9a6e046a5` | Forced update OK |
| `github` | `53e1b8d5ada855cce14e6a8cdf79f4d2c8b00c95` | `dcf986bb929a7cfebadbda7c61dc4ad9a6e046a5` | Forced update OK |
| `codecrypto` | `53e1b8d5ada855cce14e6a8cdf79f4d2c8b00c95` | `dcf986bb929a7cfebadbda7c61dc4ad9a6e046a5` | Forced update OK |

El primer intento de push a `origin` con HTTP/2 quedó colgado subiendo el pack; se repitió con
`git -c http.version=HTTP/1.1 -c http.postBuffer=524288000 push` y terminó correctamente. Los
demás remotos se empujaron sin incidencia. El MR de aplicación !1 apunta ahora a las nuevas
cabeceras.

## 4. Verificación posterior (clon nuevo de cada remoto)

| Remoto | Rama | Ruta en historial | Objetos | `gitleaks` |
|---|---|---|---|---|
| `origin` | `dcf986b` | 0 | 0 | no leaks found |
| `github` | `dcf986b` | 0 | 0 | no leaks found |
| `codecrypto` | `dcf986b` | 0 | 0 | no leaks found |

Resto de refs: solo cambió `Hotel-DSH-GCP-v4` en cada remoto. `main`, las ramas antiguas y los
tags conservan su cabecera anterior.

## 5. Pendiente para cerrar D-14

1. **`origin/main` todavía contiene el archivo en su historial** (commit `01ff7b9`). La
   autorización limitó la reescritura a `Hotel-DSH-GCP-v4`; para purgar `main` hace falta una
   nueva autorización y coordinar la reescritura de la rama principal. `github/main` y
   `codecrypto/main` no lo contienen.
   **Decisión del 2026-12-18:** el responsable indica **dejarla como está por ahora**; no se
   reescribe `main` y el bloqueo de D-14 se mantiene hasta nueva decisión.
2. **Rotación de credenciales**: el responsable indicó que se ejecuta en paralelo durante la
   ventana. Confirmado el 2026-12-18 que **sigue en curso**; el onboarding sigue bloqueado hasta
   registrarla por sistema/fecha (sin valores).
3. **Aviso de re-clonado** a colaboradores y plataforma: los clones con la cabecera antigua
   conservan el historial viejo.
4. **Respaldos** con historial sensible: retirar/cifrar cuando cierre la ventana.

## 6. Limpieza

Los clones temporales de reescritura y verificación se eliminan al cerrar la sesión. El clon de
trabajo local se actualizó a la nueva cabecera `dcf986b`; su base de objetos aún puede contener
el historial antiguo alcanzable por `main`.
