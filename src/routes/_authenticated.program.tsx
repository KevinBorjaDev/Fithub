import { ProgramPage } from "@/features/program/components/program-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/program")({
  head: () => ({
    meta: [
      { title: "Biblioteca del programa — Lic. Diego Rivera" },
      {
        name: "description",
        content: "Guías, materiales educativos, artículos científicos y videos.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProgramPage,
});
