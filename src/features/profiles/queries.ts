import { useQuery } from "@tanstack/react-query";

import { fetchProfile, fetchProfiles } from "./api";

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
