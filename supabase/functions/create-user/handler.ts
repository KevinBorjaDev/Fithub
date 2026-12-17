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

/**
 * Crea un usuario del equipo con su rol. `admin` es un cliente con la clave de servicio, que se
 * salta RLS: por eso aquí se comprueba a mano que quien llama sea administrador.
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
  if (isAdmin !== true) return reply(403, { error: "Solo el administrador puede crear usuarios" });

  const body = await req.json().catch(() => null);
  const fullName = text(body?.full_name);
  const email = text(body?.email).toLowerCase();
  const role = text(body?.role);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!fullName || fullName.length > 120) return reply(400, { error: "Escribe un nombre válido" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    return reply(400, { error: "Escribe un correo válido" });
  }
  if (password.length < 8 || password.length > 72) {
    return reply(400, { error: "La contraseña debe tener entre 8 y 72 caracteres" });
  }
  if (role === "patient") return reply(400, { error: "Los pacientes se registran desde la app" });

  const { data: roleRow, error: roleError } = await admin
    .from("roles")
    .select("key")
    .eq("key", role)
    .maybeSingle();
  if (roleError) return reply(500, { error: "No se pudo comprobar el rol" });
  if (!roleRow) return reply(400, { error: "El rol elegido no existe" });

  // El trigger on_auth_user_created crea el perfil y asigna el rol "patient".
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createError || !created.user) {
    if (createError?.code === "email_exists") {
      return reply(409, {
        error: "Ya existe un usuario con ese correo: cámbiale el rol desde la lista",
      });
    }
    if (createError?.code === "weak_password") {
      return reply(400, { error: "La contraseña es demasiado débil" });
    }
    console.error("createUser", createError);
    return reply(500, { error: "No se pudo crear el usuario" });
  }

  const { error: assignError } = await admin
    .from("user_roles")
    .upsert({ user_id: created.user.id, role }, { onConflict: "user_id" });
  if (assignError) {
    // Sin su rol quedaría como paciente: se deshace para poder reintentar con el mismo correo.
    console.error("user_roles", assignError);
    const { error: undoError } = await admin.auth.admin.deleteUser(created.user.id);
    if (undoError) {
      console.error("deleteUser", undoError);
      return reply(500, {
        error: "El usuario se creó como paciente, sin el rol elegido: cámbialo desde la lista",
      });
    }
    return reply(500, { error: "No se pudo asignar el rol, así que no se creó el usuario" });
  }

  return reply(201, { id: created.user.id });
}
