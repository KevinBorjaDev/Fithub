import { supabase } from "@/integrations/supabase/client";
import { BUCKETS, uploadFile } from "@/integrations/supabase/storage";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;
export type UserStatus = Tables<"user_statuses">;

/** Catálogo de estados de usuario, con su nombre y si dan acceso a la app. */
export async function fetchUserStatuses(): Promise<UserStatus[]> {
  const { data, error } = await supabase.from("user_statuses").select("*").order("sort_order");
  if (error) throw error;
  return data ?? [];
}

/** Todos los perfiles visibles para el usuario (el admin ve a todos los pacientes). */
export async function fetchProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("full_name", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(id: string, patch: TablesUpdate<"profiles">): Promise<void> {
  const { error } = await supabase.from("profiles").update(patch).eq("id", id);
  if (error) throw error;
}

/** Sube una foto de perfil y la deja como avatar del usuario. */
export async function uploadAvatar(userId: string, file: File): Promise<void> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  await uploadFile(BUCKETS.avatars, path, file, { upsert: true, contentType: file.type });
  await updateProfile(userId, { avatar_url: path });
}
