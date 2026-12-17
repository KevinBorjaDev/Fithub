import { useQuery } from "@tanstack/react-query";

import { fetchProfile, fetchProfiles, fetchUserStatuses } from "./api";

export const profileKeys = {
  all: ["profiles"] as const,
  list: () => [...profileKeys.all, "list"] as const,
  detail: (id: string) => [...profileKeys.all, "detail", id] as const,
};

export function useProfiles({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: profileKeys.list(),
    queryFn: fetchProfiles,
    enabled,
  });
}

export function useProfile(id: string | null | undefined) {
  return useQuery({
    queryKey: profileKeys.detail(id ?? ""),
    queryFn: () => fetchProfile(id!),
    enabled: !!id,
  });
}

export function useUserStatuses() {
  return useQuery({
    queryKey: ["user-statuses"],
    queryFn: fetchUserStatuses,
    staleTime: Infinity, // los fija una migración: no cambian mientras la app corre
  });
}
