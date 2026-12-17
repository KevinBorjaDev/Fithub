import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAvatarUrl } from "@/features/profiles/use-avatar-url";
import { cn } from "@/lib/utils";

/** Avatar de un paciente en listas: su foto o, si no hay, sus iniciales. */
export function ProfileAvatar({
  profile,
  className,
}: {
  profile: { avatar_url: string | null; full_name: string | null; email: string | null };
  className?: string;
}) {
  const src = useAvatarUrl(profile.avatar_url);
  const name = profile.full_name ?? profile.email ?? "?";
  return (
    <Avatar className={cn("h-10 w-10", className)}>
      <AvatarImage src={src} alt={`Foto de ${name}`} />
      <AvatarFallback>{name.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}
