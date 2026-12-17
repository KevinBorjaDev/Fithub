import type { Enums } from "@/integrations/supabase/types";

export const ANGLES: {
  key: Enums<"photo_angle">;
  label: string;
}[] = [
  { key: "frontal", label: "Frontal" },
  { key: "posterior", label: "Posterior" },
  { key: "perfil_izquierdo", label: "Perfil Izquierdo" },
  { key: "perfil_derecho", label: "Perfil Derecho" },
];

export type Angle = (typeof ANGLES)[number]["key"];

export const REF_ALLOWED_EXT = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "pdf",
  "doc",
  "docx",
  "ppt",
  "pptx",
];
export const REF_MAX_MB = 15;
