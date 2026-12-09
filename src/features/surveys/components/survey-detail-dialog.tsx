import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Profile } from "@/features/profiles/api";
import type { MonthlySurvey } from "@/features/surveys/api";
import { SURVEY_SECTIONS } from "@/features/surveys/sections";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { FileText } from "lucide-react";

export type PatientRow = Profile;
export type SurveyRow = MonthlySurvey;

export function SurveyDetailDialog({
  data,
  onClose,
}: {
  data: { patient: PatientRow; survey: SurveyRow } | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!data} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {data?.patient.full_name ?? data?.patient.email}
          </DialogTitle>
          <DialogDescription>
            Encuesta enviada el{" "}
            {data?.survey.completed_at
              ? format(parseISO(data.survey.completed_at), "d 'de' MMMM yyyy", { locale: es })
              : "—"}
          </DialogDescription>
        </DialogHeader>
        {data && (
          <div className="space-y-5">
            {SURVEY_SECTIONS.map((section) => (
              <div
                key={section.id}
                className="rounded-lg border"
                style={{ borderColor: section.color }}
              >
                <div
                  className="px-4 py-2 border-b flex items-center gap-2 font-medium"
                  style={{ background: `${section.color}12`, color: section.color }}
                >
                  <section.icon className="h-4 w-4" />
                  {section.title}
                </div>
                <div className="divide-y">
                  {section.questions.map((q, idx) => {
                    const a = data.survey.answers?.[q.key] ?? {};
                    return (
                      <div key={q.key} className="p-3 text-sm">
                        <div className="text-foreground">
                          <span
                            className="text-xs font-semibold mr-1.5"
                            style={{ color: section.color }}
                          >
                            {idx + 1}.
                          </span>
                          {q.label}
                        </div>
                        {!q.commentOnly && (
                          <div className="mt-1.5">
                            <span className="text-xs uppercase tracking-wider text-muted-foreground mr-2">
                              Respuesta:
                            </span>
                            <Badge variant="secondary">
                              {a.value === undefined || a.value === null || a.value === ""
                                ? "—"
                                : q.kind === "yesno"
                                  ? String(a.value).toLowerCase() === "si"
                                    ? "Sí"
                                    : "No"
                                  : String(a.value)}
                            </Badge>
                          </div>
                        )}
                        {(a.comment ?? "").trim() ? (
                          <div className="mt-1.5 text-muted-foreground whitespace-pre-wrap">
                            <span className="text-xs uppercase tracking-wider mr-2">
                              Comentario:
                            </span>
                            {a.comment}
                          </div>
                        ) : q.commentOnly ? (
                          <div className="mt-1.5 text-xs italic text-muted-foreground">
                            Sin comentario
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
