import { DocumentsPage } from "@/features/documents/components/documents-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => ({
    meta: [
      { title: "Documentos — Lic. Diego Rivera" },
      {
        name: "description",
        content: "Sube exámenes, bioimpedancia, ficha nutricional y tratamiento médico.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    patient: typeof s.patient === "string" ? s.patient : undefined,
  }),
  component: DocumentsPage,
});
