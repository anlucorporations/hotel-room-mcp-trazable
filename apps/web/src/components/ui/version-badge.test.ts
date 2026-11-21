import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Guardián de la **etiqueta de versión desplegada** (petición del responsable, 2026-11-20).
 *
 * El objetivo es que en cualquier pantalla se pueda leer qué versión está en servicio. Eso solo
 * se sostiene si:
 *
 *   1. **Todas las navbars** (pública, back-office, Front Office y las dos suites de personal)
 *      renderizan `<VersionBadge />`. Una suite que se quede sin ella es un agujero: el operador
 *      no puede saber con qué build está trabajando.
 *   2. La etiqueta **llega al bundle**: el build declara los `ARG`/`ENV` y Cloud Build los pasa.
 *      Si el pipeline deja de inyectarlos, la etiqueta desaparece en silencio (el componente
 *      devuelve `null` cuando no hay metadatos) y nadie se entera salvo mirando la consola.
 *   3. El despliegue fija `APP_VERSION` con el **tag de la imagen**, de modo que `/api/health`
 *      y la navbar cuentan la misma historia.
 */

const REPO_ROOT = fileURLToPath(new URL("../../../../../", import.meta.url));

const read = (relative: string): string => readFileSync(`${REPO_ROOT}${relative}`, "utf8");

/** Superficies de navegación donde debe verse la versión. */
const NAVBARS: readonly { file: string; label: string }[] = [
  { file: "apps/web/src/components/layout/SiteHeader.tsx", label: "suite pública" },
  { file: "apps/web/src/components/admin/AdminLayout.tsx", label: "back-office" },
  { file: "apps/web/src/components/reception/FrontOfficeShell.tsx", label: "Front Office" },
  { file: "apps/web/src/components/ui/SuiteNav.tsx", label: "suites de personal" },
  { file: "apps/web/src/app/housekeeping/page.tsx", label: "housekeeping heredado" },
];

describe("Etiqueta de versión · presencia en todas las suites", () => {
  it.each(NAVBARS)("la navbar de $label renderiza la etiqueta", ({ file }) => {
    expect(read(file)).toContain("<VersionBadge");
  });

  it("SuiteNav (compartida por Mantenimiento y Ama de llaves) la incluye una sola vez", () => {
    const source = read("apps/web/src/components/ui/SuiteNav.tsx");
    expect(source.match(/<VersionBadge/g) ?? []).toHaveLength(1);
  });

  it("la etiqueta existe como componente compartido con testid estable", () => {
    const source = read("apps/web/src/components/ui/VersionBadge.tsx");
    expect(source).toContain('data-testid="version-badge"');
    expect(source).toContain("@/config/version");
  });

  it("el componente usa los metadatos de versión y traducimos su etiqueta", () => {
    const source = read("apps/web/src/components/ui/VersionBadge.tsx");
    expect(source).toContain("RELEASE_LABEL");
    expect(source).toContain('useTranslations("common")');
  });
});

describe("Etiqueta de versión · el pipeline la lleva al bundle", () => {
  it("el Dockerfile declara e inyecta versión y fecha", () => {
    const source = read("Dockerfile");
    expect(source).toContain("ARG NEXT_PUBLIC_APP_VERSION");
    expect(source).toContain("ARG NEXT_PUBLIC_BUILD_DATE");
    expect(source).toContain("NEXT_PUBLIC_APP_VERSION=$NEXT_PUBLIC_APP_VERSION");
    expect(source).toContain("NEXT_PUBLIC_BUILD_DATE=$NEXT_PUBLIC_BUILD_DATE");
  });

  it("Cloud Build pasa las dos sustituciones", () => {
    const source = read("infra/docker/cloudbuild.yaml");
    expect(source).toContain("_NEXT_PUBLIC_APP_VERSION: \"\"");
    expect(source).toContain("_NEXT_PUBLIC_BUILD_DATE: \"\"");
    expect(source).toContain("--build-arg=NEXT_PUBLIC_APP_VERSION=${_NEXT_PUBLIC_APP_VERSION}");
    expect(source).toContain("--build-arg=NEXT_PUBLIC_BUILD_DATE=${_NEXT_PUBLIC_BUILD_DATE}");
  });

  it("el script de build usa el tag de release y la fecha del día (DD/MM/AAAA)", () => {
    const source = read("infra/gcp/f8-build-images.sh");
    expect(source).toContain("_NEXT_PUBLIC_APP_VERSION=${TAG}");
    expect(source).toContain("_NEXT_PUBLIC_BUILD_DATE=${BUILD_DATE}");
    expect(source).toContain("date +%d/%m/%Y");
  });

  it("el despliegue fija APP_VERSION con el tag de la imagen", () => {
    const source = read("infra/gcp/70-deploy-apps.sh");
    expect(source).toContain("APP_VERSION=${IMAGE_TAG}");
  });

  it("/api/health publica la versión y la fecha del build", () => {
    const source = read("apps/web/src/app/api/health/route.ts");
    expect(source).toContain("version:");
    expect(source).toContain("builtAt:");
  });
});

describe("Etiqueta de versión · traducciones", () => {
  it.each(["es", "en", "ru"])("el locale %s declara la etiqueta accesible", (locale) => {
    const messages = JSON.parse(read(`apps/web/messages/${locale}.json`)) as {
      common?: { versionLabel?: string };
    };
    expect(messages.common?.versionLabel).toBeTruthy();
  });
});
