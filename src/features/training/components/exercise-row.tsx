import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteTrainingExercise,
  saveTrainingSet,
  updateTrainingExercise,
  type TrainingExercise,
  type TrainingPlan,
  type TrainingSet,
} from "@/features/training/api";
import { EXERCISE_CATALOG, MUSCLE_GROUPS } from "@/features/training/constants";
import { trainingKeys } from "@/features/training/queries";
import { useTrainingAccess } from "@/features/training/use-training-access";
import { useDebouncedEffect } from "@/hooks/use-debounced-effect";
import { errorMessage } from "@/lib/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function ExcelExerciseRow({
  plan,
  exercise,
  sets,
  canEdit,
}: {
  plan: TrainingPlan;
  exercise: TrainingExercise;
  sets: TrainingSet[];
  canEdit: boolean;
}) {
  const qc = useQueryClient();
  const { canDelete, canLog } = useTrainingAccess(plan);
  // El padre monta esta fila con key={exercise.id}: un ejercicio distinto remonta el estado.
  const [local, setLocal] = useState(exercise);

  useDebouncedEffect(() => {
    if (!canEdit) return;
    const changed =
      local.order_num !== exercise.order_num ||
      (local.muscle_group ?? "") !== (exercise.muscle_group ?? "") ||
      local.exercise_name !== exercise.exercise_name ||
      (local.comment ?? "") !== (exercise.comment ?? "") ||
      (local.video_url ?? "") !== (exercise.video_url ?? "") ||
      local.programmed_sets !== exercise.programmed_sets ||
      (local.programmed_reps ?? "") !== (exercise.programmed_reps ?? "") ||
      local.warmup_sets !== exercise.warmup_sets ||
      (local.rest_seconds ?? null) !== (exercise.rest_seconds ?? null);
    if (!changed) return;
    updateTrainingExercise(exercise.id, {
      order_num: local.order_num,
      muscle_group: local.muscle_group,
      exercise_name: local.exercise_name,
      comment: local.comment,
      video_url: local.video_url,
      programmed_sets: local.programmed_sets,
      programmed_reps: local.programmed_reps,
      warmup_sets: local.warmup_sets,
      rest_seconds: local.rest_seconds,
    }).then(
      () => qc.invalidateQueries({ queryKey: trainingKeys.exercises(plan.id) }),
      (err) => toast.error(errorMessage(err)),
    );
  }, [
    local.order_num,
    local.muscle_group,
    local.exercise_name,
    local.comment,
    local.video_url,
    local.programmed_sets,
    local.programmed_reps,
    local.warmup_sets,
    local.rest_seconds,
  ]);

  useDebouncedEffect(() => {
    if ((local.patient_comment ?? "") === (exercise.patient_comment ?? "")) return;
    updateTrainingExercise(exercise.id, { patient_comment: local.patient_comment ?? "" }).then(
      () => qc.invalidateQueries({ queryKey: trainingKeys.exercises(plan.id) }),
      (err) => toast.error(errorMessage(err)),
    );
  }, [local.patient_comment]);

  const deleteEx = useMutation({
    mutationFn: () => deleteTrainingExercise(exercise.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: trainingKeys.exercises(plan.id) });
      qc.invalidateQueries({ queryKey: trainingKeys.sets(plan.id) });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const setBy = new Map<number, TrainingSet>();
  sets.forEach((s) => setBy.set(s.set_number, s));
  const load = sets.reduce((a, s) => a + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);

  const opts = (local.muscle_group && EXERCISE_CATALOG[local.muscle_group]) || [];
  const isCustom = !!local.exercise_name && !opts.includes(local.exercise_name);

  return (
    <tr className="border-t hover:bg-muted/30">
      <td className="border p-1 text-center">
        {canEdit ? (
          <Input
            aria-label="Orden"
            type="number"
            className="h-8 w-12 text-xs text-center"
            value={local.order_num}
            onChange={(e) => setLocal({ ...local, order_num: Number(e.target.value) })}
          />
        ) : (
          local.order_num
        )}
      </td>
      <td className="border p-1 min-w-[150px]">
        {canEdit ? (
          <Select
            value={local.muscle_group ?? ""}
            onValueChange={(v) => setLocal({ ...local, muscle_group: v, exercise_name: "" })}
          >
            <SelectTrigger aria-label="Grupo muscular" className="h-8 text-xs">
              <SelectValue placeholder="—" />
            </SelectTrigger>
            <SelectContent>
              {MUSCLE_GROUPS.map((g) => (
                <SelectItem key={g} value={g}>
                  {g}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="text-xs">{local.muscle_group}</span>
        )}
      </td>
      <td className="border p-1 min-w-[220px]">
        {canEdit ? (
          <div className="space-y-1">
            <Select
              value={isCustom ? "__custom__" : local.exercise_name}
              onValueChange={(v) =>
                v === "__custom__"
                  ? setLocal({ ...local, exercise_name: local.exercise_name || "" })
                  : setLocal({ ...local, exercise_name: v })
              }
              disabled={!local.muscle_group}
            >
              <SelectTrigger aria-label="Ejercicio" className="h-8 text-xs">
                <SelectValue
                  placeholder={local.muscle_group ? "Elegir ejercicio" : "Elige grupo primero"}
                />
              </SelectTrigger>
              <SelectContent>
                {opts.map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
                <SelectItem value="__custom__">Otro (personalizado)…</SelectItem>
              </SelectContent>
            </Select>
            {isCustom && (
              <Input
                aria-label="Nombre del ejercicio"
                className="h-7 text-xs"
                value={local.exercise_name}
                onChange={(e) => setLocal({ ...local, exercise_name: e.target.value })}
              />
            )}
          </div>
        ) : (
          <span className="text-xs">{local.exercise_name}</span>
        )}
      </td>
      <td className="border p-1 min-w-[160px]">
        <Input
          aria-label="Comentario"
          className="h-8 text-xs"
          value={local.comment ?? ""}
          disabled={!canEdit}
          onChange={(e) => setLocal({ ...local, comment: e.target.value })}
        />
      </td>
      <td className="border p-1 min-w-[160px]">
        <div className="flex gap-1">
          <Input
            aria-label="Enlace del ejercicio"
            className="h-8 text-xs flex-1"
            placeholder="https://..."
            value={local.video_url ?? ""}
            disabled={!canEdit}
            onChange={(e) => setLocal({ ...local, video_url: e.target.value })}
          />
          {exercise.video_url && (
            <a
              href={exercise.video_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center px-1 border rounded hover:bg-accent"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </td>
      <td className="border p-1">
        <Input
          aria-label="Series"
          type="number"
          className="h-8 w-14 text-xs text-center"
          value={local.programmed_sets}
          disabled={!canEdit}
          onChange={(e) => setLocal({ ...local, programmed_sets: Number(e.target.value) })}
        />
      </td>
      <td className="border p-1">
        <Input
          aria-label="Repeticiones"
          className="h-8 w-16 text-xs text-center"
          value={local.programmed_reps ?? ""}
          placeholder="8-10"
          disabled={!canEdit}
          onChange={(e) => setLocal({ ...local, programmed_reps: e.target.value })}
        />
      </td>
      <td className="border p-1">
        <Input
          aria-label="Series de aproximación"
          type="number"
          className="h-8 w-14 text-xs text-center"
          value={local.warmup_sets}
          disabled={!canEdit}
          onChange={(e) => setLocal({ ...local, warmup_sets: Number(e.target.value) })}
        />
      </td>
      <td className="border p-1">
        <Input
          aria-label="Descanso en segundos"
          type="number"
          className="h-8 w-16 text-xs text-center"
          value={local.rest_seconds ?? ""}
          disabled={!canEdit}
          onChange={(e) =>
            setLocal({ ...local, rest_seconds: e.target.value ? Number(e.target.value) : null })
          }
        />
      </td>
      {[1, 2, 3].map((n) => (
        <ExcelSetCells
          key={n}
          planId={plan.id}
          exerciseId={exercise.id}
          setNumber={n}
          set={setBy.get(n)}
          canEdit={canEdit}
          canLog={canLog}
        />
      ))}
      <td className="border p-1 text-center tabular-nums bg-yellow-400/20 font-semibold">
        {load.toLocaleString()}
      </td>
      <td className="border p-1 min-w-[200px]">
        <Textarea
          aria-label="Comentarios del paciente"
          rows={2}
          className="text-xs min-h-[40px]"
          value={local.patient_comment ?? ""}
          placeholder="Sensación, dolor, técnica…"
          disabled={!canLog}
          onChange={(e) => setLocal({ ...local, patient_comment: e.target.value })}
        />
      </td>
      {canDelete && (
        <td className="border p-1 text-center">
          <Button
            aria-label="Eliminar ejercicio"
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={() => {
              if (confirm("¿Eliminar ejercicio?")) deleteEx.mutate();
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </td>
      )}
    </tr>
  );
}

function ExcelSetCells({
  planId,
  exerciseId,
  setNumber,
  set,
  canEdit,
  canLog,
}: {
  planId: string;
  exerciseId: string;
  setNumber: number;
  set: TrainingSet | undefined;
  canEdit: boolean;
  canLog: boolean;
}) {
  const qc = useQueryClient();
  const [weight, setWeight] = useState<string>(set?.weight?.toString() ?? "");
  const [reps, setReps] = useState<string>(set?.reps?.toString() ?? "");
  const [rir, setRir] = useState<string>(set?.rir?.toString() ?? "");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setWeight(set?.weight?.toString() ?? "");
    setReps(set?.reps?.toString() ?? "");
    setRir(set?.rir?.toString() ?? "");
    setDirty(false);
  }, [set?.id, set?.weight, set?.reps, set?.rir]);

  const save = async () => {
    if (!dirty) return;
    setDirty(false);
    const patch: Partial<TrainingSet> = {
      weight: weight === "" ? null : Number(weight),
      reps: reps === "" ? null : Number(reps),
    };
    if (canEdit) patch.rir = rir === "" ? null : rir;
    try {
      await saveTrainingSet({
        existingId: set?.id ?? null,
        exerciseId,
        setNumber,
        patch,
      });
    } catch (err) {
      toast.error(errorMessage(err));
      return;
    }
    qc.invalidateQueries({ queryKey: trainingKeys.sets(planId) });
  };

  const programmed = rir.trim() !== "";
  const complete = programmed && weight !== "" && reps !== "";
  const incomplete = programmed && !complete;
  const cellClass = complete
    ? "border p-0.5 bg-emerald-500/15"
    : incomplete
      ? "border p-0.5 bg-rose-500/15"
      : "border p-0.5";
  const notProgrammed = !canEdit && !programmed;
  const lockPatient = !canLog || notProgrammed;

  return (
    <>
      <td className={cellClass}>
        <Input
          aria-label={`Peso, serie ${setNumber}`}
          type="number"
          step="0.5"
          className="h-8 w-16 text-xs text-center"
          value={weight}
          disabled={lockPatient}
          title={
            notProgrammed ? "El nutricionista aún no ha programado esta serie (RIR)" : undefined
          }
          onChange={(e) => {
            setWeight(e.target.value);
            setDirty(true);
          }}
          onBlur={save}
        />
      </td>
      <td className={cellClass}>
        <Input
          aria-label={`Repeticiones, serie ${setNumber}`}
          type="number"
          className="h-8 w-14 text-xs text-center"
          value={reps}
          disabled={lockPatient}
          title={
            notProgrammed ? "El nutricionista aún no ha programado esta serie (RIR)" : undefined
          }
          onChange={(e) => {
            setReps(e.target.value);
            setDirty(true);
          }}
          onBlur={save}
        />
      </td>
      <td className={cellClass}>
        <Input
          aria-label={`RIR, serie ${setNumber}`}
          className="h-8 w-14 text-xs text-center"
          placeholder="0-5,F,P"
          value={rir}
          disabled={!canEdit}
          onChange={(e) => {
            const v = e.target.value.toUpperCase();
            if (v === "" || v === "F" || v === "P" || /^\d+$/.test(v)) {
              setRir(v);
              setDirty(true);
            }
          }}
          onBlur={save}
        />
      </td>
    </>
  );
}
