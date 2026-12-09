import { supabase } from "@/integrations/supabase/client";
import type { Enums, Tables, TablesUpdate } from "@/integrations/supabase/types";

export type TrainingPlan = Tables<"training_plans">;
export type DayType = Enums<"training_day_type">;
export type TrainingDay = Tables<"training_days">;
export type TrainingExercise = Tables<"training_exercises">;
export type TrainingSet = Tables<"training_sets">;
export type SessionHistoryEntry = Tables<"training_session_history">;

// ---------- Plan ----------

/** El plan vigente del paciente: el más reciente. */
export async function fetchTrainingPlan(userId: string): Promise<TrainingPlan | null> {
  const { data, error } = await supabase
    .from("training_plans")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createTrainingPlan(input: {
  userId: string;
  createdBy: string | null;
}): Promise<TrainingPlan> {
  const { data, error } = await supabase
    .from("training_plans")
    .insert({
      user_id: input.userId,
      title: "Rutina semanal",
      objective: "",
      start_date: new Date().toISOString().slice(0, 10),
      weeks_count: 1,
      created_by: input.createdBy,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateTrainingPlan(
  id: string,
  patch: TablesUpdate<"training_plans">,
): Promise<void> {
  const { error } = await supabase.from("training_plans").update(patch).eq("id", id);
  if (error) throw error;
}

/**
 * Replica los ejercicios y series de la Semana 1 hacia las semanas objetivo.
 * Solo copia en días que aún no tienen ejercicios, para no sobrescribir progreso.
 */
export async function replicateWeek1({
  planId,
  days,
  exercises,
  sets,
  targetWeeks,
}: {
  planId: string;
  days: TrainingDay[];
  exercises: TrainingExercise[];
  sets: TrainingSet[];
  targetWeeks: number[];
}): Promise<void> {
  const week1Days = days.filter((d) => d.week_number === 1);
  if (week1Days.length === 0) return;
  for (const w of targetWeeks) {
    for (const srcDay of week1Days) {
      let targetDay = days.find((d) => d.week_number === w && d.day_number === srcDay.day_number);
      if (!targetDay) {
        const { data, error } = await supabase
          .from("training_days")
          .insert({
            plan_id: planId,
            week_number: w,
            day_number: srcDay.day_number,
            day_type: srcDay.day_type,
            title: srcDay.title,
          })
          .select()
          .single();
        if (error) throw error;
        targetDay = data;
      } else {
        const existing = exercises.filter((e) => e.day_id === targetDay!.id);
        if (existing.length > 0) continue; // ya tiene rutina, no sobrescribir
      }
      const srcExs = exercises.filter((e) => e.day_id === srcDay.id);
      for (const ex of srcExs) {
        const { data: newEx, error: exErr } = await supabase
          .from("training_exercises")
          .insert({
            day_id: targetDay.id,
            order_num: ex.order_num,
            muscle_group: ex.muscle_group,
            exercise_name: ex.exercise_name,
            comment: ex.comment,
            video_url: ex.video_url,
            programmed_sets: ex.programmed_sets,
            programmed_reps: ex.programmed_reps,
            warmup_sets: ex.warmup_sets,
            rest_seconds: ex.rest_seconds,
          })
          .select()
          .single();
        if (exErr) throw exErr;
        const srcSets = sets.filter((s) => s.exercise_id === ex.id);
        if (srcSets.length > 0) {
          const { error: sErr } = await supabase
            .from("training_sets")
            .insert(
              srcSets.map((s) => ({ exercise_id: newEx.id, set_number: s.set_number, rir: s.rir })),
            );
          if (sErr) throw sErr;
        }
      }
    }
  }
}

// ---------- Días ----------

export async function fetchTrainingDays(planId: string): Promise<TrainingDay[]> {
  const { data, error } = await supabase
    .from("training_days")
    .select("*")
    .eq("plan_id", planId)
    .order("week_number")
    .order("day_number");
  if (error) throw error;
  return data ?? [];
}

export async function createTrainingDay(input: {
  planId: string;
  weekNumber: number;
  dayNumber: number;
}): Promise<TrainingDay> {
  const { data, error } = await supabase
    .from("training_days")
    .insert({
      plan_id: input.planId,
      week_number: input.weekNumber,
      day_number: input.dayNumber,
      day_type: "custom",
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateTrainingDay(
  id: string,
  patch: TablesUpdate<"training_days">,
): Promise<void> {
  const { error } = await supabase.from("training_days").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteTrainingDay(id: string): Promise<void> {
  const { error } = await supabase.from("training_days").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Ejercicios y series ----------

export async function fetchTrainingExercises(dayIds: string[]): Promise<TrainingExercise[]> {
  if (dayIds.length === 0) return [];
  const { data, error } = await supabase
    .from("training_exercises")
    .select("*")
    .in("day_id", dayIds)
    .order("order_num");
  if (error) throw error;
  return data ?? [];
}

/** Agrega un ejercicio al final del día con 3 series vacías. */
export async function addTrainingExercise(dayId: string, orderNum: number): Promise<void> {
  const { data, error } = await supabase
    .from("training_exercises")
    .insert({
      day_id: dayId,
      order_num: orderNum,
      exercise_name: "Nuevo ejercicio",
      programmed_sets: 3,
    })
    .select()
    .single();
  if (error) throw error;
  const { error: setsError } = await supabase
    .from("training_sets")
    .insert([1, 2, 3].map((n) => ({ exercise_id: data.id, set_number: n })));
  if (setsError) throw setsError;
}

export async function updateTrainingExercise(
  id: string,
  patch: TablesUpdate<"training_exercises">,
): Promise<void> {
  const { error } = await supabase.from("training_exercises").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteTrainingExercise(id: string): Promise<void> {
  const { error } = await supabase.from("training_exercises").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchTrainingSets(exerciseIds: string[]): Promise<TrainingSet[]> {
  if (exerciseIds.length === 0) return [];
  const { data, error } = await supabase
    .from("training_sets")
    .select("*")
    .in("exercise_id", exerciseIds)
    .order("set_number");
  if (error) throw error;
  return data ?? [];
}

/** Guarda una serie: la actualiza si existe o la crea con ese número. */
export async function saveTrainingSet(input: {
  existingId: string | null;
  exerciseId: string;
  setNumber: number;
  patch: TablesUpdate<"training_sets">;
}): Promise<void> {
  const { error } = input.existingId
    ? await supabase.from("training_sets").update(input.patch).eq("id", input.existingId)
    : await supabase.from("training_sets").insert({
        exercise_id: input.exerciseId,
        set_number: input.setNumber,
        ...input.patch,
      });
  if (error) throw error;
}

/** Deja el día como plantilla: borra peso y repeticiones y desmarca los ejercicios. */
export async function clearDayProgress(
  exercises: TrainingExercise[],
  sets: TrainingSet[],
): Promise<void> {
  if (exercises.length === 0) return;
  const setIds = sets.filter((s) => exercises.some((e) => e.id === s.exercise_id)).map((s) => s.id);
  if (setIds.length > 0) {
    const { error } = await supabase
      .from("training_sets")
      .update({ weight: null, reps: null })
      .in("id", setIds);
    if (error) throw error;
  }
  const { error } = await supabase
    .from("training_exercises")
    .update({ completed_at: null })
    .in(
      "id",
      exercises.map((e) => e.id),
    );
  if (error) throw error;
}

// ---------- Sesiones e historial ----------

/**
 * Cierra la sesión de un día: guarda una foto de ejercicios y series en el historial,
 * deja el día como plantilla y, si ya se completaron todos los días con ejercicios de
 * la semana actual, avanza a la siguiente.
 */
export async function finishTrainingSession(input: {
  plan: TrainingPlan;
  day: TrainingDay;
  exercises: TrainingExercise[];
  sets: TrainingSet[];
  allDays: TrainingDay[];
  allExercises: TrainingExercise[];
}): Promise<{ advanced: false } | { advanced: true; nextWeek: number }> {
  const { plan, day, exercises, sets, allDays, allExercises } = input;
  if (exercises.length === 0) return { advanced: false };
  const currentWeek = plan.current_week ?? 1;
  const snapshot = exercises.map((e) => {
    const exSets = sets
      .filter((s) => s.exercise_id === e.id)
      .sort((a, b) => a.set_number - b.set_number)
      .map((s) => ({
        set_number: s.set_number,
        weight: s.weight,
        reps: s.reps,
        rir: s.rir,
      }));
    const load = exSets.reduce(
      (acc, s) => acc + (Number(s.weight) || 0) * (Number(s.reps) || 0),
      0,
    );
    return {
      order_num: e.order_num,
      muscle_group: e.muscle_group,
      exercise_name: e.exercise_name,
      programmed_sets: e.programmed_sets,
      programmed_reps: e.programmed_reps,
      sets: exSets,
      load,
    };
  });
  const total_load = snapshot.reduce((a, e) => a + e.load, 0);

  // 1) Guardar la sesión en el historial.
  const { error: historyError } = await supabase.from("training_session_history").insert({
    user_id: plan.user_id,
    plan_id: plan.id,
    day_id: day.id,
    week_number: currentWeek,
    day_number: day.day_number,
    day_type: day.day_type,
    total_load,
    exercises: snapshot,
  });
  if (historyError) throw historyError;

  // 2) Dejar el día listo para la próxima sesión.
  await clearDayProgress(exercises, sets);

  // 3) Si todos los días con ejercicios de esta semana ya están en el historial, avanzar.
  const daysWithEx = allDays.filter((d) => allExercises.some((e) => e.day_id === d.id));
  const { data: hist } = await supabase
    .from("training_session_history")
    .select("day_number")
    .eq("plan_id", plan.id)
    .eq("week_number", currentWeek);
  const doneDayNums = new Set((hist ?? []).map((h) => h.day_number));
  const allDone = daysWithEx.every((d) => doneDayNums.has(d.day_number));
  if (!allDone) return { advanced: false };
  const nextWeek = currentWeek + 1;
  await updateTrainingPlan(plan.id, {
    current_week: nextWeek,
    weeks_count: Math.max(plan.weeks_count, nextWeek),
  });
  return { advanced: true, nextWeek };
}

export async function fetchSessionHistory(planId: string): Promise<SessionHistoryEntry[]> {
  const { data, error } = await supabase
    .from("training_session_history")
    .select("*")
    .eq("plan_id", planId)
    .order("week_number", { ascending: true })
    .order("day_number", { ascending: true })
    .order("completed_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function deleteSessionHistoryEntry(id: string): Promise<void> {
  const { error } = await supabase.from("training_session_history").delete().eq("id", id);
  if (error) throw error;
}
