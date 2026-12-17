/** Acciones que puede tener una funcionalidad. Espejo del CHECK de `permissions.action`. */
export const ACTIONS = [
  { key: "view", label: "Ver" },
  { key: "edit", label: "Editar" },
  { key: "delete", label: "Eliminar" },
] as const;

export type Action = (typeof ACTIONS)[number]["key"];
