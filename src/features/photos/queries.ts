import { useQuery } from "@tanstack/react-query";

import {
  countSessionPhotos,
  fetchPhotoReference,
  fetchPhotoSessions,
  fetchSessionPhotos,
} from "./api";

export const photoKeys = {
  all: ["photos"] as const,
  sessions: (userId: string) => [...photoKeys.all, "sessions", userId] as const,
  session: (sessionId: string) => [...photoKeys.all, "session", sessionId] as const,
  sessionPhotos: (sessionId: string) => [...photoKeys.session(sessionId), "list"] as const,
  sessionCount: (sessionId: string) => [...photoKeys.session(sessionId), "count"] as const,
  reference: () => [...photoKeys.all, "reference"] as const,
};

export function usePhotoSessions(userId: string | null | undefined) {
  return useQuery({
    queryKey: photoKeys.sessions(userId ?? ""),
    queryFn: () => fetchPhotoSessions(userId!),
    enabled: !!userId,
  });
}

export function useSessionPhotoCount(sessionId: string) {
  return useQuery({
    queryKey: photoKeys.sessionCount(sessionId),
    queryFn: () => countSessionPhotos(sessionId),
  });
}

export function useSessionPhotos(sessionId: string) {
  return useQuery({
    queryKey: photoKeys.sessionPhotos(sessionId),
    queryFn: () => fetchSessionPhotos(sessionId),
  });
}

export function usePhotoReference() {
  return useQuery({ queryKey: photoKeys.reference(), queryFn: fetchPhotoReference });
}
