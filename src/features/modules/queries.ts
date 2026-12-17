import { useQuery } from "@tanstack/react-query";

import { fetchModuleLabel } from "./api";

export const moduleKeys = {
  all: ["module-labels"] as const,
  label: (moduleId: string) => [...moduleKeys.all, moduleId] as const,
};

export function useModuleLabel(moduleId: string) {
  return useQuery({
    queryKey: moduleKeys.label(moduleId),
    queryFn: () => fetchModuleLabel(moduleId),
  });
}
