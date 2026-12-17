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
import { Card, CardContent } from "@/components/ui/card";
import { type PhotoSession } from "@/features/photos/api";
import { useSessionPhotoCount } from "@/features/photos/queries";
import { formatDateLong } from "@/lib/dates";

import { CalendarDays, Trash2 } from "lucide-react";

export function SessionCard({
  session,
  onOpen,
  onDelete,
}: {
  session: PhotoSession;
  onOpen: () => void;
  /** Sin esta función no se muestra el botón de eliminar. */
  onDelete?: () => void;
}) {
  const { data: count } = useSessionPhotoCount(session.id);
  return (
    <Card className="transition-all hover:border-primary/60 hover:-translate-y-0.5">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <button onClick={onOpen} className="text-left flex-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
              <CalendarDays className="h-3 w-3" /> Carpeta
            </div>
            <div className="text-lg font-semibold text-foreground mt-1">
              {formatDateLong(session.session_date)}
            </div>
            <Badge variant="outline" className="mt-3">
              {count ?? 0} / 4 fotos
            </Badge>
          </button>
          {onDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Eliminar carpeta de fotos"
                  className="text-muted-foreground hover:text-destructive shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Eliminar carpeta</AlertDialogTitle>
                  <AlertDialogDescription>
                    Se eliminarán todas las fotos y comentarios de esta fecha. Esta acción no se
                    puede deshacer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={onDelete}>Eliminar</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
