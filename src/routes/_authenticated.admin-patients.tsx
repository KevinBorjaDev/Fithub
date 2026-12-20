import { PatientsPage } from "@/features/admin/components/patients-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin-patients")({
  head: () => ({
    meta: [
      { title: "Administrar pacientes — Panel administrador" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PatientsPage,
});
