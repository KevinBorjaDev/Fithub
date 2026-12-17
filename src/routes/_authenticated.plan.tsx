import { PlanPage } from "@/features/nutrition-plans/components/plan-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/plan")({
  head: () => ({
    meta: [
      { title: "Plan nutricional — Lic. Diego Rivera" },
      { name: "description", content: "Consulta tu plan nutricional actualizado en PDF." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    patient: typeof s.patient === "string" ? s.patient : undefined,
  }),
  component: PlanPage,
});
