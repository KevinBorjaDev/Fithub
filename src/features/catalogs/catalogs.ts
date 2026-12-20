import type { CatalogKind } from "./api";

/** Textos de cada catálogo en la pantalla que los administra. */
export const CATALOGS: Record<
  CatalogKind,
  { title: string; singular: string; empty: string; intro: string; placeholder: string }
> = {
  sports: {
    title: "Deportes",
    singular: "deporte",
    empty: "Sin deporte",
    intro: "Los deportes que se pueden elegir en la ficha de cada paciente.",
    placeholder: "Ej. Natación, Pádel",
  },
  goals: {
    title: "Objetivos",
    singular: "objetivo",
    empty: "Sin objetivo",
    intro:
      "Los objetivos que se pueden elegir en la ficha de cada paciente. La descripción se le muestra al paciente en su panel.",
    placeholder: "Ej. Mejora de hábitos",
  },
};
