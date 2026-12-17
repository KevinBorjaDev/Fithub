import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { deleteSocialVideo, type Platform, type SocialVideo } from "@/features/program/api";
import { platformLabel } from "@/features/program/utils";
import { ExternalLink, Instagram, Link2, Music2, Pencil, Trash2, Youtube } from "lucide-react";
import { toast } from "sonner";

function PlatformIcon({ platform, className }: { platform: Platform; className?: string }) {
  if (platform === "tiktok") return <Music2 className={className} />;
  if (platform === "instagram") return <Instagram className={className} />;
  if (platform === "youtube") return <Youtube className={className} />;
  return <Link2 className={className} />;
}

export function VideoCard({
  video,
  canEdit,
  canDelete,
  onChanged,
  onEdit,
}: {
  video: SocialVideo;
  canEdit: boolean;
  canDelete: boolean;
  onChanged: () => void;
  onEdit: () => void;
}) {
  const remove = async () => {
    try {
      await deleteSocialVideo(video.id);
      toast.success("Video eliminado");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

  const openVideo = () => {
    // Si la app corre embebida en un iframe, abrir desde la ventana superior
    // evita los bloqueadores de popups; si falla, se navega en la misma pestaña.
    try {
      const top = window.top ?? window;
      const win = top.open(video.url, "_blank", "noopener,noreferrer");
      if (!win) {
        // Popup blocked — navigate the top frame instead
        top.location.href = video.url;
      }
    } catch {
      window.location.href = video.url;
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(video.url);
      toast.success("Enlace copiado");
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <PlatformIcon platform={video.platform} className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-medium text-foreground truncate">{video.title}</div>
          <Badge variant="outline" className="mt-1 text-[10px] uppercase tracking-wider">
            {platformLabel(video.platform)}
          </Badge>
        </div>
      </div>
      <div className="text-xs text-muted-foreground truncate">{video.url}</div>
      <div className="flex items-center flex-wrap gap-2 mt-auto">
        <Button size="sm" variant="outline" onClick={openVideo}>
          <ExternalLink className="h-3 w-3 mr-2" /> Ver video
        </Button>
        <Button size="sm" variant="ghost" onClick={copyLink} title="Copiar enlace">
          <Link2 className="h-3 w-3 mr-2" /> Copiar
        </Button>
        {canEdit && (
          <Button
            size="icon"
            variant="ghost"
            className="ml-auto text-muted-foreground"
            onClick={onEdit}
            title="Editar video"
          >
            <Pencil className="h-4 w-4" />
          </Button>
        )}
        {canDelete && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                aria-label="Eliminar video"
                size="icon"
                variant="ghost"
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Eliminar video</AlertDialogTitle>
                <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={remove}>Eliminar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}
