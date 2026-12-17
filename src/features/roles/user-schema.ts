import { z } from "zod";

/** Datos de un usuario del equipo. Las mismas reglas que valida la Edge Function create-user. */
export const userDataSchema = z.object({
  fullName: z.string().trim().min(1, "Escribe el nombre").max(120, "El nombre es demasiado largo"),
  email: z.string().trim().email("Escribe un correo válido").max(255),
});
