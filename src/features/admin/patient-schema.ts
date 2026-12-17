import { z } from "zod";

const optionalRange = (min: number, max: number, label: string) =>
  z.number().min(min, `${label}: mínimo ${min}`).max(max, `${label}: máximo ${max}`).nullable();

/** Reglas de los datos del paciente que edita el admin. */
export const patientSchema = z
  .object({
    full_name: z.string().trim().max(120, "El nombre es demasiado largo").nullable(),
    birth_date: z.string().nullable(),
    height_cm: optionalRange(50, 250, "Talla (cm)"),
    weight_kg: optionalRange(20, 300, "Peso (kg)"),
    program_start_date: z.string().nullable(),
    program_end_date: z.string().nullable(),
  })
  .refine((p) => !p.birth_date || p.birth_date <= new Date().toISOString().slice(0, 10), {
    message: "La fecha de nacimiento no puede ser futura",
  })
  .refine(
    (p) =>
      !p.program_start_date || !p.program_end_date || p.program_end_date >= p.program_start_date,
    { message: "El término del programa no puede ser anterior al inicio" },
  );
