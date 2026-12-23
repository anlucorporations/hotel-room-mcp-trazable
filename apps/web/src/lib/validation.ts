import {
  incidentSchema,
  publicationSchema,
  reservationSchema,
  roomFormSchema,
  userSchema,
  validateWith,
  type IncidentInput,
  type PublicationInput,
  type ReservationInput,
  type RoomFormInput,
  type UserInput,
  type ValidationIssue,
  type ValidationResult,
} from "@hotel/shared/validation";

/**
 * Capa de validación de la aplicación (propuesta de layouts Bootstrap §4.2).
 *
 * Reexporta los esquemas isomorfos de `@hotel/shared/validation` y añade helpers para la UI y
 * las rutas API: validación completa al pulsar «Aceptar», validación individual de un campo al
 * perder el foco (`onBlur`) y mapa campo → mensaje para pintar el error bajo cada control.
 */
export {
  incidentSchema,
  publicationSchema,
  reservationSchema,
  roomFormSchema,
  userSchema,
  validateWith,
  type IncidentInput,
  type PublicationInput,
  type ReservationInput,
  type RoomFormInput,
  type UserInput,
  type ValidationIssue,
  type ValidationResult,
};

/** Resultado de validar un solo campo de un formulario ya parcialmente relleno. */
export interface FieldValidationSchema {
  safeParse(input: unknown): {
    success: true;
    data: unknown;
  } | {
    success: false;
    error: { issues: readonly { readonly path: readonly (string | number)[]; readonly message: string }[] };
  };
}

export function validateField(
  schema: FieldValidationSchema,
  current: unknown,
  field: string,
  value: unknown,
): string | null {
  const base =
    typeof current === "object" && current !== null && !Array.isArray(current)
      ? (current as Record<string, unknown>)
      : {};
  const result = schema.safeParse({ ...base, [field]: value });
  if (result.success) return null;
  const issue = result.error.issues.find((item) => {
    const path = item.path.join(".");
    return path === field || path.startsWith(`${field}.`);
  });
  return issue?.message ?? null;
}

/** Mapa `campo → primer mensaje de error` a partir de las incidencias de validación. */
export function fieldErrors(issues: readonly ValidationIssue[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    if (!(issue.field in errors)) errors[issue.field] = issue.message;
  }
  return errors;
}

/** Respuesta JSON 400 uniforme para las rutas API que revalidan con estos esquemas. */
export function badRequest(issues: readonly ValidationIssue[]): Response {
  return new Response(
    JSON.stringify({ error: "validation_error", message: "Datos de entrada no válidos", issues }),
    { status: 400, headers: { "content-type": "application/json" } },
  );
}

/** Valida el cuerpo de una petición y devuelve los datos o la respuesta 400 lista para enviar. */
export async function validateRequestBody<T>(
  request: Request,
  schema: { safeParse(input: unknown): { success: true; data: T } | { success: false; error: { issues: readonly { readonly path: readonly (string | number)[]; readonly message: string }[] } } },
): Promise<{ readonly ok: true; readonly data: T } | { readonly ok: false; readonly response: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      ok: false,
      response: badRequest([{ field: "_root", message: "El cuerpo debe ser JSON válido" }]),
    };
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    return {
      ok: false,
      response: badRequest(
        result.error.issues.map((issue) => ({
          field: issue.path.join(".") || "_root",
          message: issue.message,
        })),
      ),
    };
  }
  return { ok: true, data: result.data };
}
