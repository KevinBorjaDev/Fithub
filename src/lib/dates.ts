// Las fechas de la BD son `date` ("YYYY-MM-DD"). Se fija la hora a medianoche local para
// que `new Date` no las corra un día por la zona horaria.
function parseDateOnly(d: string): Date {
  return new Date(d + "T00:00:00");
}

/** "08 dic. 2026", o "—" si no hay fecha o no es válida. */
export function formatDateShort(d: string | null): string {
  if (!d) return "—";
  const parsed = parseDateOnly(d);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" });
}

/** "08 de diciembre de 2026"; si la fecha no es válida devuelve el texto tal cual. */
export function formatDateLong(d: string): string {
  const parsed = parseDateOnly(d);
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" });
}

/** Fecha de hoy en Lima como "YYYY-MM-DD", sin importar la zona horaria del navegador. */
export function todayInLima(): string {
  const now = new Date();
  const lima = new Date(now.toLocaleString("en-US", { timeZone: "America/Lima" }));
  const y = lima.getFullYear();
  const m = String(lima.getMonth() + 1).padStart(2, "0");
  const d = String(lima.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
