import { supabase } from "@/integrations/supabase/client";
import {
  BUCKETS,
  createSignedUrl,
  removeFiles,
  safeFileName,
  uploadFile,
} from "@/integrations/supabase/storage";
import type { Enums, Tables, TablesUpdate } from "@/integrations/supabase/types";

export type DocCategory = Enums<"document_category">;
export type PatientDocument = Tables<"documents">;

export async function fetchDocuments(
  userId: string,
  category: DocCategory,
): Promise<PatientDocument[]> {
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("user_id", userId)
    .eq("category", category)
    .order("document_date", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function countDocuments(userId: string, category: DocCategory): Promise<number> {
  const { count, error } = await supabase
    .from("documents")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("category", category);
  if (error) throw error;
  return count ?? 0;
}

/** Sube el archivo y registra el documento; si el registro falla, borra el archivo. */
export async function uploadDocument(input: {
  userId: string;
  category: DocCategory;
  file: File;
  documentDate: string;
}): Promise<void> {
  const { userId, category, file } = input;
  const path = `${userId}/${category}/${Date.now()}-${safeFileName(file.name)}`;
  await uploadFile(BUCKETS.patientDocuments, path, file, { contentType: file.type });
  const { error } = await supabase.from("documents").insert({
    user_id: userId,
    category,
    storage_path: path,
    original_filename: file.name,
    mime_type: file.type || null,
    size_bytes: file.size,
    document_date: input.documentDate,
  });
  if (error) {
    await removeFiles(BUCKETS.patientDocuments, [path]);
    throw error;
  }
}

export async function updateDocument(id: string, patch: TablesUpdate<"documents">): Promise<void> {
  const { error } = await supabase.from("documents").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteDocument(doc: PatientDocument): Promise<void> {
  const { error } = await supabase.from("documents").delete().eq("id", doc.id);
  if (error) throw error;
  await removeFiles(BUCKETS.patientDocuments, [doc.storage_path]);
}

/** Enlace de descarga de 5 minutos que conserva el nombre original del archivo. */
export function documentDownloadUrl(doc: PatientDocument): Promise<string | null> {
  return createSignedUrl(BUCKETS.patientDocuments, doc.storage_path, {
    expiresIn: 300,
    download: doc.original_filename,
  });
}
