import type { jsPDF } from "jspdf";
import type { Table } from "jspdf-autotable";

/**
 * Coordenada Y donde terminó la última tabla dibujada con `autoTable`.
 * jspdf-autotable la guarda en `doc.lastAutoTable`, pero no lo declara en sus tipos.
 */
export function lastTableEndY(doc: jsPDF): number {
  return (doc as jsPDF & { lastAutoTable?: Table }).lastAutoTable?.finalY ?? 0;
}

/** Descarga una imagen (p. ej. el logo) como data URL para incrustarla en un PDF. */
export async function fetchImageAsDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("No se pudo cargar el logo");
  const blob = await res.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Error leyendo el logo"));
    reader.readAsDataURL(blob);
  });
}
