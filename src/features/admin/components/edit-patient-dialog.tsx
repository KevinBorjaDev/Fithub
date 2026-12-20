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
import { patientSchema } from "@/features/admin/patient-schema";
import { updatePatient, type Patient } from "@/features/patients/api";
import { UserStatusSelect } from "@/features/profiles/components/user-status";
import { profileKeys } from "@/features/profiles/queries";
import { errorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { firstIssue } from "@/lib/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addDays, format, parseISO } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";

/** Datos, programa y estado de un paciente. */
export function EditPatientDialog({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState(patient);

  const save = useMutation({
    mutationFn: updatePatient,
    onSuccess: () => {
      toast.success("Paciente actualizado");
      qc.invalidateQueries({ queryKey: profileKeys.all });
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const submit = () => {
    const res = patientSchema.safeParse(draft);
    if (!res.success) {
      toast.error(firstIssue(res.error));
      return;
    }
    save.mutate(draft);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar paciente</DialogTitle>
          <DialogDescription>{patient.email}</DialogDescription>
        </DialogHeader>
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
                // En hora local: la BD la devuelve en UTC.
                draft.next_consultation_date
                  ? format(parseISO(draft.next_consultation_date), "yyyy-MM-dd'T'HH:mm")
                  : ""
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
          <Field label="Estado" className="col-span-2">
            <UserStatusSelect
              label="Estado"
              value={draft.status}
              onChange={(status) => setDraft({ ...draft, status })}
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending ? "Guardando…" : "Guardar"}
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
