import { useQuery } from "@tanstack/react-query";

import { countDocuments, fetchDocuments, type DocCategory } from "./api";

export const documentKeys = {
  all: ["documents"] as const,
  category: (userId: string, category: DocCategory) =>
    [...documentKeys.all, userId, category] as const,
  list: (userId: string, category: DocCategory) =>
    [...documentKeys.category(userId, category), "list"] as const,
  count: (userId: string, category: DocCategory) =>
    [...documentKeys.category(userId, category), "count"] as const,
};

export function useDocuments(userId: string, category: DocCategory) {
  return useQuery({
    queryKey: documentKeys.list(userId, category),
    queryFn: () => fetchDocuments(userId, category),
  });
}

export function useDocumentCount(userId: string, category: DocCategory) {
  return useQuery({
    queryKey: documentKeys.count(userId, category),
    queryFn: () => countDocuments(userId, category),
  });
}
