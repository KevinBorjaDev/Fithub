import { DashboardPage } from "@/features/dashboard/components/dashboard-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Panel — Lic. Diego Rivera" },
      {
        name: "description",
        content:
          "Consulta tu progreso, planes nutricionales y rutinas de entrenamiento en tu panel personal con el Lic. Diego Rivera.",
      },
      { property: "og:title", content: "Panel — Lic. Diego Rivera" },
      {
        property: "og:description",
        content:
          "Sigue tu evolución, mediciones y planes de nutrición y entrenamiento desde tu panel personal.",
      },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});
