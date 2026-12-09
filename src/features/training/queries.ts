import { useQuery } from "@tanstack/react-query";

import {
  fetchSessionHistory,
  fetchTrainingDays,
  fetchTrainingExercises,
  fetchTrainingPlan,
  fetchTrainingSets,
  type TrainingDay,
  type TrainingExercise,
} from "./api";

export const trainingKeys = {
  all: ["training"] as const,
  plans: () => [...trainingKeys.all, "plan"] as const,
  plan: (userId: string) => [...trainingKeys.plans(), userId] as const,
  // Días, ejercicios y series de un plan: se invalidan juntos con `planContent`.
  planContent: (planId: string) => [...trainingKeys.all, "content", planId] as const,
  days: (planId: string) => [...trainingKeys.planContent(planId), "days"] as const,
  exercises: (planId: string) => [...trainingKeys.planContent(planId), "exercises"] as const,
  sets: (planId: string) => [...trainingKeys.planContent(planId), "sets"] as const,
  history: (planId: string) => [...trainingKeys.all, "history", planId] as const,
};

export function useTrainingPlan(userId: string | null | undefined) {
  return useQuery({
    queryKey: trainingKeys.plan(userId ?? ""),
    queryFn: () => fetchTrainingPlan(userId!),
    enabled: !!userId,
  });
}

export function useTrainingDays(planId: string) {
  return useQuery({
    queryKey: trainingKeys.days(planId),
    queryFn: () => fetchTrainingDays(planId),
  });
}

/**
 * Ejercicios de los días cargados. La key es solo la del plan: al cambiar los días hay
 * que invalidarla explícitamente (así se evita recargar al agregar un día vacío).
 */
export function useTrainingExercises(planId: string, days: TrainingDay[] | undefined) {
  return useQuery({
    queryKey: trainingKeys.exercises(planId),
    queryFn: () => fetchTrainingExercises((days ?? []).map((d) => d.id)),
    enabled: !!days,
  });
}

/** Series de los ejercicios cargados. Misma regla de invalidación que los ejercicios. */
export function useTrainingSets(planId: string, exercises: TrainingExercise[] | undefined) {
  return useQuery({
    queryKey: trainingKeys.sets(planId),
    queryFn: () => fetchTrainingSets((exercises ?? []).map((e) => e.id)),
    enabled: !!exercises,
  });
}

export function useSessionHistory(planId: string) {
  return useQuery({
    queryKey: trainingKeys.history(planId),
    queryFn: () => fetchSessionHistory(planId),
  });
}
