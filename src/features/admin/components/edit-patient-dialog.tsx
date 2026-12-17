import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { patientSchema } from "@/features/admin/patient-schema";
import { type Profile } from "@/features/profiles/api";
import { cn } from "@/lib/utils";
import { firstIssue } from "@/lib/validation";
import { addDays, format, parseISO } from "date-fns";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function EditPatientDialog({
  patient,
  onClose,
  onSave,
  saving,
}: {
  patient: Profile | null;
  onClose: () => void;
  onSave: (p: Profile) => void;
  saving: boolean;
}) {
  const [draft, setDraft] = useState<Profile | null>(patient);

  const submit = () => {
    if (!draft) return;
    const res = patientSchema.safeParse(draft);
    if (!res.success) {
      toast.error(firstIssue(res.error));
      return;
    }
    onSave(draft);
  };

  useEffect(() => {
    setDraft(patient);
  }, [patient]);

  return (
    <Dialog open={!!patient} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar paciente</DialogTitle>
          <DialogDescription>{patient?.email}</DialogDescription>
        </DialogHeader>
        {draft && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nombre completo" className="col-span-2">
              <Input
                value={draft.full_name ?? ""}
                onChange={(e) => setDraft({ ...draft, full_name: e.target.value })}
              />
            </Field>
            <Field label="Fecha de nacimiento">
              <Input
                type="date"
                value={draft.birth_date ?? ""}
                onChange={(e) => setDraft({ ...draft, birth_date: e.target.value || null })}
              />
            </Field>
            <Field label="Deporte">
              <Input
                value={draft.sport ?? ""}
                onChange={(e) => setDraft({ ...draft, sport: e.target.value || null })}
              />
            </Field>
            <Field label="Talla (cm)">
              <Input
                type="number"
                value={draft.height_cm ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, height_cm: e.target.value ? Number(e.target.value) : null })
                }
              />
            </Field>
            <Field label="Peso (kg)">
              <Input
                type="number"
                step="0.1"
                value={draft.weight_kg ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, weight_kg: e.target.value ? Number(e.target.value) : null })
                }
              />
            </Field>
            <Field label="Objetivo" className="col-span-2">
              <Input
                value={draft.goal ?? ""}
                onChange={(e) => setDraft({ ...draft, goal: e.target.value || null })}
              />
            </Field>
            <Field label="Inicio del programa">
              <Input
                type="date"
                value={draft.program_start_date ?? ""}
                onChange={(e) => {
                  const start = e.target.value || null;
                  const end = start ? format(addDays(parseISO(start), 30), "yyyy-MM-dd") : null;
                  setDraft({ ...draft, program_start_date: start, program_end_date: end });
                }}
              />
            </Field>
            <Field label="Término del programa">
              <Input
                type="date"
                value={draft.program_end_date ?? ""}
                onChange={(e) => setDraft({ ...draft, program_end_date: e.target.value || null })}
              />
            </Field>
            <Field label="Próxima consulta" className="col-span-2">
              <Input
                type="datetime-local"
                value={
                  draft.next_consultation_date ? draft.next_consultation_date.slice(0, 16) : ""
                }
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    next_consultation_date: e.target.value
                      ? new Date(e.target.value).toISOString()
                      : null,
                  })
                }
              />
            </Field>
            <Field label="Acceso a la plataforma" className="col-span-2">
              <div className="flex items-center gap-3 rounded-md border border-border/60 p-2">
                <Switch
                  checked={draft.is_active}
                  onCheckedChange={(v) => setDraft({ ...draft, is_active: v })}
                />
                <span className="text-sm">
                  {draft.is_active ? "Activo — puede acceder" : "Inactivo — acceso bloqueado"}
                </span>
              </div>
            </Field>
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Guardando…" : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  // <label> envuelve al control para asociarlos sin ids: un clic en el texto enfoca el
  // campo y los lectores de pantalla lo anuncian.
  return (
    <label className={cn("block", className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
