import { useQuery } from "@tanstack/react-query";

import { fetchNutriPhotos, fetchNutriProfile } from "./api";

export const nutriKeys = {
  all: ["nutri"] as const,
  profile: () => [...nutriKeys.all, "profile"] as const,
  photos: () => [...nutriKeys.all, "photos"] as const,
};

export function useNutriProfile() {
  return useQuery({ queryKey: nutriKeys.profile(), queryFn: fetchNutriProfile });
}

export function useNutriPhotos() {
  return useQuery({ queryKey: nutriKeys.photos(), queryFn: fetchNutriPhotos });
}
