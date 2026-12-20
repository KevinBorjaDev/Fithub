import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useSport } from "@/features/catalogs/use-catalog-item";
import type { Patient } from "@/features/patients/api";
import { ProfileAvatar } from "@/features/profiles/components/profile-avatar";
import { differenceInCalendarDays, format, isSameDay, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { AlertTriangle, CalendarClock, CalendarDays, Pencil } from "lucide-react";
import { useMemo, useState } from "react";

export function ConsultationCalendar({
  patients,
  onEdit,
}: {
  patients: Patient[];
  /** Sin `onEdit` (usuario sin patients.edit) el calendario es solo de lectura. */
  onEdit?: (p: Patient) => void;
}) {
  const sport = useSport();
  const [month, setMonth] = useState<Date>(new Date());
  const [selected, setSelected] = useState<Date | undefined>(new Date());

  const consultationDays = useMemo(() => {
    return patients
      .filter((p) => p.next_consultation_date)
      .map((p) => parseISO(p.next_consultation_date!));
  }, [patients]);

  const dayPatients = useMemo(() => {
    if (!selected) return [];
    return patients.filter(
      (p) => p.next_consultation_date && isSameDay(parseISO(p.next_consultation_date), selected),
    );
  }, [patients, selected]);

  const endingSoon = useMemo(() => {
    const today = new Date();
    return patients
      .filter((p) => p.program_end_date)
      .map((p) => ({
        p,
        days: differenceInCalendarDays(parseISO(p.program_end_date!), today),
      }))
      .filter((x) => x.days >= 0 && x.days <= 5)
      .sort((a, b) => a.days - b.days);
  }, [patients]);

  return (
    <Card style={{ boxShadow: "var(--shadow-elegant)" }}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">Agenda de consultas</CardTitle>
        </div>
        <CardDescription>
          Próximas consultas de cada paciente. Alerta cuando faltan 5 días o menos para finalizar el
          programa.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {endingSoon.length > 0 && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-destructive">
              <AlertTriangle className="h-4 w-4" />
              Programas por finalizar
            </div>
            <ul className="text-sm space-y-1">
              {endingSoon.map(({ p, days }) => (
                <li key={p.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    {onEdit ? (
                      <button className="font-medium hover:underline" onClick={() => onEdit(p)}>
                        {p.full_name ?? p.email ?? "Paciente"}
                      </button>
                    ) : (
                      <span className="font-medium">{p.full_name ?? p.email ?? "Paciente"}</span>
                    )}{" "}
                    <span className="text-muted-foreground">
                      · finaliza {format(parseISO(p.program_end_date!), "d MMM", { locale: es })}
                    </span>
                  </span>
                  <Badge variant="destructive" className="text-[10px]">
                    {days === 0 ? "hoy" : `en ${days} d`}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <div className="flex justify-center md:justify-start">
            <Calendar
              mode="single"
              selected={selected}
              onSelect={setSelected}
              month={month}
              onMonthChange={setMonth}
              locale={es}
              modifiers={{ consultation: consultationDays }}
              modifiersClassNames={{
                consultation:
                  "relative after:content-[''] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-1 after:rounded-full after:bg-primary",
              }}
              className="rounded-md border pointer-events-auto"
            />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2 text-sm font-medium">
              <CalendarClock className="h-4 w-4 text-primary" />
              {selected
                ? format(selected, "EEEE d 'de' MMMM", { locale: es })
                : "Selecciona un día"}
            </div>
            {dayPatients.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin consultas agendadas este día.</p>
            ) : (
              <ul className="space-y-2">
                {dayPatients.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center gap-3 rounded-lg border border-border/60 p-2"
                  >
                    <ProfileAvatar profile={p} className="h-8 w-8" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {p.full_name ?? "Sin nombre"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {format(parseISO(p.next_consultation_date!), "HH:mm")} h ·{" "}
                        {sport(p.sport)?.name ?? "—"}
                      </div>
                    </div>
                    {onEdit && (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Editar a ${p.full_name ?? p.email ?? "paciente"}`}
                        onClick={() => onEdit(p)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 text-xs text-muted-foreground">
              Total con consulta agendada:{" "}
              <span className="font-medium text-foreground">{consultationDays.length}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
