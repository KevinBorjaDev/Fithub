import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type AnswerValue = { value?: string | number; comment?: string };
export type SurveyAnswers = Record<string, AnswerValue>;

/** Encuesta mensual con `answers` ya interpretado (en la BD es una columna Json). */
export type MonthlySurvey = Omit<Tables<"monthly_surveys">, "answers"> & {
  answers: SurveyAnswers;
};

function asSurvey(row: Tables<"monthly_surveys">): MonthlySurvey {
  return { ...row, answers: (row.answers ?? {}) as SurveyAnswers };
}

/** La encuesta más reciente del paciente, terminada o no. */
export async function fetchLatestSurvey(userId: string): Promise<MonthlySurvey | null> {
  const { data, error } = await supabase
    .from("monthly_surveys")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? asSurvey(data) : null;
}

/** Encuestas terminadas de un paciente, de la más reciente a la más antigua. */
export async function fetchSurveyHistory(userId: string) {
  const { data, error } = await supabase
    .from("monthly_surveys")
    .select("id, completed_at, created_at")
    .eq("user_id", userId)
    .not("completed_at", "is", null)
    .order("completed_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** Todas las encuestas terminadas de todos los pacientes (panel del admin). */
export async function fetchAllCompletedSurveys(): Promise<MonthlySurvey[]> {
  const { data, error } = await supabase
    .from("monthly_surveys")
    .select("*")
    .not("completed_at", "is", null)
    .order("completed_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(asSurvey);
}

export async function createSurvey(userId: string): Promise<MonthlySurvey> {
  const { data, error } = await supabase
    .from("monthly_surveys")
    .insert({ user_id: userId, answers: {} })
    .select()
    .single();
  if (error) throw error;
  return asSurvey(data);
}

export async function saveSurveyAnswers(id: string, answers: SurveyAnswers): Promise<void> {
  const { error } = await supabase.from("monthly_surveys").update({ answers }).eq("id", id);
  if (error) throw error;
}

export async function completeSurvey(id: string, answers: SurveyAnswers): Promise<void> {
  const { error } = await supabase
    .from("monthly_surveys")
    .update({ answers, completed_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}
