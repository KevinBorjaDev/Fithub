// Lógica de create-user, separada de index.ts para poder probarla sin Deno ni Supabase.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const EMAIL_TAKEN = "Ya existe un usuario con ese correo";

function invalidData(fullName: string, email: string): string | null {
  if (!fullName || fullName.length > 120) return "Escribe un nombre válido";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    return "Escribe un correo válido";
  }
  return null;
}

/**
 * Contraseña provisional, tipo "Kf7m-Rw2x-Hn9c". Sin caracteres que se confundan al dictarla
 * (0/O, 1/l/I) y siempre con mayúsculas, minúsculas, números y un símbolo.
 */
export function provisionalPassword(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  for (;;) {
    const values = crypto.getRandomValues(new Uint32Array(12));
    const raw = Array.from(values, (v) => chars[v % chars.length]).join("");
    if (/[A-Z]/.test(raw) && /[a-z]/.test(raw) && /\d/.test(raw)) {
      return raw.match(/.{4}/g)!.join("-");
    }
  }
}

/**
 * Cuentas del equipo (todas menos las de pacientes).
 *
 *   { full_name, email, role }              crea la cuenta, pendiente y con su rol
 *   { reset_user_id }                       genera otra contraseña provisional, si sigue pendiente
 *   { update_user_id, full_name, email }    cambia el nombre y el correo de acceso
 *
 * Las dos primeras responden con la contraseña, que no se guarda en ningún sitio: el admin la ve
 * una sola vez.
 * `admin` es un cliente con la clave de servicio, que se salta RLS: por eso aquí se comprueba a
 * mano que quien llama sea administrador.
 */
export async function handleCreateUser(req: Request, admin: SupabaseClient): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return reply(405, { error: "Método no permitido" });

  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return reply(401, { error: "Inicia sesión para continuar" });
  const { data: caller, error: callerError } = await admin.auth.getUser(token);
  if (callerError || !caller.user) return reply(401, { error: "Tu sesión no es válida" });

  const { data: isAdmin, error: adminError } = await admin.rpc("has_role", {
    _user_id: caller.user.id,
    _role: "admin",
  });
  if (adminError) return reply(500, { error: "No se pudo comprobar tu rol" });
  if (isAdmin !== true)
    return reply(403, { error: "Solo el administrador puede gestionar usuarios" });

  const body = await req.json().catch(() => null);
  const resetUserId = text(body?.reset_user_id);
  if (resetUserId) return resetPassword(admin, resetUserId);
  const updateUserId = text(body?.update_user_id);
  if (updateUserId) return updateUser(admin, updateUserId, body);
  return createUser(admin, body);
}

async function createUser(
  admin: SupabaseClient,
  body: Record<string, unknown> | null,
): Promise<Response> {
  const fullName = text(body?.full_name);
  const email = text(body?.email).toLowerCase();
  const role = text(body?.role);
  const invalid = invalidData(fullName, email);
  if (invalid) return reply(400, { error: invalid });
  if (role === "patient") return reply(400, { error: "Los pacientes se registran desde la app" });

  const { data: roleRow, error: roleError } = await admin
    .from("roles")
    .select("key")
    .eq("key", role)
    .maybeSingle();
  if (roleError) return reply(500, { error: "No se pudo comprobar el rol" });
  if (!roleRow) return reply(400, { error: "El rol elegido no existe" });

  // El trigger on_auth_user_created crea el perfil (activo) y asigna el rol "patient".
  const password = provisionalPassword();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createError || !created.user) {
    if (createError?.code === "email_exists")
      return reply(409, {
        error: `${EMAIL_TAKEN}. Si es paciente, usa otro para su cuenta del equipo`,
      });
    console.error("createUser", createError);
    return reply(500, { error: "No se pudo crear el usuario" });
  }
  const userId = created.user.id;

  const { data: marked, error: statusError } = await admin
    .from("profiles")
    .update({ status: "pending" })
    .eq("id", userId)
    .select("id");
  const { error: assignError } = await admin
    .from("user_roles")
    .upsert({ user_id: userId, role }, { onConflict: "user_id" });

  if (statusError || marked?.length !== 1 || assignError) {
    console.error("cuenta incompleta", statusError, assignError);
    // Se deshace para poder reintentar con el mismo correo.
    const { error: undoError } = await admin.auth.admin.deleteUser(userId);
    if (undoError) {
      console.error("deleteUser", undoError);
      return reply(500, {
        error: "El usuario se creó, pero quedó incompleto: revisa su rol y estado en la lista",
      });
    }
    return reply(500, { error: "No se pudo asignar el rol, así que no se creó el usuario" });
  }

  return reply(201, { password });
}

async function resetPassword(admin: SupabaseClient, userId: string): Promise<Response> {
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("status")
    .eq("id", userId)
    .maybeSingle();
  if (profileError) return reply(500, { error: "No se pudo comprobar el usuario" });
  // Quien ya eligió su contraseña la cambia por su cuenta: aquí no se le puede pisar.
  if (profile?.status !== "pending") {
    return reply(409, { error: "Ese usuario ya activó su cuenta" });
  }

  const password = provisionalPassword();
  const { error } = await admin.auth.admin.updateUserById(userId, { password });
  if (error) {
    console.error("updateUserById", error);
    return reply(500, { error: "No se pudo cambiar la contraseña" });
  }
  return reply(200, { password });
}

async function updateUser(
  admin: SupabaseClient,
  userId: string,
  body: Record<string, unknown> | null,
): Promise<Response> {
  const fullName = text(body?.full_name);
  const email = text(body?.email).toLowerCase();
  const invalid = invalidData(fullName, email);
  if (invalid) return reply(400, { error: invalid });

  const { data: assignment, error: roleError } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();
  if (roleError) return reply(500, { error: "No se pudo comprobar el usuario" });
  if (!assignment) return reply(404, { error: "Ese usuario no existe" });
  if (assignment.role === "patient") {
    return reply(403, { error: "Los datos de un paciente se editan desde su ficha" });
  }

  const { data: found, error: userError } = await admin.auth.admin.getUserById(userId);
  if (userError || !found.user) return reply(500, { error: "No se pudo comprobar el usuario" });
  const previousEmail = found.user.email;
  const emailChanged = email !== previousEmail;

  // El correo vive en dos sitios: en Auth, con el que se inicia sesión, y en el perfil.
  if (emailChanged) {
    const { error } = await admin.auth.admin.updateUserById(userId, { email, email_confirm: true });
    if (error?.code === "email_exists") return reply(409, { error: EMAIL_TAKEN });
    if (error) {
      console.error("updateUserById", error);
      return reply(500, { error: "No se pudo cambiar el correo" });
    }
  }

  const { data: updated, error: profileError } = await admin
    .from("profiles")
    .update({ full_name: fullName, email })
    .eq("id", userId)
    .select("id");
  if (profileError || updated?.length !== 1) {
    console.error("profiles", profileError);
    if (emailChanged) {
      const { error: undoError } = await admin.auth.admin.updateUserById(userId, {
        email: previousEmail,
        email_confirm: true,
      });
      if (undoError) {
        console.error("deshacer correo", undoError);
        return reply(500, {
          error: `Ya entra con ${email}, pero no se actualizó la lista: vuelve a guardar`,
        });
      }
    }
    return reply(500, { error: "No se pudieron guardar los datos" });
  }
  return reply(200, { id: userId });
}
