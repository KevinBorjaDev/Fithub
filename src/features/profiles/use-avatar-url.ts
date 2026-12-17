import { BUCKETS, useSignedUrl } from "@/integrations/supabase/storage";

/**
 * URL mostrable de un avatar. `avatar_url` puede ser una URL externa (la foto del
 * proveedor OAuth) o una ruta dentro del bucket privado `avatars`, que hay que firmar.
 */
export function useAvatarUrl(avatarUrl: string | null | undefined): string | undefined {
  const isExternal = !!avatarUrl && avatarUrl.startsWith("http");
  const { data: signed } = useSignedUrl(BUCKETS.avatars, isExternal ? null : avatarUrl);
  return (isExternal ? avatarUrl : signed) ?? undefined;
}
