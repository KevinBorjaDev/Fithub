import { useQuery } from "@tanstack/react-query";

import { fetchGoals, fetchSports, type CatalogItem, type CatalogKind } from "./api";

export const catalogKeys = {
  all: ["catalogs"] as const,
  list: (kind: CatalogKind) => [...catalogKeys.all, kind] as const,
};

// Cambian poco y solo desde la pantalla de catálogos, que invalida al guardar.
const STALE_TIME = 5 * 60 * 1000;

export function useSports() {
  return useQuery({
    queryKey: catalogKeys.list("sports"),
    queryFn: fetchSports,
    staleTime: STALE_TIME,
  });
}

export function useGoals() {
  return useQuery({
    queryKey: catalogKeys.list("goals"),
    queryFn: fetchGoals,
    staleTime: STALE_TIME,
  });
}

/** Cualquiera de los catálogos, para la pantalla que los administra. */
export function useCatalog(kind: CatalogKind) {
  return useQuery<CatalogItem[]>({
    queryKey: catalogKeys.list(kind),
    queryFn: kind === "sports" ? fetchSports : fetchGoals,
    staleTime: STALE_TIME,
  });
}
