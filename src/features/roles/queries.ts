import { useQuery } from "@tanstack/react-query";

import { fetchFeatures, fetchRoleAssignments, fetchRoles } from "./api";

export const roleKeys = {
  all: ["roles"] as const,
  features: () => [...roleKeys.all, "features"] as const,
  list: () => [...roleKeys.all, "list"] as const,
  assignments: () => [...roleKeys.all, "assignments"] as const,
};

export function useFeatures({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: roleKeys.features(),
    queryFn: fetchFeatures,
    enabled,
  });
}

export function useRoles({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: roleKeys.list(), queryFn: fetchRoles, enabled });
}

export function useRoleAssignments({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: roleKeys.assignments(), queryFn: fetchRoleAssignments, enabled });
}
