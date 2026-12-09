import { PhotosPage } from "@/features/photos/components/photos-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/photos")({
  head: () => ({
    meta: [
      { title: "Fotos — Lic. Diego Rivera" },
      { name: "description", content: "Registro fotográfico de progreso por fecha." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    patient: typeof s.patient === "string" ? s.patient : undefined,
  }),
  component: PhotosPage,
});
