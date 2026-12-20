import { useCallback } from "react";

import type { Goal, Sport } from "./api";
import { useGoals, useSports } from "./queries";

type Lookup<T> = (key: string | null | undefined) => T | null;

function useLookup<T extends { key: string }>(items: T[] | undefined): Lookup<T> {
  return useCallback((key) => (key && items?.find((i) => i.key === key)) || null, [items]);
}

/** Busca un objetivo por su clave; `null` si no hay o aún no cargó. */
export function useGoal(): Lookup<Goal> {
  return useLookup(useGoals().data);
}

/** Busca un deporte por su clave; `null` si no hay o aún no cargó. */
export function useSport(): Lookup<Sport> {
  return useLookup(useSports().data);
}
