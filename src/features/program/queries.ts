import { useQuery } from "@tanstack/react-query";

import {
  fetchMaterialCategories,
  fetchResources,
  fetchSocialCategories,
  fetchSocialVideos,
  type ResourceCategory,
} from "./api";

export const programKeys = {
  all: ["program"] as const,
  resources: (category: ResourceCategory) => [...programKeys.all, "resources", category] as const,
  socialCategories: () => [...programKeys.all, "social-categories"] as const,
  socialVideos: () => [...programKeys.all, "social-videos"] as const,
  materialCategories: () => [...programKeys.all, "material-categories"] as const,
};

export function useResources(category: ResourceCategory) {
  return useQuery({
    queryKey: programKeys.resources(category),
    queryFn: () => fetchResources(category),
  });
}

export function useSocialCategories() {
  return useQuery({ queryKey: programKeys.socialCategories(), queryFn: fetchSocialCategories });
}

export function useSocialVideos() {
  return useQuery({ queryKey: programKeys.socialVideos(), queryFn: fetchSocialVideos });
}

export function useMaterialCategories() {
  return useQuery({
    queryKey: programKeys.materialCategories(),
    queryFn: fetchMaterialCategories,
  });
}
