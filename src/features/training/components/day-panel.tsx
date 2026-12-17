import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  addTrainingExercise,
  clearDayProgress,
  deleteTrainingDay,
  finishTrainingSession,
  updateTrainingDay,
  type DayType,
  type TrainingDay,
  type TrainingExercise,
  type TrainingPlan,
  type TrainingSet,
} from "@/features/training/api";
import { DayExcelTable } from "@/features/training/components/day-excel-table";
import { DAY_TYPES } from "@/features/training/constants";
import { trainingKeys } from "@/features/training/queries";
import { useTrainingAccess } from "@/features/training/use-training-access";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export function DayPanel({
  plan,
  day,
  allDays,
  exercises,
  allExercises,
  sets,
  canEdit,
}: {
  plan: TrainingPlan;
  day: TrainingDay;
  allDays: TrainingDay[];
  exercises: TrainingExercise[];
  allExercises: TrainingExercise[];
  sets: TrainingSet[];
  canEdit: boolean;
}) {
  const qc = useQueryClient();
  const { canDelete, canLog } = useTrainingAccess(plan);

  const updateDay = useMutation({
    mutationFn: (patch: Partial<TrainingDay>) => updateTrainingDay(day.id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: trainingKeys.days(plan.id) }),
    onError: (e: Error) => toast.error(e.message),
  });

  const addExercise = useMutation({
    mutationFn: async () => {
      const nextOrder = (exercises[exercises.length - 1]?.order_num ?? 0) + 1;
      await addTrainingExercise(day.id, nextOrder);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: trainingKeys.exercises(plan.id) });
      qc.invalidateQueries({ queryKey: trainingKeys.sets(plan.id) });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteDay = useMutation({
    mutationFn: () => deleteTrainingDay(day.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: trainingKeys.planContent(plan.id) });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Progreso del día basado en check de "ejercicio completado"
  const totalEx = exercises.length;
  const completedEx = exercises.filter((e) => !!e.completed_at).length;
  const pct = totalEx === 0 ? 0 : Math.round((completedEx / totalEx) * 100);
  const missingData = exercises.filter((e) => {
    const exSets = sets.filter((s) => s.exercise_id === e.id);
    return exSets.length === 0 || exSets.some((s) => s.weight === null || s.reps === null);
  }).length;

  const finishSession = useMutation({
    mutationFn: () => finishTrainingSession({ plan, day, exercises, sets, allDays, allExercises }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: trainingKeys.exercises(plan.id) });
      qc.invalidateQueries({ queryKey: trainingKeys.sets(plan.id) });
      qc.invalidateQueries({ queryKey: trainingKeys.plans() });
      qc.invalidateQueries({ queryKey: trainingKeys.history(plan.id) });
      if (r.advanced) {
        toast.success(`Semana completada. Avanzas a la Semana ${r.nextWeek}.`);
      } else {
        toast.success("Sesión guardada en el reporte. Plantilla lista para la próxima.");
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Manual reset of the day (progress bar back to 0 without saving)
  const resetDay = useMutation({
    mutationFn: () => clearDayProgress(exercises, sets),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: trainingKeys.exercises(plan.id) });
      qc.invalidateQueries({ queryKey: trainingKeys.sets(plan.id) });
      toast.success("Día reiniciado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <>
      {/* Barra flotante de progreso del día */}
      {totalEx > 0 && (
        <div className="sticky top-2 z-30 mb-3 rounded-xl border bg-card/95 backdrop-blur shadow-md p-3">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="text-sm font-medium">
              Progreso del día {day.day_number} · Semana {plan.current_week ?? day.week_number}
            </div>
            <div className="text-sm tabular-nums">
              {completedEx}/{totalEx} ejercicios · <span className="font-semibold">{pct}%</span>
            </div>
          </div>
          <Progress value={pct} />
          {missingData > 0 && (
            <div className="mt-2 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Faltan datos (peso o repeticiones) en {missingData} ejercicio
              {missingData > 1 ? "s" : ""}.
            </div>
          )}
          {canLog && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {totalEx > 0 && completedEx === totalEx && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Listo para guardar
                </span>
              )}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (completedEx < totalEx) {
                    if (
                      !confirm(
                        "Aún hay ejercicios sin marcar. ¿Guardar la sesión igualmente en el reporte?",
                      )
                    )
                      return;
                  }
                  finishSession.mutate();
                }}
                disabled={finishSession.isPending || totalEx === 0}
              >
                {finishSession.isPending ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-1 h-4 w-4" />
                )}
                Guardar sesión del día
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (
                    confirm(
                      "¿Reiniciar el día? Se borrarán peso, repeticiones y marcas de este día (no se guarda en el reporte).",
                    )
                  ) {
                    resetDay.mutate();
                  }
                }}
                disabled={resetDay.isPending || totalEx === 0}
              >
                {resetDay.isPending ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="mr-1 h-4 w-4" />
                )}
                Reiniciar día
              </Button>
            </div>
          )}
        </div>
      )}
      <Card>
        <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-base">Día {day.day_number}</CardTitle>
            <Select
              value={day.day_type}
              onValueChange={(v) => updateDay.mutate({ day_type: v as DayType })}
              disabled={!canEdit}
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DAY_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {(canEdit || canDelete) && (
            <div className="flex flex-wrap gap-2">
              {canEdit && (
                <Button
                  size="sm"
                  onClick={() => addExercise.mutate()}
                  disabled={addExercise.isPending}
                >
                  <Plus className="mr-1 h-4 w-4" /> Ejercicio
                </Button>
              )}
              {canDelete && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (confirm("¿Eliminar este día completo?")) deleteDay.mutate();
                  }}
                >
                  <Trash2 className="mr-1 h-4 w-4" /> Día
                </Button>
              )}
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <DayExcelTable
            plan={plan}
            exercises={exercises}
            sets={sets}
            canEdit={canEdit}
            onAddExercise={() => addExercise.mutate()}
            adding={addExercise.isPending}
          />
        </CardContent>
      </Card>
    </>
  );
}
