import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type AppNotification = Tables<"notifications">;

/** Las 30 notificaciones más recientes del usuario (RLS filtra por dueño). */
export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  return data ?? [];
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteAllNotifications(userId: string): Promise<void> {
  const { error } = await supabase.from("notifications").delete().eq("user_id", userId);
  if (error) throw error;
}

/**
 * Escucha en tiempo real los cambios en las notificaciones del usuario.
 * Devuelve la función para cancelar la suscripción.
 */
export function subscribeToNotifications(
  userId: string,
  onChange: (event: {
    type: "INSERT" | "UPDATE" | "DELETE";
    notification?: AppNotification;
  }) => void,
): () => void {
  const channel = supabase
    .channel(`notif-${userId}`)
    .on<AppNotification>(
      "postgres_changes",
      { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      (payload) => {
        onChange({
          type: payload.eventType,
          notification: payload.eventType === "INSERT" ? payload.new : undefined,
        });
      },
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
