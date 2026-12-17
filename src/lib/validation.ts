import { z } from "zod";

/** Enlace http(s). Rechaza otros esquemas (p. ej. `javascript:`), que luego se abren con window.open. */
export const httpUrlSchema = z
  .string()
  .trim()
  .url("Ingresa un enlace válido, por ejemplo https://…")
  .refine((u) => /^https?:\/\//i.test(u), "El enlace debe empezar con http:// o https://");

/** Primer mensaje de error de un resultado de `safeParse` fallido. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Datos inválidos";
}
