/** Mensaje legible de un error desconocido, con un texto de respaldo. */
export function errorMessage(err: unknown, fallback = "Ocurrió un error inesperado"): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message;
  }
  return fallback;
}
