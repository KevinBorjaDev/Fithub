import { useQuery } from "@tanstack/react-query";

import { fetchCurrentPlan } from "./api";

export const nutritionPlanKeys = {
  all: ["nutrition-plans"] as const,
  current: (userId: string) => [...nutritionPlanKeys.all, "current", userId] as const,
};

export function useCurrentPlan(userId: string | null | undefined) {
  return useQuery({
    queryKey: nutritionPlanKeys.current(userId ?? ""),
    queryFn: () => fetchCurrentPlan(userId!),
    enabled: !!userId,
  });
}
