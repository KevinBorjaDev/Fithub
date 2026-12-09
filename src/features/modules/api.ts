import { supabase } from "@/integrations/supabase/client";

export async function fetchModuleLabel(moduleId: string) {
  const { data, error } = await supabase
    .from("module_labels")
    .select("title, description")
    .eq("module_id", moduleId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveModuleLabel(input: {
  moduleId: string;
  title: string;
  description: string | null;
}): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error } = await supabase.from("module_labels").upsert(
    {
      module_id: input.moduleId,
      title: input.title,
      description: input.description,
      updated_by: user?.id ?? null,
    },
    { onConflict: "module_id" },
  );
  if (error) throw error;
}
