import type { jsPDF } from "jspdf";
import type { Table } from "jspdf-autotable";

/**
 * Coordenada Y donde terminó la última tabla dibujada con `autoTable`.
 * jspdf-autotable la guarda en `doc.lastAutoTable`, pero no lo declara en sus tipos.
 */
export function lastTableEndY(doc: jsPDF): number {
  return (doc as jsPDF & { lastAutoTable?: Table }).lastAutoTable?.finalY ?? 0;
}
