import { supabase } from "@/integrations/supabase/client";
import { BUCKETS, removeFiles, uploadFile } from "@/integrations/supabase/storage";
import type { Tables } from "@/integrations/supabase/types";

export type NutritionPlan = Tables<"nutrition_plans">;

/** El plan vigente de un paciente: el más reciente. */
export async function fetchCurrentPlan(userId: string): Promise<NutritionPlan | null> {
  const { data, error } = await supabase
    .from("nutrition_plans")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

/**
 * Sube un PDF como plan del paciente. Si ya tenía uno, reemplaza su archivo y
 * actualiza la fila; si no, la crea.
 */
export async function uploadPlan(input: {
  userId: string;
  file: File;
  uploadedBy: string;
  current: NutritionPlan | null;
}): Promise<void> {
  const { userId, file, uploadedBy, current } = input;
  const path = `${userId}/plan-${Date.now()}.pdf`;
  await uploadFile(BUCKETS.nutritionPlans, path, file, {
    upsert: true,
    contentType: "application/pdf",
  });
  const fields = {
    storage_path: path,
    original_filename: file.name,
    size_bytes: file.size,
    uploaded_by: uploadedBy,
  };
  const { error } = current
    ? await supabase.from("nutrition_plans").update(fields).eq("id", current.id)
    : await supabase.from("nutrition_plans").insert({ user_id: userId, ...fields });
  if (error) {
    await removeFiles(BUCKETS.nutritionPlans, [path]);
    throw error;
  }
  // El archivo anterior se borra al final: si algo falla antes, el paciente conserva su plan.
  // Además, quien puede editar pero no eliminar solo borra archivos que ya no usa ninguna fila.
  if (current?.storage_path) await removeFiles(BUCKETS.nutritionPlans, [current.storage_path]);
}

export async function deletePlan(plan: NutritionPlan): Promise<void> {
  const { error } = await supabase.from("nutrition_plans").delete().eq("id", plan.id);
  if (error) throw error;
  await removeFiles(BUCKETS.nutritionPlans, [plan.storage_path]);
}
