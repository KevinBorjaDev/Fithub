import { supabase } from "@/integrations/supabase/client";
import { BUCKETS, removeFiles, safeFileName, uploadFile } from "@/integrations/supabase/storage";
import type { Enums, Tables, TablesUpdate } from "@/integrations/supabase/types";

export type PhotoSession = Tables<"photo_sessions">;
export type Photo = Tables<"photos">;
export type PhotoAngle = Enums<"photo_angle">;
export type PhotoReference = Tables<"photo_reference">;

/** Código de Postgres para violación de unicidad: ya hay una carpeta con esa fecha. */
const UNIQUE_VIOLATION = "23505";

export async function fetchPhotoSessions(userId: string): Promise<PhotoSession[]> {
  const { data, error } = await supabase
    .from("photo_sessions")
    .select("*")
    .eq("user_id", userId)
    .order("session_date", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createPhotoSession(userId: string, date: string): Promise<PhotoSession> {
  const { data, error } = await supabase
    .from("photo_sessions")
    .insert({ user_id: userId, session_date: date })
    .select()
    .single();
  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      throw new Error("Ya existe una carpeta con la fecha de hoy.");
    }
    throw error;
  }
  return data;
}

export async function updatePhotoSessionDate(id: string, date: string): Promise<PhotoSession> {
  const { data, error } = await supabase
    .from("photo_sessions")
    .update({ session_date: date })
    .eq("id", id)
    .select()
    .single();
  if (error) {
    if (error.code === UNIQUE_VIOLATION) throw new Error("Ya existe otra carpeta con esa fecha.");
    throw error;
  }
  return data;
}

/** Borra la carpeta (sus fotos caen en cascada) y después sus archivos. */
export async function deletePhotoSession(sessionId: string): Promise<void> {
  const { data: photos } = await supabase
    .from("photos")
    .select("storage_path")
    .eq("session_id", sessionId);
  const { error } = await supabase.from("photo_sessions").delete().eq("id", sessionId);
  if (error) throw error;
  await removeFiles(
    BUCKETS.patientPhotos,
    (photos ?? []).map((p) => p.storage_path),
  );
}

export async function countSessionPhotos(sessionId: string): Promise<number> {
  const { count, error } = await supabase
    .from("photos")
    .select("*", { count: "exact", head: true })
    .eq("session_id", sessionId);
  if (error) throw error;
  return count ?? 0;
}

export async function fetchSessionPhotos(sessionId: string): Promise<Photo[]> {
  const { data, error } = await supabase.from("photos").select("*").eq("session_id", sessionId);
  if (error) throw error;
  return data ?? [];
}

/** Sube la foto de un ángulo; si ya había una, reemplaza su archivo. */
export async function uploadSessionPhoto(input: {
  session: PhotoSession;
  angle: PhotoAngle;
  file: File;
  current: Photo | null;
}): Promise<void> {
  const { session, angle, file, current } = input;
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${session.user_id}/${session.id}/${angle}-${Date.now()}.${ext}`;
  await uploadFile(BUCKETS.patientPhotos, path, file, { contentType: file.type });
  if (current) {
    try {
      await updatePhoto(current.id, { storage_path: path });
    } catch (err) {
      await removeFiles(BUCKETS.patientPhotos, [path]);
      throw err;
    }
    await removeFiles(BUCKETS.patientPhotos, [current.storage_path]);
  } else {
    const { error } = await supabase.from("photos").insert({
      session_id: session.id,
      user_id: session.user_id,
      angle,
      storage_path: path,
    });
    if (error) throw error;
  }
}

export async function updatePhoto(id: string, patch: TablesUpdate<"photos">): Promise<void> {
  const { error } = await supabase.from("photos").update(patch).eq("id", id);
  if (error) throw error;
}

/** La guía de referencia para tomar las fotos: la más reciente. */
export async function fetchPhotoReference(): Promise<PhotoReference | null> {
  const { data, error } = await supabase
    .from("photo_reference")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

export async function savePhotoReference(input: {
  file: File;
  current: PhotoReference | null;
}): Promise<void> {
  const { file, current } = input;
  const path = `reference/${Date.now()}-${safeFileName(file.name)}`;
  await uploadFile(BUCKETS.photoReference, path, file, { contentType: file.type });
  const fields = {
    storage_path: path,
    original_filename: file.name,
    mime_type: file.type || null,
    size_bytes: file.size,
  };
  if (current) {
    const { error } = await supabase.from("photo_reference").update(fields).eq("id", current.id);
    if (error) {
      await removeFiles(BUCKETS.photoReference, [path]);
      throw error;
    }
    await removeFiles(BUCKETS.photoReference, [current.storage_path]);
  } else {
    const { error } = await supabase.from("photo_reference").insert(fields);
    if (error) {
      await removeFiles(BUCKETS.photoReference, [path]);
      throw error;
    }
  }
}

export async function deletePhotoReference(ref: PhotoReference): Promise<void> {
  const { error } = await supabase.from("photo_reference").delete().eq("id", ref.id);
  if (error) throw error;
  await removeFiles(BUCKETS.photoReference, [ref.storage_path]);
}
