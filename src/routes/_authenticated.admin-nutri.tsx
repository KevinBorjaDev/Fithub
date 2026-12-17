import { AdminNutriPage } from "@/features/nutri/components/admin-nutri-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin-nutri")({
  head: () => ({
    meta: [
      { title: "Conoce a tu Nutri — Administración" },
      {
        name: "description",
        content: "Gestiona el contenido, fotografías y visibilidad del panel Conoce a tu Nutri.",
      },
      { property: "og:title", content: "Conoce a tu Nutri — Administración" },
      {
        property: "og:description",
        content: "Edita la información profesional y las fotografías del nutricionista deportivo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminNutriPage,
});
