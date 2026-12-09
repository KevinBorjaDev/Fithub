import { KnowYourNutri } from "@/components/know-your-nutri";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stat } from "@/features/dashboard/components/stat";
import { WeeklyReminder } from "@/features/dashboard/components/weekly-reminder";
import { calcAge, calcBMI, daysUntil } from "@/features/dashboard/utils";
import { ModuleCard } from "@/features/modules/components/module-card";
import { MODULES } from "@/features/modules/modules";
import { uploadAvatar } from "@/features/profiles/api";
import { profileKeys, useProfile } from "@/features/profiles/queries";
import { useAuth } from "@/hooks/use-auth";
import { BUCKETS, useSignedUrl } from "@/integrations/supabase/storage";
import { formatDateShort } from "@/lib/dates";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CalendarDays, Camera, Loader2, Target, Trophy } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const { data: profile } = useProfile(user?.id);

  // avatar_url puede ser una URL externa (p. ej. la foto de Google) o una ruta del bucket.
  const rawAvatar = profile?.avatar_url ?? null;
  const isExternalAvatar = !!rawAvatar && rawAvatar.startsWith("http");
  const { data: signedAvatar } = useSignedUrl(BUCKETS.avatars, isExternalAvatar ? null : rawAvatar);
  const avatarSrc = (isExternalAvatar ? rawAvatar : signedAvatar) ?? undefined;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) {
      toast.error("El archivo debe ser una imagen.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("La imagen no debe superar los 5 MB.");
      return;
    }
    setUploading(true);
    try {
      await uploadAvatar(user.id, file);
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
      toast.success("Foto actualizada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir la foto");
    } finally {
      setUploading(false);
    }
  };

  const name = profile?.full_name || user?.email?.split("@")[0] || "";
  const initials = (name || "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const age = calcAge(profile?.birth_date ?? null);
  const bmi = calcBMI(
    profile?.weight_kg ? Number(profile.weight_kg) : null,
    profile?.height_cm ? Number(profile.height_cm) : null,
  );
  const daysLeft = daysUntil(profile?.program_end_date ?? null);
  const showEndingSoon = daysLeft !== null && daysLeft <= 5 && daysLeft >= 0;
  const endedAlready = daysLeft !== null && daysLeft < 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Welcome card - MANDATORY institutional message */}
      <Card
        className="border-primary/30 overflow-hidden relative"
        style={{ background: "var(--gradient-hero)", boxShadow: "var(--shadow-elegant)" }}
      >
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{ background: "var(--gradient-primary)" }}
        />
        <CardContent className="relative p-6 sm:p-10">
          <Badge
            variant="secondary"
            className="mb-4 bg-primary/20 text-primary-foreground border-primary/30"
          >
            Mensaje de tu nutricionista
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-semibold text-foreground leading-tight">
            Hola, soy el Lic. Diego Rivera, nutricionista especialista en deporte.
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed max-w-3xl">
            Quiero felicitarte por dar este gran paso hacia una mejora en tu salud, estética y
            rendimiento físico. Estoy seguro de que, con compromiso y constancia, lograremos
            excelentes resultados.
          </p>
        </CardContent>
      </Card>

      {(showEndingSoon || endedAlready) && (
        <Card className="border-amber-500/50 bg-amber-500/10">
          <CardContent className="p-5 sm:p-6 flex gap-4 items-start">
            <div className="h-10 w-10 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            </div>
            <div className="flex-1">
              <div className="font-semibold text-foreground">
                {endedAlready
                  ? "Tu mes de tratamiento ha culminado"
                  : daysLeft === 0
                    ? "Hoy culmina tu mes de tratamiento"
                    : `Faltan ${daysLeft} día${daysLeft === 1 ? "" : "s"} para culminar tu mes de tratamiento`}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Para poder elaborar tu nuevo plan nutricional y de entrenamiento, por favor sube tus{" "}
                <span className="font-medium text-foreground">nuevas fotos</span>, tus{" "}
                <span className="font-medium text-foreground">medidas actualizadas</span> y completa
                la{" "}
                <span className="font-medium text-foreground">encuesta mensual de seguimiento</span>
                .
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <WeeklyReminder />

      {/* Profile card */}
      <Card style={{ boxShadow: "var(--shadow-elegant)" }}>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <CardTitle className="text-lg">Tu perfil</CardTitle>
            <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 min-w-[220px]">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <CalendarDays className="h-3 w-3" />
                Programa
              </div>
              <div className="text-sm text-foreground mt-0.5">
                <span className="text-muted-foreground">Inicio: </span>
                <span className="font-medium">
                  {formatDateShort(profile?.program_start_date ?? null)}
                </span>
              </div>
              <div className="text-sm text-foreground">
                <span className="text-muted-foreground">Término: </span>
                <span className="font-medium">
                  {formatDateShort(profile?.program_end_date ?? null)}
                </span>
              </div>
              <div className="text-[10px] text-muted-foreground mt-1">
                Solo el administrador puede editar estas fechas.
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
            <Avatar className="h-40 w-40 sm:h-48 sm:w-48 rounded-2xl border-2 border-primary/40 shadow-md overflow-hidden">
              <AvatarImage
                src={avatarSrc}
                alt={name ? `Foto de perfil de ${name}` : "Foto de perfil"}
                className="h-full w-full object-cover"
              />
              <AvatarFallback className="bg-primary/20 text-primary-foreground text-3xl font-semibold rounded-2xl">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-4 w-full">
              <div>
                <div className="text-xl font-semibold text-foreground">{name || "Sin nombre"}</div>
                <div className="text-sm text-muted-foreground">{user?.email}</div>
                <div className="mt-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                        Subiendo…
                      </>
                    ) : (
                      <>
                        <Camera className="h-3 w-3 mr-2" />
                        {profile?.avatar_url ? "Cambiar foto" : "Subir foto"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat label="Edad" value={age ? `${age} años` : "—"} />
                <Stat label="Peso" value={profile?.weight_kg ? `${profile.weight_kg} kg` : "—"} />
                <Stat label="Talla" value={profile?.height_cm ? `${profile.height_cm} cm` : "—"} />
                <Stat label="IMC" value={bmi ?? "—"} />
                <Stat
                  label="Deporte"
                  value={profile?.sport ?? "—"}
                  icon={<Trophy className="h-3 w-3" />}
                  className="col-span-2"
                  wrap
                />
                <Stat
                  label="Objetivo"
                  value={profile?.goal ?? "—"}
                  icon={<Target className="h-3 w-3" />}
                  className="col-span-2"
                  wrap
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <KnowYourNutri />

      {/* Modules */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Tus módulos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULES.map((m) => (
            <ModuleCard key={m.id} module={m} isAdmin={isAdmin} />
          ))}
        </div>
      </div>
    </div>
  );
}
