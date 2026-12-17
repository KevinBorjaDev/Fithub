import { supabase } from "@/integrations/supabase/client";
import {
  BUCKETS,
  createSignedUrl,
  removeFiles,
  safeFileName,
  uploadFile,
} from "@/integrations/supabase/storage";
import type { Tables } from "@/integrations/supabase/types";

// En la BD estas columnas son `text`; la app solo usa estos valores.
export type ResourceCategory = "guias" | "materiales_educativos" | "articulos_cientificos";
export type ResourceType = "file" | "image" | "video" | "pdf" | "link";
export type Platform = "tiktok" | "instagram" | "youtube" | "other";

export type Resource = Omit<Tables<"program_resources">, "category" | "resource_type"> & {
  category: ResourceCategory;
  resource_type: ResourceType;
};
export type SocialCategory = Tables<"social_video_categories">;
export type SocialVideo = Omit<Tables<"social_videos">, "platform"> & { platform: Platform };
export type MaterialCategory = Tables<"material_categories">;

async function requireUserId(): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sin sesión");
  return user.id;
}

// ---------- Recursos (archivos y enlaces) ----------

export async function fetchResources(category: ResourceCategory): Promise<Resource[]> {
  const { data, error } = await supabase
    .from("program_resources")
    .select("*")
    .eq("category", category)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Resource[];
}

/** Sube un archivo como recurso; si el registro falla, borra el archivo. */
export async function uploadResource(input: {
  category: ResourceCategory;
  file: File;
  title: string;
  description: string | null;
  resourceType: ResourceType;
  materialCategoryId?: string;
}): Promise<void> {
  const { category, file, materialCategoryId } = input;
  const folder = materialCategoryId ? `${category}/${materialCategoryId}` : category;
  const path = `${folder}/${Date.now()}-${safeFileName(file.name)}`;
  await uploadFile(BUCKETS.programResources, path, file, { contentType: file.type });
  const uploadedBy = await requireUserId();
  const { error } = await supabase.from("program_resources").insert({
    category,
    ...(materialCategoryId ? { material_category_id: materialCategoryId } : {}),
    title: input.title,
    description: input.description,
    storage_path: path,
    original_filename: file.name,
    mime_type: file.type || null,
    size_bytes: file.size,
    resource_type: input.resourceType,
    uploaded_by: uploadedBy,
  });
  if (error) {
    await removeFiles(BUCKETS.programResources, [path]);
    throw error;
  }
}

export async function createLinkResource(input: {
  category: ResourceCategory;
  title: string;
  description: string | null;
  url: string;
}): Promise<void> {
  const uploadedBy = await requireUserId();
  const { error } = await supabase.from("program_resources").insert({
    category: input.category,
    title: input.title,
    description: input.description,
    storage_path: null,
    original_filename: null,
    mime_type: null,
    size_bytes: null,
    resource_type: "link",
    external_url: input.url,
    uploaded_by: uploadedBy,
  });
  if (error) throw error;
}

export async function updateResource(
  id: string,
  patch: { title: string; description: string | null },
): Promise<void> {
  const { error } = await supabase.from("program_resources").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteResource(resource: Resource): Promise<void> {
  const { error } = await supabase.from("program_resources").delete().eq("id", resource.id);
  if (error) throw error;
  if (resource.storage_path) await removeFiles(BUCKETS.programResources, [resource.storage_path]);
}

/** URL para ver el archivo en pantalla (1 hora). */
export function resourceViewUrl(storagePath: string): Promise<string | null> {
  return createSignedUrl(BUCKETS.programResources, storagePath);
}

/** URL de descarga (5 minutos) con el nombre original del archivo. */
export function resourceDownloadUrl(resource: Resource): Promise<string | null> {
  if (!resource.storage_path) return Promise.resolve(null);
  return createSignedUrl(BUCKETS.programResources, resource.storage_path, {
    expiresIn: 300,
    download: resource.original_filename ?? true,
  });
}

// ---------- Videos de redes sociales ----------

export async function fetchSocialCategories(): Promise<SocialCategory[]> {
  const { data, error } = await supabase
    .from("social_video_categories")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createSocialCategory(name: string): Promise<void> {
  const createdBy = await requireUserId();
  const { error } = await supabase
    .from("social_video_categories")
    .insert({ name, created_by: createdBy });
  if (error) throw error;
}

export async function renameSocialCategory(id: string, name: string): Promise<void> {
  const { error } = await supabase.from("social_video_categories").update({ name }).eq("id", id);
  if (error) throw error;
}

export async function deleteSocialCategory(id: string): Promise<void> {
  const { error } = await supabase.from("social_video_categories").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchSocialVideos(): Promise<SocialVideo[]> {
  const { data, error } = await supabase
    .from("social_videos")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as SocialVideo[];
}

export async function createSocialVideo(input: {
  categoryId: string;
  title: string;
  url: string;
  platform: Platform;
}): Promise<void> {
  const createdBy = await requireUserId();
  const { error } = await supabase.from("social_videos").insert({
    category_id: input.categoryId,
    title: input.title,
    url: input.url,
    platform: input.platform,
    created_by: createdBy,
  });
  if (error) throw error;
}

export async function updateSocialVideo(
  id: string,
  patch: { title: string; url: string; platform: Platform },
): Promise<void> {
  const { error } = await supabase.from("social_videos").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteSocialVideo(id: string): Promise<void> {
  const { error } = await supabase.from("social_videos").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Categorías de materiales educativos ----------

export async function fetchMaterialCategories(): Promise<MaterialCategory[]> {
  const { data, error } = await supabase
    .from("material_categories")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createMaterialCategory(name: string): Promise<void> {
  const createdBy = await requireUserId();
  const { error } = await supabase
    .from("material_categories")
    .insert({ name, created_by: createdBy });
  if (error) throw error;
}

export async function renameMaterialCategory(id: string, name: string): Promise<void> {
  const { error } = await supabase.from("material_categories").update({ name }).eq("id", id);
  if (error) throw error;
}

export async function deleteMaterialCategory(id: string): Promise<void> {
  const { error } = await supabase.from("material_categories").delete().eq("id", id);
  if (error) throw error;
}
