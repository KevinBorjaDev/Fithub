import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { type AnswerValue } from "@/features/surveys/api";
import { Question } from "@/features/surveys/sections";
import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";

export function QuestionRow({
  index,
  question,
  answer,
  disabled,
  accent,
  status,
  onChange,
}: {
  index: number;
  question: Question;
  answer: AnswerValue;
  disabled: boolean;
  accent: string;
  status: "idle" | "pending" | "saving" | "saved" | "error";
  onChange: (patch: Partial<AnswerValue>) => void;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1.2fr] gap-3 md:gap-4 p-4 md:p-5 items-start">
      <div>
        <Label className="text-sm text-foreground leading-snug flex items-start gap-2">
          <span className="text-xs font-semibold" style={{ color: accent }}>
            {index}.
          </span>
          <span className="flex-1">{question.label}</span>
          <SaveIndicator status={status} />
        </Label>
      </div>

      <div className="min-w-[160px]">
        {question.commentOnly ? (
          <div className="text-xs text-muted-foreground italic pt-2">Solo comentario</div>
        ) : question.kind === "scale" ? (
          <Select
            value={answer.value !== undefined ? String(answer.value) : ""}
            onValueChange={(v) => onChange({ value: Number(v) })}
            disabled={disabled}
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder="1 - 10" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Select
            value={(answer.value as string) ?? ""}
            onValueChange={(v) => onChange({ value: v })}
            disabled={disabled}
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Sí / No" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="si">Sí</SelectItem>
              <SelectItem value="no">No</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      <Textarea
        placeholder="Comentarios…"
        value={answer.comment ?? ""}
        onChange={(e) => onChange({ comment: e.target.value })}
        disabled={disabled}
        className="min-h-[70px] resize-y"
      />
    </div>
  );
}

function SaveIndicator({ status }: { status: "idle" | "pending" | "saving" | "saved" | "error" }) {
  if (status === "saving" || status === "pending") {
    return (
      <Loader2
        className="h-4 w-4 animate-spin text-muted-foreground shrink-0"
        aria-label="Guardando"
      />
    );
  }
  if (status === "saved") {
    return <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-label="Guardado" />;
  }
  if (status === "error") {
    return (
      <CircleAlert className="h-4 w-4 text-destructive shrink-0" aria-label="Error al guardar" />
    );
  }
  return <span className="h-4 w-4 shrink-0" aria-hidden />;
}
