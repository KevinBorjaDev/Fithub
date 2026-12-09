import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const NUTRI_BUCKET = "nutri-profile";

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

export function useNutriProfile() {
  return useQuery({
    queryKey: ["nutri-profile"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nutri_profile")
        .select("*")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      return normalizeProfile(data);
    },
  });
}

export function useNutriPhotos() {
  return useQuery({
    queryKey: ["nutri-photos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nutri_photos")
        .select("id, storage_path, caption, section, sort_order")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSignedUrls(paths: string[]) {
  const key = paths.join("|");
  return useQuery({
    queryKey: ["nutri-signed", key],
    enabled: paths.length > 0,
    staleTime: 45 * 60 * 1000,
    queryFn: async () => {
      const map: Record<string, string> = {};
      await Promise.all(
        paths.map(async (p) => {
          const { data } = await supabase.storage.from(NUTRI_BUCKET).createSignedUrl(p, 3600);
          if (data?.signedUrl) map[p] = data.signedUrl;
        }),
      );
      return map;
    },
  });
}
