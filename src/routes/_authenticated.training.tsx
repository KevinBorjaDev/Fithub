import { TrainingPage } from "@/features/training/components/training-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/training")({
  head: () => ({
    meta: [
      { title: "Plan de entrenamiento — Lic. Diego Rivera" },
      { name: "description", content: "Rutina semanal, cargas y progreso." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    patient: typeof s.patient === "string" ? s.patient : undefined,
  }),
  component: TrainingPage,
});
