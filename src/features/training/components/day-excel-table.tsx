import { Button } from "@/components/ui/button";
import {
  type TrainingExercise,
  type TrainingPlan,
  type TrainingSet,
} from "@/features/training/api";
import { ExcelExerciseRow } from "@/features/training/components/exercise-row";
import { useTrainingAccess } from "@/features/training/use-training-access";
import { Plus } from "lucide-react";
import { Fragment } from "react";

export function DayExcelTable({
  plan,
  exercises,
  sets,
  canEdit,
  onAddExercise,
  adding,
}: {
  plan: TrainingPlan;
  exercises: TrainingExercise[];
  sets: TrainingSet[];
  canEdit: boolean;
  onAddExercise: () => void;
  adding: boolean;
}) {
  const { canDelete } = useTrainingAccess(plan);
  const dayLoad = exercises.reduce((acc, ex) => {
    const es = sets.filter((s) => s.exercise_id === ex.id);
    return acc + es.reduce((a, s) => a + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);
  }, 0);
  const totalCols = canDelete ? 20 : 19;
  return (
    <div className="rounded-lg border overflow-x-auto bg-card">
      <table className="min-w-[1800px] w-full text-xs border-collapse">
        <thead>
          <tr className="bg-primary text-primary-foreground">
            <th rowSpan={2} className="border border-primary-foreground/30 p-1 w-10">
              #
            </th>
            <th rowSpan={2} className="border border-primary-foreground/30 p-1">
              GRUPO MUSCULAR
            </th>
            <th rowSpan={2} className="border border-primary-foreground/30 p-1">
              EJERCICIO
            </th>
            <th rowSpan={2} className="border border-primary-foreground/30 p-1">
              COMENTARIO
            </th>
            <th rowSpan={2} className="border border-primary-foreground/30 p-1">
              LINK DEL EJERCICIO
            </th>
            <th rowSpan={2} className="border border-primary-foreground/30 p-1">
              SERIES
            </th>
            <th rowSpan={2} className="border border-primary-foreground/30 p-1">
              REPS
            </th>
            <th rowSpan={2} className="border border-primary-foreground/30 p-1">
              SER. APROX.
            </th>
            <th rowSpan={2} className="border border-primary-foreground/30 p-1">
              DESCANSO (SEG)
            </th>
            {[1, 2, 3].map((n) => (
              <th
                key={n}
                colSpan={3}
                className="border border-primary-foreground/30 p-1 bg-primary/80"
              >
                SERIE {n}
              </th>
            ))}
            <th
              rowSpan={2}
              className="border border-primary-foreground/30 p-1 bg-yellow-400 text-black"
            >
              SUMA DE CARGA
            </th>
            <th rowSpan={2} className="border border-primary-foreground/30 p-1">
              COMENTARIOS DEL PACIENTE
            </th>
            {canDelete && (
              <th rowSpan={2} className="border border-primary-foreground/30 p-1 w-10"></th>
            )}
          </tr>
          <tr className="bg-primary/70 text-primary-foreground">
            {[1, 2, 3].map((n) => (
              <Fragment key={n}>
                <th className="border border-primary-foreground/30 p-1">PESO</th>
                <th className="border border-primary-foreground/30 p-1">REPS</th>
                <th className="border border-primary-foreground/30 p-1">RIR</th>
              </Fragment>
            ))}
          </tr>
        </thead>
        <tbody>
          {exercises.length === 0 ? (
            <tr>
              <td colSpan={totalCols} className="p-6 text-center text-muted-foreground">
                Sin ejercicios en este día.
              </td>
            </tr>
          ) : (
            exercises.map((ex) => (
              <ExcelExerciseRow
                key={ex.id}
                plan={plan}
                exercise={ex}
                sets={sets.filter((s) => s.exercise_id === ex.id)}
                canEdit={canEdit}
              />
            ))
          )}
          <tr className="bg-yellow-400/30 font-semibold">
            <td
              colSpan={canDelete ? totalCols - 3 : totalCols - 2}
              className="border p-2 text-right"
            >
              TOTAL DEL DÍA (kg·rep)
            </td>
            <td className="border p-2 text-center tabular-nums bg-yellow-400 text-black">
              {dayLoad.toLocaleString()}
            </td>
            <td className="border p-2"></td>
            {canDelete && <td className="border p-2"></td>}
          </tr>
        </tbody>
      </table>
      {canEdit && (
        <div className="p-2 border-t flex justify-end">
          <Button size="sm" onClick={onAddExercise} disabled={adding}>
            <Plus className="mr-1 h-4 w-4" /> Agregar ejercicio
          </Button>
        </div>
      )}
    </div>
  );
}
