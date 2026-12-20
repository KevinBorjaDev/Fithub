// Espejo del catálogo `permissions` de la BD: funcionalidad × acción (migración
// 20261216233000_rbac_features). "edit" incluye crear; "edit" y "delete" incluyen "view".
// Si se agrega un permiso allí, se agrega aquí para poder usarlo en `can(...)`.
export const PERMISSIONS = [
  "patients.view",
  "patients.edit",
  "measurements.view",
  "measurements.edit",
  "measurements.delete",
  "documents.view",
  "documents.edit",
  "documents.delete",
  "photos.view",
  "photos.edit",
  "photos.delete",
  "nutrition_plans.view",
  "nutrition_plans.edit",
  "nutrition_plans.delete",
  "training.view",
  "training.edit",
  "training.delete",
  "surveys.view",
  "library.edit",
  "library.delete",
  "site.edit",
  "site.delete",
  "catalogs.edit",
  "catalogs.delete",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Rol de sistema: existe en toda instancia y no se puede editar ni borrar. */
export const ADMIN_ROLE = "admin";

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}
