import type { TrainingPlan } from "@/features/training/api";
import { useAuth } from "@/hooks/use-auth";

/** Qué puede hacer el usuario actual sobre el plan de un paciente (él mismo u otro). */
export function useTrainingAccess(plan: TrainingPlan) {
  const { user, can } = useAuth();
  const isOwner = plan.user_id === user?.id;
  const canDelete = can("training.delete");
  return {
    /** Borrar días y ejercicios. */
    canDelete,
    /** Registrar cargas y cerrar sesiones: el propio paciente o quien puede editar. */
    canLog: isOwner || can("training.edit"),
    /** Borrar entradas del historial de sesiones. */
    canDeleteHistory: isOwner || canDelete,
  };
}
