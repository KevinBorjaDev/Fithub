import { AdminSurveysPage } from "@/features/surveys/components/admin-surveys-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin-surveys")({
  head: () => ({
    meta: [
      { title: "Encuestas mensuales — Panel administrador" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSurveysPage,
});
