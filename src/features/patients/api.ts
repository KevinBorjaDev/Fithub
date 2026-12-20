import { updateProfile, type Profile } from "@/features/profiles/api";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type PatientRecord = Tables<"patients">;

/** Un cambio de objetivo, con el nombre de quien lo hizo si el usuario puede verlo. */
export type GoalChange = Tables<"patient_goal_history"> & {
  changed_by_profile: { full_name: string | null } | null;
};

/** Un paciente: su cuenta (nombre, correo, foto, estado) y su ficha. */
export type Patient = Profile & Omit<PatientRecord, keyof Profile>;

const PATIENT_SELECT = "*, profile:profiles!inner(*)";

const toPatient = ({ profile, ...record }: PatientRecord & { profile: Profile }): Patient => ({
  ...record,
  ...profile,
});

/** Cambios de objetivo de un paciente, del más reciente al más antiguo. */
export async function fetchGoalHistory(patientId: string): Promise<GoalChange[]> {
  const { data, error } = await supabase
    .from("patient_goal_history")
    .select("*, changed_by_profile:profiles(full_name)")
    .eq("patient_id", patientId)
    .order("changed_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** Pacientes visibles para el usuario, por nombre y con los que no lo tienen al final. */
export async function fetchPatients(): Promise<Patient[]> {
  const { data, error } = await supabase.from("patients").select(PATIENT_SELECT);
  if (error) throw error;
  return (data ?? []).map(toPatient).sort((a, b) => {
    if (!a.full_name || !b.full_name) return Number(!a.full_name) - Number(!b.full_name);
    return a.full_name.localeCompare(b.full_name, "es");
  });
}

/** `null` si la cuenta no es de un paciente. */
export async function fetchPatient(id: string): Promise<Patient | null> {
  const { data, error } = await supabase
    .from("patients")
    .select(PATIENT_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data && toPatient(data);
}

/** Guarda la ficha y, después, los datos de la cuenta que se editan con ella. */
export async function updatePatient(p: Patient): Promise<void> {
  const { error } = await supabase
    .from("patients")
    .update({
      birth_date: p.birth_date,
      height_cm: p.height_cm,
      weight_kg: p.weight_kg,
      sport: p.sport,
      goal: p.goal,
      program_start_date: p.program_start_date,
      program_end_date: p.program_end_date,
      next_consultation_date: p.next_consultation_date,
    })
    .eq("id", p.id);
  if (error) throw error;
  await updateProfile(p.id, { full_name: p.full_name, status: p.status });
}
