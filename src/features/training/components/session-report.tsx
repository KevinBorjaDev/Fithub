import { QueryErrorState } from "@/components/query-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useGoal, useSport } from "@/features/catalogs/use-catalog-item";
import { usePatient } from "@/features/patients/queries";
import {
  deleteSessionHistoryEntry,
  type TrainingDay,
  type TrainingExercise,
  type TrainingPlan,
} from "@/features/training/api";
import { trainingKeys, useSessionHistory } from "@/features/training/queries";
import { useTrainingAccess } from "@/features/training/use-training-access";
import { LOGO_URL } from "@/lib/assets";
import { fetchImageAsDataUrl, lastTableEndY } from "@/lib/pdf";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Download, Loader2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

function drawSectionBar(
  doc: jsPDF,
  title: string,
  y: number,
  rgb: [number, number, number],
): number {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  doc.rect(40, y, 4, 16, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(20, 20, 20);
  doc.text(title, 52, y + 12);
  return y + 20;
}

export function SessionReport({
  plan,
  days,
  exercises,
  weeks: planWeeks,
}: {
  plan: TrainingPlan;
  days: TrainingDay[];
  exercises: TrainingExercise[];
  weeks: number[];
}) {
  const qc = useQueryClient();
  const { canDeleteHistory } = useTrainingAccess(plan);
  const { data: patient } = usePatient(plan.user_id);
  const goalOf = useGoal();
  const sportOf = useSport();
  const historyQuery = useSessionHistory(plan.id);
  const { data: history } = historyQuery;

  const deleteEntry = useMutation({
    mutationFn: deleteSessionHistoryEntry,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: trainingKeys.history(plan.id) });
      toast.success("Entrada eliminada");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Aggregate history per week (from saved sessions)
  const historyByWeek = useMemo(() => {
    const m = new Map<number, { load: number; days: Set<number>; count: number }>();
    for (const h of history ?? []) {
      const entry = m.get(h.week_number) ?? { load: 0, days: new Set<number>(), count: 0 };
      entry.load += Number(h.total_load) || 0;
      entry.days.add(h.day_number);
      entry.count += 1;
      m.set(h.week_number, entry);
    }
    return m;
  }, [history]);

  // Enlazado a la "Duración (semanas)" del mesociclo: mostramos exactamente
  // las semanas programadas por el administrador/nutricionista.
  const weeksToShow = useMemo(() => [...planWeeks].sort((a, b) => a - b), [planWeeks]);

  const plannedDaysCount = useMemo(() => {
    const configured = plan.days_per_week ?? null;
    if (configured && configured > 0) return Math.min(7, configured);
    return days.filter((d) => exercises.some((e) => e.day_id === d.id)).length;
  }, [days, exercises, plan.days_per_week]);

  // Comparativo día a día entre semanas: por cada día (Día 1, 2, ...), matriz ejercicio × semana con colores.
  const dayByDay = useMemo(() => {
    // Map<day_number, Map<week_number, { total_load, exercises: Map<exName, load> }>>
    const byDay = new Map<
      number,
      Map<number, { total: number; exMap: Map<string, number>; completed_at: string }>
    >();
    for (const h of history ?? []) {
      const exArr = Array.isArray(h.exercises) ? h.exercises : [];
      const exMap = new Map<string, number>();
      for (const e of exArr as Array<{
        exercise_name?: string;
        order_num?: number;
        load?: number;
      }>) {
        const key = `${e.order_num ?? 0}·${e.exercise_name ?? ""}`;
        exMap.set(key, (exMap.get(key) ?? 0) + (Number(e.load) || 0));
      }
      if (!byDay.has(h.day_number)) byDay.set(h.day_number, new Map());
      const wm = byDay.get(h.day_number)!;
      const existing = wm.get(h.week_number);
      // If duplicates same week/day, keep the latest by completed_at
      if (!existing || new Date(h.completed_at) > new Date(existing.completed_at)) {
        wm.set(h.week_number, {
          total: Number(h.total_load) || 0,
          exMap,
          completed_at: h.completed_at,
        });
      }
    }
    return byDay;
  }, [history]);

  const cellClass = (curr: number, prev: number | null) => {
    if (prev === null) return "";
    if (curr > prev) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    if (curr < prev) return "bg-red-500/15 text-red-700 dark:text-red-300";
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
  };

  const [downloadingPdf, setDownloadingPdf] = useState(false);

  async function downloadReportPdf() {
    try {
      setDownloadingPdf(true);
      const logoDataUrl = await fetchImageAsDataUrl(LOGO_URL);
      const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();

      // Header
      const headerY = 30;
      const logoSize = 44;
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

      doc.setTextColor(20, 20, 20);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.text("Plan de entrenamiento", pageW / 2, headerY + 28, { align: "center" });

      // Patient & plan info
      const y = headerY + logoSize + 20;
      doc.setDrawColor(220, 220, 220);
      doc.line(40, y - 8, pageW - 40, y - 8);
      const patientName = patient?.full_name?.trim() || "—";
      const sport = sportOf(patient?.sport)?.name ?? "—";
      const goal = goalOf(patient?.goal)?.name ?? "—";
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("Paciente:", 40, y + 8);
      doc.setFont("helvetica", "normal");
      doc.text(patientName, 110, y + 8);
      doc.setFont("helvetica", "bold");
      doc.text("Deporte:", 40, y + 26);
      doc.setFont("helvetica", "normal");
      doc.text(sport, 110, y + 26);
      doc.setFont("helvetica", "bold");
      doc.text("Objetivo:", 40, y + 44);
      doc.setFont("helvetica", "normal");
      const goalLines = doc.splitTextToSize(goal, pageW / 2 - 110);
      doc.text(goalLines, 110, y + 44);

      // Right column: plan info
      const rx = pageW / 2 + 20;
      doc.setFont("helvetica", "bold");
      doc.text("Plan:", rx, y + 8);
      doc.setFont("helvetica", "normal");
      doc.text(plan.title || "—", rx + 70, y + 8);
      doc.setFont("helvetica", "bold");
      doc.text("Duración:", rx, y + 26);
      doc.setFont("helvetica", "normal");
      doc.text(`${plan.weeks_count} semanas`, rx + 70, y + 26);
      doc.setFont("helvetica", "bold");
      doc.text("Días/semana:", rx, y + 44);
      doc.setFont("helvetica", "normal");
      doc.text(`${plannedDaysCount}`, rx + 90, y + 44);
      doc.setFont("helvetica", "bold");
      doc.text("Inicio:", rx, y + 62);
      doc.setFont("helvetica", "normal");
      doc.text(plan.start_date ?? "—", rx + 70, y + 62);

      let cursorY = y + 44 + Math.max(24, goalLines.length * 12) + 12;
      cursorY = Math.max(cursorY, y + 62 + 20);

      // Section: Comparativo semana a semana
      cursorY = drawSectionBar(doc, "Comparativo semana a semana", cursorY, [30, 50, 17]);
      const weekHead = [
        ["Semana", "Días programados", "Días guardados", "Carga total (kg·rep)", "Δ vs anterior"],
      ];
      const weekBody = weeksToShow.map((w) => {
        const entry = historyByWeek.get(w);
        const load = entry?.load ?? 0;
        const daysDone = entry?.days.size ?? 0;
        const prev = w > 1 ? (historyByWeek.get(w - 1)?.load ?? 0) : 0;
        const delta = load - prev;
        const deltaStr =
          prev === 0 || load === 0
            ? "—"
            : `${delta > 0 ? "▲ +" : delta < 0 ? "▼ " : "= "}${Math.abs(delta).toLocaleString()}`;
        return [
          `Semana ${w}`,
          `${plannedDaysCount}`,
          `${daysDone}/${plannedDaysCount}`,
          load.toLocaleString(),
          deltaStr,
        ];
      });
      autoTable(doc, {
        startY: cursorY,
        head: weekHead,
        body: weekBody,
        styles: { fontSize: 9, cellPadding: 5, textColor: [30, 30, 30] },
        headStyles: {
          fillColor: [30, 50, 17],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          halign: "center",
        },
        bodyStyles: { halign: "center" },
        columnStyles: { 0: { halign: "left", fontStyle: "bold" } },
        alternateRowStyles: { fillColor: [248, 248, 248] },
        margin: { left: 40, right: 40, bottom: 60 },
        theme: "grid",
        didParseCell: (data) => {
          if (data.section !== "body" || data.column.index !== 4) return;
          const raw = String(data.cell.raw ?? "");
          if (raw.startsWith("▲")) data.cell.styles.textColor = [21, 128, 61];
          else if (raw.startsWith("▼")) data.cell.styles.textColor = [185, 28, 28];
          else if (raw.startsWith("=")) data.cell.styles.textColor = [161, 98, 7];
        },
      });
      cursorY = lastTableEndY(doc) + 18;

      // Section: Comparativo día a día
      const dayNums = Array.from(dayByDay.keys()).sort((a, b) => a - b);
      for (const dayNum of dayNums) {
        const wm = dayByDay.get(dayNum)!;
        const weeksSorted = Array.from(wm.keys()).sort((a, b) => a - b);
        const exKeys = new Set<string>();
        for (const w of weeksSorted) for (const k of wm.get(w)!.exMap.keys()) exKeys.add(k);
        const exKeysArr = Array.from(exKeys).sort((a, b) => {
          const ao = Number(a.split("·")[0]) || 0;
          const bo = Number(b.split("·")[0]) || 0;
          return ao - bo;
        });

        if (cursorY > pageH - 140) {
          doc.addPage();
          cursorY = 40;
        }
        cursorY = drawSectionBar(
          doc,
          `Día ${dayNum} — comparativo entre semanas`,
          cursorY,
          [30, 50, 17],
        );

        const head = [["Ejercicio", ...weeksSorted.map((w) => `Sem ${w}`)]];
        const body: (string | number)[][] = exKeysArr.map((k) => {
          const name = k.split("·").slice(1).join("·") || "—";
          const cells = weeksSorted.map((w, idx) => {
            const curr = wm.get(w)!.exMap.get(k) ?? 0;
            const prevW = idx > 0 ? weeksSorted[idx - 1] : null;
            const prev = prevW !== null ? (wm.get(prevW)!.exMap.get(k) ?? 0) : null;
            if (!curr) return "—";
            if (prev === null) return curr.toLocaleString();
            const arrow = curr > prev ? " ▲" : curr < prev ? " ▼" : " =";
            return `${curr.toLocaleString()}${arrow}`;
          });
          return [name, ...cells];
        });
        // Total row
        const totalRow: (string | number)[] = ["Total del día"];
        weeksSorted.forEach((w, idx) => {
          const curr = wm.get(w)!.total;
          const prevW = idx > 0 ? weeksSorted[idx - 1] : null;
          const prev = prevW !== null ? wm.get(prevW)!.total : null;
          const arrow = prev === null ? "" : curr > prev ? " ▲" : curr < prev ? " ▼" : " =";
          totalRow.push(`${curr.toLocaleString()}${arrow}`);
        });
        body.push(totalRow);

        autoTable(doc, {
          startY: cursorY,
          head,
          body,
          styles: { fontSize: 9, cellPadding: 5, textColor: [30, 30, 30] },
          headStyles: {
            fillColor: [30, 50, 17],
            textColor: [255, 255, 255],
            fontStyle: "bold",
            halign: "center",
          },
          bodyStyles: { halign: "center" },
          columnStyles: { 0: { halign: "left", fontStyle: "bold", cellWidth: 200 } },
          alternateRowStyles: { fillColor: [248, 248, 248] },
          margin: { left: 40, right: 40, bottom: 60 },
          theme: "grid",
          didParseCell: (data) => {
            if (data.section !== "body" || data.column.index === 0) return;
            const raw = String(data.cell.raw ?? "");
            if (raw.includes("▲")) {
              data.cell.styles.fillColor = [220, 252, 231];
              data.cell.styles.textColor = [21, 128, 61];
            } else if (raw.includes("▼")) {
              data.cell.styles.fillColor = [254, 226, 226];
              data.cell.styles.textColor = [185, 28, 28];
            } else if (raw.includes("=")) {
              data.cell.styles.fillColor = [254, 249, 195];
              data.cell.styles.textColor = [161, 98, 7];
            }
            if (data.row.index === body.length - 1) {
              data.cell.styles.fontStyle = "bold";
            }
          },
        });
        cursorY = lastTableEndY(doc) + 18;
      }

      // Footer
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
      const today = new Date().toISOString().slice(0, 10);
      doc.save(`reporte-entrenamiento-${safeName}-${today}.pdf`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "No se pudo generar el PDF";
      toast.error(msg);
    } finally {
      setDownloadingPdf(false);
    }
  }

  if (historyQuery.isError) {
    return <QueryErrorState query={historyQuery} title="No se pudo cargar el reporte" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={downloadReportPdf} disabled={downloadingPdf} variant="outline" size="sm">
          {downloadingPdf ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          Descargar PDF
        </Button>
      </div>
      {/* Comparativo semana a semana desde el historial guardado */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Comparativo semana a semana</CardTitle>
          <CardDescription>
            Carga total y días completados según las sesiones guardadas.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-2 text-left">Semana</th>
                <th className="p-2 text-center">Días programados</th>
                <th className="p-2 text-center">Progreso</th>
                <th className="p-2 text-center">Carga total (kg·rep)</th>
                <th className="p-2 text-center">Δ vs sem. anterior</th>
              </tr>
            </thead>
            <tbody>
              {weeksToShow.map((w) => {
                const entry = historyByWeek.get(w);
                const load = entry?.load ?? 0;
                const daysDone = entry?.days.size ?? 0;
                const pct =
                  plannedDaysCount === 0
                    ? 0
                    : Math.min(100, Math.round((daysDone / plannedDaysCount) * 100));
                const prev = w > 1 ? (historyByWeek.get(w - 1)?.load ?? 0) : 0;
                const delta = load - prev;
                const deltaColor =
                  prev === 0 || load === 0
                    ? "text-muted-foreground"
                    : delta > 0
                      ? "text-emerald-700 dark:text-emerald-300"
                      : delta < 0
                        ? "text-red-700 dark:text-red-300"
                        : "text-amber-700 dark:text-amber-300";
                return (
                  <tr
                    key={w}
                    className={`border-t ${w === (plan.current_week ?? 1) ? "bg-primary/5" : ""}`}
                  >
                    <td className="p-2 font-medium">
                      Semana {w}
                      {w === (plan.current_week ?? 1) && (
                        <Badge variant="secondary" className="ml-2 text-[10px]">
                          actual
                        </Badge>
                      )}
                    </td>
                    <td className="p-2 text-center">{plannedDaysCount}</td>
                    <td className="p-2 text-center">
                      <div className="flex items-center gap-2">
                        <Progress value={pct} className="h-2 flex-1" />
                        <span className="tabular-nums text-xs w-10 text-right">{pct}%</span>
                      </div>
                    </td>
                    <td className="p-2 text-center tabular-nums">{load.toLocaleString()}</td>
                    <td className={`p-2 text-center tabular-nums ${deltaColor}`}>
                      {prev === 0 || load === 0
                        ? "—"
                        : `${delta > 0 ? "▲ +" : delta < 0 ? "▼ " : "= "}${Math.abs(delta).toLocaleString()}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Comparativo día a día entre semanas */}
      {Array.from(dayByDay.keys())
        .sort((a, b) => a - b)
        .map((dayNum) => {
          const wm = dayByDay.get(dayNum)!;
          const weeksSorted = Array.from(wm.keys()).sort((a, b) => a - b);
          // Union de todos los ejercicios registrados en ese día en cualquier semana
          const exKeys = new Set<string>();
          for (const w of weeksSorted) for (const k of wm.get(w)!.exMap.keys()) exKeys.add(k);
          const exKeysArr = Array.from(exKeys).sort((a, b) => {
            const ao = Number(a.split("·")[0]) || 0;
            const bo = Number(b.split("·")[0]) || 0;
            return ao - bo;
          });
          return (
            <Card key={dayNum}>
              <CardHeader>
                <CardTitle className="text-base">
                  Día {dayNum} — comparativo entre semanas
                </CardTitle>
                <CardDescription>
                  Verde: subió · Rojo: bajó · Amarillo: igual (vs. semana anterior del mismo día).
                </CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="p-2 text-left">Ejercicio</th>
                      {weeksSorted.map((w) => (
                        <th key={w} className="p-2 text-center">
                          Sem {w}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {exKeysArr.map((k) => {
                      const name = k.split("·").slice(1).join("·") || "—";
                      return (
                        <tr key={k} className="border-t">
                          <td className="p-2 font-medium">{name}</td>
                          {weeksSorted.map((w, idx) => {
                            const curr = wm.get(w)!.exMap.get(k) ?? 0;
                            const prevW = idx > 0 ? weeksSorted[idx - 1] : null;
                            const prev = prevW !== null ? (wm.get(prevW)!.exMap.get(k) ?? 0) : null;
                            const cls = prev === null || curr === 0 ? "" : cellClass(curr, prev);
                            const arrow =
                              prev === null || curr === 0
                                ? ""
                                : curr > prev
                                  ? " ▲"
                                  : curr < prev
                                    ? " ▼"
                                    : " =";
                            return (
                              <td key={w} className={`p-2 text-center tabular-nums ${cls}`}>
                                {curr ? curr.toLocaleString() : "—"}
                                {arrow}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                    <tr className="border-t bg-muted/30 font-semibold">
                      <td className="p-2">Total del día</td>
                      {weeksSorted.map((w, idx) => {
                        const curr = wm.get(w)!.total;
                        const prevW = idx > 0 ? weeksSorted[idx - 1] : null;
                        const prev = prevW !== null ? wm.get(prevW)!.total : null;
                        const cls = prev === null ? "" : cellClass(curr, prev);
                        const arrow =
                          prev === null ? "" : curr > prev ? " ▲" : curr < prev ? " ▼" : " =";
                        return (
                          <td key={w} className={`p-2 text-center tabular-nums ${cls}`}>
                            {curr.toLocaleString()}
                            {arrow}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>
          );
        })}

      {/* Historial detallado de sesiones guardadas */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Historial de sesiones guardadas</CardTitle>
          <CardDescription>
            Cada día completado queda registrado aquí automáticamente.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {(history ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Aún no hay sesiones guardadas.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-2 text-left">Semana</th>
                  <th className="p-2 text-left">Día</th>
                  <th className="p-2 text-center">Ejercicios</th>
                  <th className="p-2 text-center">Carga (kg·rep)</th>
                  <th className="p-2 text-left">Fecha</th>
                  <th className="p-2"></th>
                </tr>
              </thead>
              <tbody>
                {(history ?? []).map((h) => {
                  const exArr = Array.isArray(h.exercises) ? h.exercises : [];
                  return (
                    <tr key={h.id} className="border-t">
                      <td className="p-2">S{h.week_number}</td>
                      <td className="p-2">Día {h.day_number}</td>
                      <td className="p-2 text-center">{exArr.length}</td>
                      <td className="p-2 text-center tabular-nums">
                        {Number(h.total_load).toLocaleString()}
                      </td>
                      <td className="p-2 text-muted-foreground text-xs">
                        {new Date(h.completed_at).toLocaleString()}
                      </td>
                      <td className="p-2 text-right">
                        {canDeleteHistory && (
                          <Button
                            aria-label="Eliminar sesión del reporte"
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              if (confirm("¿Eliminar esta entrada del historial?"))
                                deleteEntry.mutate(h.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
