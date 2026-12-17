import { useQuery } from "@tanstack/react-query";

import { fetchEnabledProviders } from "./api";

export const authKeys = {
  all: ["auth"] as const,
  providers: () => [...authKeys.all, "settings", "providers"] as const,
};

export function useEnabledOAuthProviders() {
  return useQuery({
    queryKey: authKeys.providers(),
    queryFn: fetchEnabledProviders,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
