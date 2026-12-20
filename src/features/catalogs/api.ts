import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Sport = Tables<"sports">;
export type Goal = Tables<"goals">;
/** Lo que tienen en común las opciones de cualquier catálogo. */
export type CatalogItem = Pick<Sport, "key" | "name" | "description">;

/** Catálogos editables desde la app (migración 20261220170000_catalogs). */
export type CatalogKind = "sports" | "goals";

/** Lo que se escribe desde la app: la clave la genera la BD a partir del nombre. */
export type CatalogItemInput = { name: string; description: string };

/** Deportes por nombre. */
export async function fetchSports(): Promise<Sport[]> {
  const { data, error } = await supabase.from("sports").select("*").order("name");
  if (error) throw error;
  return data ?? [];
}

/** Objetivos en su orden; los creados desde la app, al final por nombre. */
export async function fetchGoals(): Promise<Goal[]> {
  const { data, error } = await supabase
    .from("goals")
    .select("*")
    .order("sort_order")
    .order("name");
  if (error) throw error;
  return data ?? [];
}

export async function createCatalogItem(kind: CatalogKind, input: CatalogItemInput) {
  const { error } = await supabase.from(kind).insert(input);
  if (error) throw error;
}

export async function updateCatalogItem(kind: CatalogKind, key: string, input: CatalogItemInput) {
  const { error } = await supabase.from(kind).update(input).eq("key", key);
  if (error) throw error;
}

/** La BD lo rechaza, con un mensaje claro, si algún paciente lo usa. */
export async function deleteCatalogItem(kind: CatalogKind, key: string) {
  const { error } = await supabase.from(kind).delete().eq("key", key);
  if (error) throw error;
}
