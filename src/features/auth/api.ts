import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { ACTIVE_STATUS, PENDING_STATUS } from "@/features/profiles/status";
import { isPermission, type Permission } from "./permissions";

/** Clave de un rol del equipo ("admin" o uno creado por el admin). Los pacientes no tienen rol. */
export type AppRole = string;

/** Proveedores sociales que ofrece la pantalla de acceso. */
export type OAuthProvider = "google" | "apple";

export async function getSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/** Escucha los cambios de sesión. Devuelve la función para dejar de escuchar. */
export function onSessionChange(callback: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUp(input: {
  email: string;
  password: string;
  fullName?: string;
}): Promise<void> {
  const { error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: window.location.origin,
      data: { full_name: input.fullName },
    },
  });
  if (error) throw error;
}

/** Envía el correo de recuperación, que lleva a /reset-password. */
export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw error;
}

/**
 * Cambia la contraseña del usuario actual. Si su cuenta estaba pendiente (creada por el admin con
 * una contraseña provisional), queda activa.
 */
export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error?.code === "same_password") {
    throw new Error("La nueva contraseña debe ser distinta de la actual");
  }
  if (error) throw error;
  const session = await getSession();
  if (!session) throw new Error("Tu sesión terminó. Vuelve a iniciar sesión.");
  const { error: statusError } = await supabase
    .from("profiles")
    .update({ status: ACTIVE_STATUS })
    .eq("id", session.user.id)
    .eq("status", PENDING_STATUS);
  if (statusError) throw statusError;
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

/**
 * Inicia el flujo OAuth contra Supabase (redirección al proveedor y vuelta a la app).
 * Si todo va bien el navegador ya está navegando fuera y la promesa no llega a resolverse.
 */
export async function signInWithProvider(provider: OAuthProvider): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: window.location.origin },
  });
  if (error) throw error;
}

/**
 * Pregunta a Supabase qué proveedores sociales están habilitados en el proyecto.
 * Así los botones se activan solos cuando se configuran Google o Apple en el
 * dashboard, en vez de ofrecer un botón que falla al pulsarlo.
 */
export async function fetchEnabledProviders(): Promise<Record<OAuthProvider, boolean>> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
  if (!res.ok) throw new Error("No se pudo consultar la configuración de acceso");
  const settings = (await res.json()) as { external?: Partial<Record<OAuthProvider, boolean>> };
  return {
    google: settings.external?.google === true,
    apple: settings.external?.apple === true,
  };
}

/** Permisos efectivos del usuario actual (el rol admin los tiene todos). */
export async function fetchMyPermissions(): Promise<Permission[]> {
  const { data, error } = await supabase.rpc("my_permissions");
  if (error) throw error;
  return (data ?? []).filter(isPermission);
}

export async function fetchUserRoles(userId: string): Promise<AppRole[]> {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw error;
  return (data ?? []).map((r) => r.role);
}
