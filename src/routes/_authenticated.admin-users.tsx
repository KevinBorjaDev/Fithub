import { UsersPage } from "@/features/roles/components/users-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin-users")({
  head: () => ({
    meta: [
      { title: "Administrar usuarios — Panel administrador" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: UsersPage,
});
