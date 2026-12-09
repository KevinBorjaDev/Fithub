import { useQuery } from "@tanstack/react-query";

import { fetchMeasurementReferences, fetchMeasurements } from "./api";

export const measurementKeys = {
  all: ["measurements"] as const,
  list: (userId: string) => [...measurementKeys.all, "list", userId] as const,
  references: () => [...measurementKeys.all, "references"] as const,
};

export function useMeasurements(userId: string | null | undefined) {
  return useQuery({
    queryKey: measurementKeys.list(userId ?? ""),
    queryFn: () => fetchMeasurements(userId!),
    enabled: !!userId,
  });
}

export function useMeasurementReferences() {
  return useQuery({
    queryKey: measurementKeys.references(),
    queryFn: fetchMeasurementReferences,
  });
}
