/**
 * Logger estructurado de la web.
 *
 * Escribe una línea JSON por evento en stdout/stderr (`console.*`), con `timestamp`, `level`,
 * `service`, `message` y campos de contexto. Es deliberadamente isomorfo (sin imports de Node ni
 * de `@hotel/shared`) para que pueda usarse también en módulos compartidos con componentes
 * cliente.
 *
 * Las llamadas mantienen la forma de `console.error/warn/info/debug(message, ...args)` para
 * migrar los logs existentes sin cambiar su semántica.
 */

type WebLogLevel = "error" | "warn" | "info" | "debug";

function redact(value: string): string {
  return value
    .replace(/([a-z][a-z0-9+.-]*:\/\/)[^\s'"`]+@/gi, "$1***@")
    .replace(
      /((?:password|passwd|secret|token|api[_-]?key|authorization|contraseña)\s*["']?\s*[:=]\s*["']?)[^\s"',;}\\]+/gi,
      "$1***",
    )
    .replace(/0x[0-9a-fA-F]{64}/g, "0x***");
}

function cleanValue(value: unknown): unknown {
  if (typeof value === "string") return redact(value);
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redact(value.message),
      ...(value.stack ? { stack: redact(value.stack) } : {}),
    };
  }
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "object" && value !== null) {
    try {
      return JSON.parse(redact(JSON.stringify(value))) as unknown;
    } catch {
      return redact(String(value));
    }
  }
  return value;
}

function entryFor(level: WebLogLevel, args: unknown[]): Record<string, unknown> {
  const [first, ...rest] = args;
  const entry: Record<string, unknown> = {};
  let message = "log";

  if (typeof first === "string") {
    const trimmed = first.trim();
    if (args.length === 1 && trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          Object.assign(entry, parsed);
          const event = (parsed as Record<string, unknown>).event;
          message = typeof event === "string" ? event : first;
        } else {
          message = first;
        }
      } catch {
        message = first;
      }
    } else {
      message = first;
      const error = rest.find((value) => value instanceof Error);
      if (error) entry.error = cleanValue(error);
      const details = rest.filter((value) => value !== error).map(cleanValue);
      if (details.length > 0) entry.details = details;
    }
  } else if (first !== undefined) {
    entry.details = [cleanValue(first), ...rest.map(cleanValue)];
  }

  return {
    ...entry,
    timestamp: new Date().toISOString(),
    level,
    service: "web",
    message: redact(message),
  };
}

function write(level: WebLogLevel, args: unknown[]): void {
  const line = JSON.stringify(entryFor(level, args));
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  // eslint-disable-next-line no-console -- idem
  else if (level === "info") console.info(line);
  // eslint-disable-next-line no-console -- idem
  else console.debug(line);
}

export function logError(...args: unknown[]): void {
  write("error", args);
}

export function logWarn(...args: unknown[]): void {
  write("warn", args);
}

export function logInfo(...args: unknown[]): void {
  write("info", args);
}

export function logDebug(...args: unknown[]): void {
  write("debug", args);
}
