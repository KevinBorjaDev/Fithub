import { type Platform, type ResourceType } from "@/features/program/api";

export const MAX_MB = 50;

export function guessResourceType(file: File): ResourceType {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type === "application/pdf") return "pdf";
  return "file";
}

// ==========================================================
// Redes sociales
// ==========================================================
export function detectPlatform(url: string): Platform {
  const u = url.toLowerCase();
  if (u.includes("tiktok.com")) return "tiktok";
  if (u.includes("instagram.com")) return "instagram";
  if (u.includes("youtube.com") || u.includes("youtu.be")) return "youtube";
  return "other";
}

export function platformLabel(p: Platform) {
  return p === "tiktok"
    ? "TikTok"
    : p === "instagram"
      ? "Instagram"
      : p === "youtube"
        ? "YouTube"
        : "Enlace";
}
