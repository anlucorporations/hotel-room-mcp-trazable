import { HEALTH_FAILURE_THRESHOLD } from "@hotel/shared";
import { emptyAsUndefined, env, loadEnv, z, type EnvSource } from "@hotel/shared/env";

/**
 * Configuración del monitor de observabilidad (T3.3, RNF-17, TC-NF-020). Valida el entorno
 * con fail-fast al arrancar.
 *
 * `MONITOR_TARGETS` es una lista "nombre=url" separada por comas (p. ej.
 * `worker=http://127.0.0.1:8787/health,mcp=http://127.0.0.1:8788/health`) que se parsea a
 * `{ name, url }[]`. El resto de variables fijan los umbrales del sondeo y los secretos SMTP
 * del canal de alerta. Cero secretos en el repo: sólo se versiona `.env.example`.
 */
export interface MonitorTarget {
  readonly name: string;
  readonly url: string;
}

/**
 * Esquema de un único par "nombre=url". Acota el contrato en un solo punto (DRY): la lista
 * completa se construye a partir de él.
 */
const targetSchema = z
  .string()
  .transform((entry) => entry.trim())
  .refine((entry) => entry.length > 0, "no puede estar vacío")
  .transform((entry, ctx): MonitorTarget => {
    const separatorIndex = entry.indexOf("=");
    const name = separatorIndex >= 0 ? entry.slice(0, separatorIndex).trim() : "";
    const url = separatorIndex >= 0 ? entry.slice(separatorIndex + 1).trim() : "";
    if (name.length === 0 || url.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `formato inválido (se espera "nombre=url"): "${entry}"`,
      });
      return z.NEVER;
    }
    const parsedUrl = z.string().url().safeParse(url);
    if (!parsedUrl.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `URL inválida en el target "${name}": "${url}"`,
      });
      return z.NEVER;
    }
    return { name, url };
  });

const targetsSchema = z
  .string()
  .transform((raw) => raw.split(",").filter((entry) => entry.trim().length > 0))
  .pipe(z.array(targetSchema).min(1, "debe definir al menos un target"));

const monitorEnvSchema = z.object({
  // ── Targets a sondear ────────────────────────────────────────────────────────
  MONITOR_TARGETS: targetsSchema,

  // ── Umbrales del sondeo ──────────────────────────────────────────────────────
  POLL_INTERVAL_MS: z.coerce.number().int().positive().default(15_000),
  /** Lag (de `details.lag`) por encima del cual el componente se considera en fallo. */
  LAG_THRESHOLD: z.coerce.number().int().nonnegative().default(50),
  /** Fallos consecutivos antes de alertar. */
  FAILURE_THRESHOLD: z.coerce.number().int().positive().default(HEALTH_FAILURE_THRESHOLD),

  // ── Email de alerta (CU-16, docs/SRS.md §9, RF-09) ───────────────────────────────────────────
  /**
   * Interruptor del correo saliente. `false` permite arrancar sin SMTP y sustituye el envío de
   * alertas por un canal deshabilitado (D-10/P-05). Por defecto `true`, con validación fail-fast.
   */
  EMAIL_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: env.port.default(587),
  SMTP_USER: emptyAsUndefined(env.nonEmpty).default(""), // opcional: vacío permitido en dev/demo
  SMTP_PASS: z.string().default(""),
  SMTP_FROM: z.string().default(""),
  ALERT_EMAIL: z.string().default(""),

  // ── Cadena y gas (D-12) ──────────────────────────────────────────────────────
  /** RPC a vigilar (por defecto, el de la aplicación). Vacío (`VAR=`) = no definido. */
  CHAIN_RPC_URL: emptyAsUndefined(z.string().url()),
  CHAIN_ID: z.coerce.number().int().positive().default(31337),
  /**
   * Wallets a vigilar, en formato `nombre=dirección[,nombre=dirección]`. Sin valor, el monitor solo
   * comprueba la viveza de la cadena.
   */
  GAS_WALLETS: z
    .string()
    .default("")
    .transform((raw) =>
      raw
        .split(",")
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0)
        .map((entry) => {
          const index = entry.indexOf("=");
          return { name: entry.slice(0, index).trim(), address: entry.slice(index + 1).trim() };
        })
        .filter((wallet) => wallet.name.length > 0 && /^0x[0-9a-fA-F]{40}$/.test(wallet.address))
        .map((wallet) => ({ name: wallet.name, address: wallet.address as `0x${string}` })),
    ),
  /** Saldo mínimo (moneda nativa) antes de alertar por una wallet. */
  MIN_GAS_NATIVE: z.coerce.number().nonnegative().default(1),
  /** Ciclos consecutivos sin bloque nuevo antes de alertar (por defecto 3). */
  STALL_CYCLES: z.coerce.number().int().positive().default(3),

  // ── Outbox de anclaje (F3 · RNF-M-13) ────────────────────────────────────────
  /**
   * Minutos que una firma puede llevar `SIGNED` sin anclarse antes de alertar. El dato sale de
   * `details.anchor.stats.oldestSignedAt` del `/health` del worker (T3.7); el monitor no consulta
   * la base de datos.
   */
  PENDING_ALERT_MIN: z.coerce.number().int().positive().default(10),
  /** Reintentos acumulados de una firma (`maxRetryCount`) antes de alertar. */
  RETRY_ALERT_COUNT: z.coerce.number().int().positive().default(5),

  // ── Puerto de escucha (Cloud Run inyecta PORT=8080) ────────
  MONITOR_PORT: resolveMonitorPort(),
}).superRefine((config, ctx) => {
  if (!config.EMAIL_ENABLED) return;
  if (config.SMTP_HOST.trim() === "") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["SMTP_HOST"],
      message: "es obligatorio cuando EMAIL_ENABLED=true",
    });
  }
  const from = env.emailWithDisplay.safeParse(config.SMTP_FROM);
  if (!from.success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["SMTP_FROM"],
      message: from.error.issues[0]?.message ?? "debe ser un email o 'Nombre <email>'",
    });
  }
  const alert = env.email.safeParse(config.ALERT_EMAIL);
  if (!alert.success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["ALERT_EMAIL"],
      message: alert.error.issues[0]?.message ?? "debe ser un email válido",
    });
  }
});

function resolveMonitorPort(): z.ZodDefault<z.ZodNumber> {
  const portFromCloudRun = process.env.PORT ? Number(process.env.PORT) : undefined;
  const defaultPort =
    portFromCloudRun !== undefined &&
    Number.isInteger(portFromCloudRun) &&
    portFromCloudRun > 0
      ? portFromCloudRun
      : 8788;
  return z.coerce.number().int().positive().default(defaultPort);
}

export type MonitorConfig = z.infer<typeof monitorEnvSchema>;

export function loadMonitorConfig(source?: EnvSource): MonitorConfig {
  return loadEnv(monitorEnvSchema, source);
}
