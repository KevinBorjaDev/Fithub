import { LoadingState, QueryErrorState } from "@/components/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createPhotoSession, deletePhotoSession, type PhotoSession } from "@/features/photos/api";
import { ReferencePanel } from "@/features/photos/components/reference-panel";
import { SessionCard } from "@/features/photos/components/session-card";
import { SessionDetail } from "@/features/photos/components/session-detail";
import { photoKeys, usePhotoSessions } from "@/features/photos/queries";
import { todayInLima } from "@/lib/dates";

import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowLeft, Camera, Loader2, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const routeApi = getRouteApi("/_authenticated/photos");

export function PhotosPage() {
  const { user, can, loading } = useAuth();
  const canView = can("photos.view");
  const canEdit = can("photos.edit");
  const canDelete = can("photos.delete");
  const { patient: patientParam } = routeApi.useSearch();
  const qc = useQueryClient();
  const [openSessionId, setOpenSessionId] = useState<string | null>(null);

  const targetUserId = canView && patientParam ? patientParam : (user?.id ?? null);
  const viewingOther = canView && !!patientParam && patientParam !== user?.id;

  const sessionsQuery = usePhotoSessions(targetUserId);
  const { data: sessions, isLoading } = sessionsQuery;

  const createSession = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sin sesión");
      if (viewingOther) throw new Error("Solo el paciente puede crear sus carpetas.");
      return createPhotoSession(targetUserId!, todayInLima());
    },
    onSuccess: (s) => {
      qc.setQueryData<PhotoSession[]>(photoKeys.sessions(targetUserId!), (old) => [
        s,
        ...(old ?? []),
      ]);
      qc.invalidateQueries({ queryKey: photoKeys.sessions(targetUserId!) });
      setOpenSessionId(s.id);
      toast.success("Carpeta creada");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteSession = useMutation({
    mutationFn: deletePhotoSession,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: photoKeys.sessions(targetUserId!) });
      setOpenSessionId(null);
      toast.success("Carpeta eliminada");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openSession = useMemo(
    () => sessions?.find((s) => s.id === openSessionId) ?? null,
    [sessions, openSessionId],
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-6">
      <ReferencePanel canEdit={canEdit} canDelete={canDelete} />
      {viewingOther && (
        <div className="rounded-md border border-primary/40 bg-primary/5 text-sm px-4 py-2">
          Viendo fotos de otro paciente como nutricionista. No podrás crear carpetas nuevas.
        </div>
      )}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <Link
            to="/dashboard"
            className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
          >
            <ArrowLeft className="h-3 w-3" /> Volver al panel
          </Link>
          <h1 className="text-2xl sm:text-3xl font-semibold text-foreground mt-1">
            Fotos de progreso
          </h1>
          <p className="text-sm text-muted-foreground">
            Crea una carpeta con la fecha de hoy y sube tus 4 fotos.
            {canEdit &&
              " Como administrador también puedes editar los comentarios del nutricionista."}
          </p>
        </div>
        {!openSession && !viewingOther && (
          <Button
            onClick={() => createSession.mutate()}
            disabled={createSession.isPending}
            style={{ background: "var(--gradient-primary)" }}
          >
            {createSession.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            Nueva carpeta (hoy)
          </Button>
        )}
        {openSession && (
          <Button variant="outline" onClick={() => setOpenSessionId(null)}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Volver a carpetas
          </Button>
        )}
      </div>

      {!openSession && (
        <>
          {sessionsQuery.isError ? (
            <QueryErrorState query={sessionsQuery} />
          ) : isLoading ? (
            <LoadingState />
          ) : sessions && sessions.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sessions.map((s) => (
                <SessionCard
                  key={s.id}
                  session={s}
                  onOpen={() => setOpenSessionId(s.id)}
                  onDelete={
                    !viewingOther || canDelete ? () => deleteSession.mutate(s.id) : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-10 text-center">
                <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <Camera className="h-6 w-6 text-primary" />
                </div>
                <div className="text-lg font-semibold text-foreground">Aún no tienes carpetas</div>
                <p className="text-sm text-muted-foreground mt-1">
                  Crea tu primera carpeta para subir tus 4 fotos del día.
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {openSession && (
        <SessionDetail session={openSession} canEdit={canEdit} currentUserId={user?.id ?? null} />
      )}
    </div>
  );
}
