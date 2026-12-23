import { z } from "zod";
import { MAINTENANCE_KINDS, MAINTENANCE_PRIORITIES } from "../domain/maintenance";

/**
 * Esquemas de validación isomorfos (cliente + servidor) — propuesta de layouts Bootstrap §4.
 *
 * Se comparten a través de `@hotel/shared/validation` para que la capa de presentación y las
 * rutas de API apliquen exactamente las mismas reglas (defensa en profundidad). Los mensajes
 * son claves estables en español; cada pantalla puede traducirlos o mostrarlos tal cual.
 */

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const HEX_HASH = /^0x[a-fA-F0-9]{64}$/;
const HEX_SIGNATURE = /^0x[a-fA-F0-9]{130}$/;

const todayIso = (now: Date = new Date()): string => now.toISOString().slice(0, 10);

/** Número de habitación válido: 101–130 (planta 1) o 201–220 (planta 2). */
export const isValidRoomNumber = (value: number): boolean =>
  Number.isInteger(value) && ((value >= 101 && value <= 130) || (value >= 201 && value <= 220));

export const roomFormSchema = z.object({
  roomNumber: z.coerce
    .number()
    .int("El número de habitación debe ser entero")
    .refine(isValidRoomNumber, "El número debe estar entre 101–130 o 201–220"),
  roomType: z.enum(["SIMPLE", "DOBLE", "SUITE"]),
  capacity: z.coerce.number().int().min(1, "La capacidad debe ser al menos 1"),
  beds: z.coerce.number().int().min(1, "Debe haber al menos 1 cama"),
  sizeM2: z.coerce.number().positive("La superficie debe ser mayor que 0"),
  descriptionEs: z.string().trim().min(1, "La descripción en español es obligatoria (D-21)"),
  descriptionEn: z.string().trim().optional().nullable(),
  baseRateWei: z
    .union([z.string().regex(/^\d+$/, "El precio base debe ser un entero no negativo"), z.coerce.number().int().min(0)])
    .optional(),
  images: z.array(z.unknown()).min(1, "Debe haber al menos una imagen (D-20)"),
});

export type RoomFormInput = z.infer<typeof roomFormSchema>;

export const reservationSchema = z
  .object({
    roomId: z.string().min(1, "La habitación es obligatoria"),
    checkIn: z.string().regex(ISO_DAY, "Fecha de entrada inválida"),
    checkOut: z.string().regex(ISO_DAY, "Fecha de salida inválida"),
    channel: z.string().trim().min(1, "El canal es obligatorio"),
    price: z.coerce.number().min(0, "El precio no puede ser negativo"),
    currency: z.string().regex(/^[A-Z]{3}$/, "La moneda debe ser un código ISO de 3 letras"),
  })
  .superRefine((value, ctx) => {
    if (value.checkIn < todayIso()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["checkIn"], message: "La entrada debe ser una fecha futura" });
    }
    if (value.checkOut <= value.checkIn) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["checkOut"],
        message: "La salida debe ser posterior a la entrada",
      });
    }
  });

export type ReservationInput = z.infer<typeof reservationSchema>;

export const incidentSchema = z.object({
  roomId: z.string().min(1, "La habitación es obligatoria"),
  kind: z.enum(MAINTENANCE_KINDS, {
    errorMap: () => ({ message: "Tipo de incidencia fuera del catálogo" }),
  }),
  priority: z.enum(MAINTENANCE_PRIORITIES, {
    errorMap: () => ({ message: "Prioridad no válida (LOW, MEDIUM o HIGH)" }),
  }),
  description: z.string().trim().min(1, "La descripción es obligatoria"),
});

export type IncidentInput = z.infer<typeof incidentSchema>;

export const BACK_OFFICE_ROLES = [
  "DEFAULT_ADMIN_ROLE",
  "MINTER_ROLE",
  "RECEPTION_ROLE",
  "PAUSER_ROLE",
  "BURNER_ROLE",
  "TREASURER_ROLE",
  "ROYALTY_ADMIN_ROLE",
] as const;

export const userSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "El usuario debe tener al menos 3 caracteres")
    .regex(/^[a-zA-Z0-9._@-]+$/, "El usuario contiene caracteres no permitidos"),
  password: z.string().min(12, "La contraseña debe tener al menos 12 caracteres"),
  role: z.enum(BACK_OFFICE_ROLES, {
    errorMap: () => ({ message: "Rol fuera del catálogo de back-office" }),
  }),
  email: z.string().trim().email("Email inválido"),
});

export type UserInput = z.infer<typeof userSchema>;

/** Ventana permitida para `issuedAt` en publicaciones firmadas (±5 minutos). */
export const PUBLICATION_MAX_SKEW_MS = 5 * 60 * 1000;

export const isPublicationTimestampFresh = (issuedAt: string | number | Date, now: number = Date.now()): boolean => {
  const time = issuedAt instanceof Date ? issuedAt.getTime() : new Date(issuedAt).getTime();
  if (Number.isNaN(time)) return false;
  return Math.abs(now - time) <= PUBLICATION_MAX_SKEW_MS;
};

export const publicationSchema = z
  .object({
    roomId: z.string().min(1, "La habitación es obligatoria"),
    contentHash: z.string().regex(HEX_HASH, "Hash de contenido inválido (0x + 64 hex)"),
    signature: z.string().regex(HEX_SIGNATURE, "Firma EIP-191 inválida (0x + 130 hex)"),
    issuedAt: z.union([z.string(), z.number(), z.date()]),
  })
  .superRefine((value, ctx) => {
    if (!isPublicationTimestampFresh(value.issuedAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["issuedAt"],
        message: "El sello de tiempo debe estar dentro de ±5 minutos",
      });
    }
  });

export type PublicationInput = z.infer<typeof publicationSchema>;

/** Error de validación uniforme para las rutas API (400 con detalle por campo). */
export interface ValidationIssue {
  readonly field: string;
  readonly message: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly data: T; readonly issues: readonly [] }
  | { readonly ok: false; readonly data: null; readonly issues: readonly ValidationIssue[] };

/** Valida datos con un esquema Zod y devuelve un resultado discriminado sin lanzar excepciones. */
export function validateWith<T>(schema: z.ZodType<T>, input: unknown): ValidationResult<T> {
  const parsed = schema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data, issues: [] };
  return {
    ok: false,
    data: null,
    issues: parsed.error.issues.map((issue) => ({
      field: issue.path.join(".") || "_root",
      message: issue.message,
    })),
  };
}
