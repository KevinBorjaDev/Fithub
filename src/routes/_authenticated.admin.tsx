import { AdminPage } from "@/features/admin/components/admin-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [{ title: "Administración — Lic. Diego Rivera" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPage,
});
