import { SurveyPage } from "@/features/surveys/components/survey-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/survey")({
  head: () => ({
    meta: [
      { title: "Encuesta mensual — Lic. Diego Rivera" },
      {
        name: "description",
        content: "Encuesta mensual de seguimiento nutricional y de entrenamiento.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SurveyPage,
});
