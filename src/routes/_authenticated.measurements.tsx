import { MeasurementsPage } from "@/features/measurements/components/measurements-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/measurements")({
  head: () => ({
    meta: [
      { title: "Medidas antropométricas — Lic. Diego Rivera" },
      { name: "description", content: "Registra tus medidas corporales y visualiza tu progreso." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    patient: typeof s.patient === "string" ? s.patient : undefined,
  }),
  component: MeasurementsPage,
});
