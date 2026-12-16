import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guardián de **provisión de las variables de quema** (auditoría V6 · hallazgo H-03, quick win QW-4).
 *
 * El proceso de quema de noches caducadas tiene dos caminos —el planificador diario del worker y la
 * quema manual del panel por relayer—. Este guardián exige que cada variable del dominio esté
 * documentada en `.env.example` y en el manual de variables.
 *
 * El cableado en despliegue se rige ahora por el catálogo de la plataforma y el pipeline central;
 * este guardián se completará en F4 con la validación del manifiesto de despliegue.
 */
const here = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(here, '..', '..', '..');
const read = (path: string): string => readFileSync(join(REPO_ROOT, path), 'utf8');

/** Variables del dominio de quema: documentadas siempre. */
const BURN_VARS = [
  'BURNER_WALLET_PRIVATE_KEY',
  'BURNER_MIN_BALANCE_NATIVE',
  'BURN_HOUR_LOCAL',
  'BURN_TIMEZONE',
  'BURN_INTERVAL_MS',
  'RELAYER_WALLET_PRIVATE_KEY',
  'RELAYER_MIN_BALANCE_NATIVE',
  'DEVOPS_ALERT_EMAIL',
] as const;

/** Ficheros que documentan la configuración y el despliegue. */
const ENV_EXAMPLE = '.env.example';
const ENV_MANUAL = 'RepoTecnico/Manuales/02-instalacion/01-variables-de-entorno.md';

/** Ficheros del código que leen la configuración de quema. */
const BURN_SOURCES = [
  'apps/worker/src/config.ts',
  'apps/worker/src/main.ts',
  'apps/worker/src/burn-scheduler.ts',
  'packages/shared/src/burner/service.ts',
  'apps/web/src/app/api/admin/expired/burn/route.ts',
];

describe('guardián de configuración de quema (auditoría V6 · H-03 / QW-4)', () => {
  it('el código sigue leyendo cada variable vigilada (el guardián no se queda obsoleto)', () => {
    // Se comprueba contra los ficheros del dominio en vez de contra una sintaxis concreta: el worker
    // declara las variables en su esquema zod y la web las lee de `process.env`, así que exigir
    // `process.env.X` daría falsos negativos.
    const sources = BURN_SOURCES.map((file) => ({ file, text: read(file) }));
    const missing = BURN_VARS.filter((name) => !sources.some(({ text }) => text.includes(name)));
    expect(missing, 'variables vigiladas que ya no lee ningún fichero del dominio').toEqual([]);
  });

  it('cada variable está documentada en `.env.example`', () => {
    const example = read(ENV_EXAMPLE);
    const missing = BURN_VARS.filter((name) => !example.includes(name));
    expect(missing, `variables de quema sin documentar en ${ENV_EXAMPLE}`).toEqual([]);
  });

  it('cada variable está en el manual de variables de entorno', () => {
    const manual = read(ENV_MANUAL);
    const missing = BURN_VARS.filter((name) => !manual.includes(name));
    expect(missing, `variables de quema sin documentar en el manual`).toEqual([]);
  });

  it('no queda la variable obsoleta como si fuera la buena', () => {
    // `BURNER_BOT_PRIVATE_KEY` no la lee nadie (el manual atribuía la quema a ella). Se conserva solo
    // marcada como obsoleta, para no romper entornos antiguos que aún la definan.
    const example = read(ENV_EXAMPLE);
    const line = example.split('\n').find((l) => l.startsWith('BURNER_BOT_PRIVATE_KEY='));
    expect(line, 'BURNER_BOT_PRIVATE_KEY debe seguir declarada (aunque obsoleta)').toBeDefined();
    expect(example).toContain('OBSOLETA');
  });

  it('`.env.example` no versiona claves privadas ni URLs de BD con contraseña', () => {
    const example = read(ENV_EXAMPLE);
    // Clave privada en claro (64 hex tras `0x`) en cualquier variable.
    expect(example).not.toMatch(/=\s*0x[0-9a-fA-F]{64}\b/);
    // Cadena de conexión con usuario:contraseña@host.
    expect(example).not.toMatch(/postgresql:\/\/[^:\s]+:[^@\s]+@/);
  });
});
