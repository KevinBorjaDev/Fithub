import { useGoal } from "@/features/catalogs/use-catalog-item";
import { useGoalHistory } from "@/features/patients/queries";
import { formatDateShort } from "@/lib/dates";
import { format, parseISO } from "date-fns";

/** Cambios de objetivo de un paciente, del más reciente al más antiguo. */
export function GoalHistory({ patientId }: { patientId: string }) {
  const { data: history = [] } = useGoalHistory(patientId);
  const goal = useGoal();
  if (history.length === 0) return null;
  return (
    <div>
      <span className="text-xs font-medium text-muted-foreground">Historial de objetivos</span>
      <ul className="mt-1 max-h-32 divide-y divide-border overflow-y-auto rounded-md border text-xs">
        {history.map((h) => (
          <li key={h.id} className="flex items-center gap-2 px-2 py-1.5">
            <span className="w-24 shrink-0 text-muted-foreground">
              {formatDateShort(format(parseISO(h.changed_at), "yyyy-MM-dd"))}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">
              {goal(h.goal)?.name ?? "Sin objetivo"}
            </span>
            <span className="max-w-32 shrink-0 truncate text-muted-foreground">
              {h.changed_by_profile?.full_name ?? (h.changed_by ? "Equipo" : "Sistema")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
