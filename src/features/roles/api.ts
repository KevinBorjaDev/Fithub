import { FunctionsHttpError } from "@supabase/supabase-js";

import type { Action } from "@/features/roles/actions";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

/** Funcionalidad de la app con las acciones (ver, editar, eliminar) que admite. */
export type Feature = Tables<"features"> & { permissions: Tables<"permissions">[] };
/**
 * Los permisos van como texto y no como `Permission`: incluyen los de funcionalidades creadas
 * desde la app, que el código todavía no conoce.
 */
export type Role = Tables<"roles"> & { permissions: string[] };
export type RoleAssignment = { user_id: string; role: string };

/** Códigos de Postgres que se traducen a mensajes para el usuario. */
const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

export async function fetchFeatures(): Promise<Feature[]> {
  const { data, error } = await supabase
    .from("features")
    .select("*, permissions(*)")
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

/** Roles con sus permisos: primero los de sistema, luego los creados por el admin. */
export async function fetchRoles(): Promise<Role[]> {
  const { data, error } = await supabase
    .from("roles")
    .select("*, role_permissions(permission)")
    .order("is_system", { ascending: false })
    .order("name");
  if (error) throw error;
  return (data ?? []).map(({ role_permissions, ...role }) => ({
    ...role,
    permissions: role_permissions.map((rp) => rp.permission),
  }));
}

type FeatureInput = { name: string; description: string; actions: Action[] };

/** Crea la funcionalidad y sus permisos en una sola transacción. */
export async function createFeature({ name, description, actions }: FeatureInput) {
  const key = keyFromName(name, "f");
  if (key.length < 2) throw new Error("El nombre de la funcionalidad es demasiado corto.");
  const { error } = await supabase.rpc("create_feature", {
    _key: key,
    _name: name,
    _description: description,
    _actions: actions,
  });
  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      throw new Error("Ya existe una funcionalidad con ese nombre.");
    }
    throw error;
  }
}

/** Edita la funcionalidad. En las de sistema la BD ignora `actions`. */
export async function updateFeature(key: string, { name, description, actions }: FeatureInput) {
  const { error } = await supabase.rpc("update_feature", {
    _key: key,
    _name: name,
    _description: description,
    _actions: actions,
  });
  if (error) throw error;
}

/** Borra una funcionalidad propia; sus permisos desaparecen también de los roles. */
export async function deleteFeature(key: string) {
  const { error } = await supabase.from("features").delete().eq("key", key);
  if (error) throw error;
}

/**
 * Clave estable a partir de un nombre: "Nutri asociado" → "nutri_asociado". No cambia al
 * renombrar. `prefix` se usa si el nombre no empieza por letra.
 */
function keyFromName(name: string, prefix: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return /^[a-z]/.test(slug) ? slug : `${prefix}_${slug}`.slice(0, 40);
}

export async function createRole(input: { name: string; description: string | null }) {
  const key = keyFromName(input.name, "rol");
  if (key.length < 2) throw new Error("El nombre del rol es demasiado corto.");
  const { error } = await supabase
    .from("roles")
    .insert({ key, name: input.name, description: input.description });
  if (error) {
    if (error.code === UNIQUE_VIOLATION) throw new Error("Ya existe un rol con ese nombre.");
    throw error;
  }
  return key;
}

export async function updateRole(key: string, patch: { name: string; description: string | null }) {
  const { error } = await supabase.from("roles").update(patch).eq("key", key);
  if (error) throw error;
}

export async function deleteRole(key: string) {
  const { error } = await supabase.from("roles").delete().eq("key", key);
  if (error) {
    if (error.code === FOREIGN_KEY_VIOLATION) {
      throw new Error("El rol está asignado a usuarios: quítaselo antes de borrarlo.");
    }
    throw error;
  }
}

/** Deja el rol con exactamente los permisos `next` (agrega y quita la diferencia). */
export async function setRolePermissions(role: Role, next: string[]) {
  const toAdd = next.filter((p) => !role.permissions.includes(p));
  const toRemove = role.permissions.filter((p) => !next.includes(p));
  if (toAdd.length > 0) {
    const { error } = await supabase
      .from("role_permissions")
      .insert(toAdd.map((permission) => ({ role: role.key, permission })));
    if (error) throw error;
  }
  if (toRemove.length > 0) {
    const { error } = await supabase
      .from("role_permissions")
      .delete()
      .eq("role", role.key)
      .in("permission", toRemove);
    if (error) throw error;
  }
}

/** Todas las asignaciones usuario → rol (solo el admin las ve todas). */
export async function fetchRoleAssignments(): Promise<RoleAssignment[]> {
  const { data, error } = await supabase.from("user_roles").select("user_id, role");
  if (error) throw error;
  return data ?? [];
}

/**
 * Llama a la Edge Function `create-user`. Crear o modificar cuentas ajenas necesita la clave de
 * servicio, que no puede estar en el navegador.
 */
async function callUserFunction<T>(body: Record<string, string>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>("create-user", { body });
  if (data && !error) return data;
  if (error instanceof FunctionsHttpError) {
    // El motivo viene en el cuerpo de la respuesta, no en el mensaje del error.
    const response = await (error.context as Response).json().catch(() => null);
    throw new Error(response?.error ?? "No se pudo completar la operación");
  }
  throw new Error("No se pudo contactar con el servidor. Inténtalo de nuevo.");
}

/** Crea una cuenta del equipo, pendiente y con su rol. Devuelve su contraseña provisional. */
export async function createUser(input: { fullName: string; email: string; role: string }) {
  const { password } = await callUserFunction<{ password: string }>({
    full_name: input.fullName,
    email: input.email,
    role: input.role,
  });
  return password;
}

/** Genera otra contraseña provisional para una cuenta que sigue pendiente. */
export async function resetProvisionalPassword(userId: string) {
  const { password } = await callUserFunction<{ password: string }>({ reset_user_id: userId });
  return password;
}

/** Cambia el nombre y el correo de acceso de alguien del equipo. */
export async function updateUser(input: { userId: string; fullName: string; email: string }) {
  await callUserFunction<{ id: string }>({
    update_user_id: input.userId,
    full_name: input.fullName,
    email: input.email,
  });
}

/** Cada usuario tiene un solo rol: asignar uno reemplaza al que tenía. */
export async function assignRole(userId: string, role: string) {
  const { error } = await supabase
    .from("user_roles")
    .upsert({ user_id: userId, role }, { onConflict: "user_id" });
  if (error) throw error;
}
