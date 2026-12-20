import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  PERIMETERS,
  Row,
  SKINFOLDS,
  calcBMI,
  faulkner,
  jacksonPollock,
  sumSkinfolds,
} from "@/features/measurements/calculations";
import { CompRow, ComparativeTable } from "@/features/measurements/components/comparative-table";
import { todayISO } from "@/features/measurements/utils";
import type { Patient } from "@/features/patients/api";
import { useGoal, useSport } from "@/features/catalogs/use-catalog-item";
import { LOGO_URL } from "@/lib/assets";
import { formatDateShort } from "@/lib/dates";
import { fetchImageAsDataUrl, lastTableEndY } from "@/lib/pdf";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Download, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export function ComparativeView({ rows, patient }: { rows: Row[]; patient: Patient | null }) {
  const goalOf = useGoal();
  const sportOf = useSport();
  const sorted = useMemo(
    () => [...rows].sort((a, b) => a.measurement_date.localeCompare(b.measurement_date)),
    [rows],
  );

  const [downloading, setDownloading] = useState(false);

  if (sorted.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          Aún no hay datos para comparar.
        </CardContent>
      </Card>
    );
  }

  const enriched = sorted.map((r) => ({
    row: r,
    bmi: calcBMI(r.weight_kg, r.height_cm),
    sum: sumSkinfolds(r),
    fat: faulkner(r),
    jp: jacksonPollock(r),
  }));

  const generales: CompRow[] = [
    { key: "weight_kg", label: "Peso", unit: "kg", digits: 1 },
    { key: "height_cm", label: "Talla", unit: "cm", digits: 1 },
    { key: "__bmi", label: "IMC", digits: 1 },
  ];
  const perimetros: CompRow[] = PERIMETERS.map((p) => ({
    key: p.key as string,
    label: p.label,
    unit: "cm",
    digits: 1,
  }));
  const pliegues: CompRow[] = [
    ...SKINFOLDS.map((s) => ({ key: s.key as string, label: s.label, unit: "mm", digits: 1 })),
    { key: "__sum", label: "Sumatoria pliegues", unit: "mm", digits: 1 },
  ];
  const composicion: CompRow[] = [
    { key: "__fat", label: "Masa grasa (Faulkner)", unit: "%", digits: 2 },
    { key: "__jp", label: "% grasa (J&P 7)", unit: "%", digits: 2 },
  ];

  function cellValue(e: (typeof enriched)[number], key: string): number | null {
    if (key === "__bmi") return e.bmi;
    if (key === "__sum") return e.sum > 0 ? e.sum : null;
    if (key === "__fat") return e.fat;
    if (key === "__jp") return e.jp;
    const v = e.row[key as keyof Row];
    return typeof v === "number" ? v : null;
  }

  const groups: {
    title: string;
    rowsDef: CompRow[];
    color: string;
    rgb: [number, number, number];
  }[] = [
    { title: "Datos generales", rowsDef: generales, color: "#ef4444", rgb: [239, 68, 68] },
    { title: "Perímetros", rowsDef: perimetros, color: "#22c55e", rgb: [34, 197, 94] },
    { title: "Pliegues", rowsDef: pliegues, color: "#3b82f6", rgb: [59, 130, 246] },
    { title: "Composición corporal", rowsDef: composicion, color: "#eab308", rgb: [234, 179, 8] },
  ];

  async function downloadPdf() {
    try {
      setDownloading(true);
      const logoDataUrl = await fetchImageAsDataUrl(LOGO_URL);
      const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();

      // Header (top-left): logo + name
      const headerY = 30;
      const logoSize = 44;
      // green badge behind logo
      doc.setFillColor(30, 50, 17);
      doc.roundedRect(40, headerY, logoSize, logoSize, 6, 6, "F");
      doc.addImage(logoDataUrl, "PNG", 44, headerY + 4, logoSize - 8, logoSize - 8);
      doc.setTextColor(20, 20, 20);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("Lic. Diego Rivera", 40 + logoSize + 12, headerY + 20);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(90, 90, 90);
      doc.text("Nutricionista Deportivo", 40 + logoSize + 12, headerY + 36);

      // Title (centered)
      doc.setTextColor(20, 20, 20);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.text("Medidas antropométricas", pageW / 2, headerY + 28, { align: "center" });

      // Patient info block
      const y = headerY + logoSize + 20;
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.5);
      doc.line(40, y - 8, pageW - 40, y - 8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(20, 20, 20);
      const patientName = patient?.full_name?.trim() || "—";
      const sport = sportOf(patient?.sport)?.name ?? "—";
      const goal = goalOf(patient?.goal)?.name ?? "—";
      doc.text("Paciente:", 40, y + 8);
      doc.setFont("helvetica", "normal");
      doc.text(patientName, 105, y + 8);
      doc.setFont("helvetica", "bold");
      doc.text("Deporte:", 40, y + 26);
      doc.setFont("helvetica", "normal");
      doc.text(sport, 105, y + 26);
      doc.setFont("helvetica", "bold");
      doc.text("Objetivo:", 40, y + 44);
      doc.setFont("helvetica", "normal");
      const goalLines = doc.splitTextToSize(goal, pageW - 40 - 105);
      doc.text(goalLines, 105, y + 44);

      let cursorY = y + 44 + Math.max(18, goalLines.length * 12) + 10;

      // Tables per group
      const dateHeaders = enriched.map((e) => formatDateShort(e.row.measurement_date));

      for (const g of groups) {
        const head = [["Indicador", ...dateHeaders]];
        const body = g.rowsDef.map((r) => {
          const values = enriched.map((e) => cellValue(e, r.key));
          const cells = values.map((v) => {
            if (v == null) return "—";
            return `${v.toFixed(r.digits ?? 1)}${r.unit ? " " + r.unit : ""}`;
          });
          const label = r.unit ? `${r.label} (${r.unit})` : r.label;
          return [label, ...cells];
        });

        // Section title bar
        if (cursorY > pageH - 120) {
          doc.addPage();
          cursorY = 40;
        }
        doc.setFillColor(g.rgb[0], g.rgb[1], g.rgb[2]);
        doc.rect(40, cursorY, 4, 16, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(20, 20, 20);
        doc.text(g.title, 52, cursorY + 12);
        cursorY += 20;

        autoTable(doc, {
          startY: cursorY,
          head,
          body,
          styles: { fontSize: 9, cellPadding: 5, textColor: [30, 30, 30] },
          headStyles: {
            fillColor: g.rgb,
            textColor: [255, 255, 255],
            fontStyle: "bold",
            halign: "center",
          },
          bodyStyles: { halign: "center" },
          columnStyles: { 0: { halign: "left", fontStyle: "bold", cellWidth: 160 } },
          alternateRowStyles: { fillColor: [248, 248, 248] },
          margin: { left: 40, right: 40, bottom: 60 },
          theme: "grid",
        });

        cursorY = lastTableEndY(doc) + 18;
      }

      // Footer on every page (bottom-right)
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setDrawColor(220, 220, 220);
        doc.line(40, pageH - 40, pageW - 40, pageH - 40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(30, 50, 17);
        doc.text("Lic. Diego Rivera", pageW - 40, pageH - 26, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(90, 90, 90);
        doc.text("Nutricionista Deportivo", pageW - 40, pageH - 14, { align: "right" });
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Página ${i} de ${pageCount}`, 40, pageH - 18);
      }

      const safeName = (patientName || "paciente").replace(/[^\p{L}\p{N}\-_]+/gu, "_");
      doc.save(`medidas-antropometricas-${safeName}-${todayISO()}.pdf`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "No se pudo generar el PDF";
      toast.error(msg);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-end">
        <Button onClick={downloadPdf} disabled={downloading}>
          {downloading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          Descargar PDF
        </Button>
      </div>
      {groups.map((g) => (
        <ComparativeTable
          key={g.title}
          title={g.title}
          rowsDef={g.rowsDef}
          entries={enriched}
          color={g.color}
          cellValue={cellValue}
        />
      ))}
    </div>
  );
}
