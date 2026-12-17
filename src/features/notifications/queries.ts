import { useQuery } from "@tanstack/react-query";

import { fetchNotifications } from "./api";

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (userId: string) => [...notificationKeys.all, userId] as const,
};

export function useNotifications(userId: string | undefined) {
  return useQuery({
    queryKey: notificationKeys.list(userId ?? ""),
    queryFn: fetchNotifications,
    enabled: !!userId,
    refetchOnWindowFocus: true,
  });
}
