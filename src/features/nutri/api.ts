import { supabase } from "@/integrations/supabase/client";
import { BUCKETS, removeFiles, uploadFile } from "@/integrations/supabase/storage";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

export type NutriItem = { title: string; subtitle?: string };

export type NutriProfile = Omit<
  Tables<"nutri_profile">,
  "academic_items" | "professional_items" | "athletes_items" | "personal_items" | "section_order"
> & {
  academic_items: NutriItem[];
  professional_items: NutriItem[];
  athletes_items: NutriItem[];
  personal_items: string[];
  section_order: string[];
};

export type NutriPhoto = Pick<
  Tables<"nutri_photos">,
  "id" | "storage_path" | "caption" | "section" | "sort_order"
>;

function asItems(value: unknown): NutriItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
    .map((v) => ({ title: String(v.title ?? ""), subtitle: v.subtitle ? String(v.subtitle) : "" }))
    .filter((v) => v.title.length > 0);
}

function asStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => String(v)).filter((v) => v.trim().length > 0);
}

export function normalizeProfile(row: Tables<"nutri_profile"> | null): NutriProfile | null {
  if (!row) return null;
  return {
    ...row,
    academic_items: asItems(row.academic_items),
    professional_items: asItems(row.professional_items),
    athletes_items: asItems(row.athletes_items),
    personal_items: asStrings(row.personal_items),
    section_order: asStrings(row.section_order),
  };
}

/** El perfil del nutricionista es una sola fila con id "main". */
const PROFILE_ID = "main";

export async function fetchNutriProfile(): Promise<NutriProfile | null> {
  const { data, error } = await supabase
    .from("nutri_profile")
    .select("*")
    .eq("id", PROFILE_ID)
    .maybeSingle();
  if (error) throw error;
  return normalizeProfile(data);
}

export async function updateNutriProfile(patch: TablesUpdate<"nutri_profile">): Promise<void> {
  const { error } = await supabase.from("nutri_profile").update(patch).eq("id", PROFILE_ID);
  if (error) throw error;
}

/** Sube la foto principal y la guarda de inmediato en el perfil. Devuelve su ruta. */
export async function uploadNutriMainPhoto(file: File, userId: string | null): Promise<string> {
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
  const path = `main/${Date.now()}.${ext}`;
  await uploadFile(BUCKETS.nutriProfile, path, file, {
    upsert: true,
    contentType: file.type || undefined,
  });
  await updateNutriProfile({ photo_path: path, updated_by: userId });
  return path;
}

export async function fetchNutriPhotos(): Promise<NutriPhoto[]> {
  const { data, error } = await supabase
    .from("nutri_photos")
    .select("id, storage_path, caption, section, sort_order")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/** Sube fotos a la galería de una sección, a continuación de las `startOrder` existentes. */
export async function addNutriGalleryPhotos(input: {
  files: File[];
  section: string;
  startOrder: number;
  userId: string | null;
}): Promise<void> {
  let i = 0;
  for (const file of input.files) {
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `gallery/${Date.now()}-${i}.${ext}`;
    await uploadFile(BUCKETS.nutriProfile, path, file);
    const { error } = await supabase.from("nutri_photos").insert({
      storage_path: path,
      section: input.section,
      sort_order: input.startOrder + i,
      created_by: input.userId,
    });
    if (error) throw error;
    i += 1;
  }
}

export async function updateNutriPhoto(
  id: string,
  patch: { caption?: string | null; section?: string; sort_order?: number },
): Promise<void> {
  const { error } = await supabase.from("nutri_photos").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteNutriPhoto(id: string, path: string): Promise<void> {
  const { error } = await supabase.from("nutri_photos").delete().eq("id", id);
  if (error) throw error;
  await removeFiles(BUCKETS.nutriProfile, [path]);
}
