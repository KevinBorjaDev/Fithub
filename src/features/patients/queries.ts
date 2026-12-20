import { useQuery } from "@tanstack/react-query";

import { profileKeys } from "@/features/profiles/queries";

import { fetchGoalHistory, fetchPatient, fetchPatients } from "./api";

/** Cuelgan de `profileKeys.all`: un paciente incluye su perfil, así que se refrescan juntos. */
export const patientKeys = {
  all: [...profileKeys.all, "patients"] as const,
  list: () => [...patientKeys.all, "list"] as const,
  detail: (id: string) => [...patientKeys.all, "detail", id] as const,
  goalHistory: (id: string) => [...patientKeys.all, "goal-history", id] as const,
};

export function usePatients({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: patientKeys.list(), queryFn: fetchPatients, enabled });
}

/** Ficha de una cuenta; `null` si es del equipo. */
export function usePatient(id: string | null | undefined) {
  return useQuery({
    queryKey: patientKeys.detail(id ?? ""),
    queryFn: () => fetchPatient(id!),
    enabled: !!id,
  });
}

export function useGoalHistory(patientId: string | null | undefined) {
  return useQuery({
    queryKey: patientKeys.goalHistory(patientId ?? ""),
    queryFn: () => fetchGoalHistory(patientId!),
    enabled: !!patientId,
  });
}
