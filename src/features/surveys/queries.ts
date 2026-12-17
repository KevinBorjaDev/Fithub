import { useQuery } from "@tanstack/react-query";

import { fetchAllCompletedSurveys, fetchLatestSurvey, fetchSurveyHistory } from "./api";

export const surveyKeys = {
  all: ["surveys"] as const,
  latest: (userId: string) => [...surveyKeys.all, "latest", userId] as const,
  history: (userId: string) => [...surveyKeys.all, "history", userId] as const,
  allCompleted: () => [...surveyKeys.all, "completed"] as const,
};

export function useLatestSurvey(userId: string | undefined) {
  return useQuery({
    queryKey: surveyKeys.latest(userId ?? ""),
    queryFn: () => fetchLatestSurvey(userId!),
    enabled: !!userId,
  });
}

export function useSurveyHistory(userId: string | undefined) {
  return useQuery({
    queryKey: surveyKeys.history(userId ?? ""),
    queryFn: () => fetchSurveyHistory(userId!),
    enabled: !!userId,
  });
}

export function useAllCompletedSurveys({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: surveyKeys.allCompleted(),
    queryFn: fetchAllCompletedSurveys,
    enabled,
  });
}
