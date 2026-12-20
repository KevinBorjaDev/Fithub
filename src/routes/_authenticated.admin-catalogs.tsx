import { CatalogsPage } from "@/features/catalogs/components/catalogs-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin-catalogs")({
  head: () => ({
    meta: [{ title: "Catálogos — Panel administrador" }, { name: "robots", content: "noindex" }],
  }),
  component: CatalogsPage,
});
