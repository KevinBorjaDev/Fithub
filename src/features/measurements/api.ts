import { supabase } from "@/integrations/supabase/client";
import { BUCKETS, removeFiles, safeFileName, uploadFile } from "@/integrations/supabase/storage";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

export type Measurement = Tables<"anthropometric_measurements">;
export type MeasurementReference = Tables<"measurement_references">;

export async function fetchMeasurements(userId: string): Promise<Measurement[]> {
  const { data, error } = await supabase
    .from("anthropometric_measurements")
    .select("*")
    .eq("user_id", userId)
    .order("measurement_date", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createMeasurement(userId: string, date: string): Promise<Measurement> {
  const { data, error } = await supabase
    .from("anthropometric_measurements")
    .insert({ user_id: userId, measurement_date: date })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function updateMeasurement(
  id: string,
  patch: TablesUpdate<"anthropometric_measurements">,
): Promise<Measurement> {
  const { data, error } = await supabase
    .from("anthropometric_measurements")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteMeasurement(id: string): Promise<void> {
  const { error } = await supabase.from("anthropometric_measurements").delete().eq("id", id);
  if (error) throw error;
}

/** Imágenes de referencia de cada campo de medición, indexadas por `field_key`. */
export async function fetchMeasurementReferences(): Promise<Map<string, MeasurementReference>> {
  const { data, error } = await supabase.from("measurement_references").select("*");
  if (error) throw error;
  const map = new Map<string, MeasurementReference>();
  for (const r of data ?? []) map.set(r.field_key, r);
  return map;
}

/** Sube la imagen de referencia de un campo, reemplazando la anterior si existía. */
export async function saveMeasurementReference(input: {
  fieldKey: string;
  file: File;
  current: MeasurementReference | null;
}): Promise<void> {
  const { fieldKey, file, current } = input;
  const path = `${fieldKey}/${Date.now()}-${safeFileName(file.name)}`;
  await uploadFile(BUCKETS.measurementReferences, path, file, { contentType: file.type });
  const fields = {
    storage_path: path,
    original_filename: file.name,
    mime_type: file.type || null,
    size_bytes: file.size,
  };
  if (current) {
    const { error } = await supabase
      .from("measurement_references")
      .update(fields)
      .eq("id", current.id);
    if (error) {
      await removeFiles(BUCKETS.measurementReferences, [path]);
      throw error;
    }
    await removeFiles(BUCKETS.measurementReferences, [current.storage_path]);
  } else {
    const { error } = await supabase
      .from("measurement_references")
      .insert({ field_key: fieldKey, ...fields });
    if (error) {
      await removeFiles(BUCKETS.measurementReferences, [path]);
      throw error;
    }
  }
}

export async function deleteMeasurementReference(ref: MeasurementReference): Promise<void> {
  const { error } = await supabase.from("measurement_references").delete().eq("id", ref.id);
  if (error) throw error;
  await removeFiles(BUCKETS.measurementReferences, [ref.storage_path]);
}
