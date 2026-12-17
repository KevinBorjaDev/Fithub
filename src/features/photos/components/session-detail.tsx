import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { updatePhotoSessionDate, type Photo, type PhotoSession } from "@/features/photos/api";
import { AngleSlot } from "@/features/photos/components/angle-slot";
import { Angle, ANGLES } from "@/features/photos/constants";
import { photoKeys, useSessionPhotos } from "@/features/photos/queries";
import { formatDateLong } from "@/lib/dates";

import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Loader2, Pencil, Save, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export function SessionDetail({
  session,
  canEdit,
  currentUserId,
}: {
  session: PhotoSession;
  canEdit: boolean;
  currentUserId: string | null;
}) {
  const isOwner = currentUserId === session.user_id;
  const qc = useQueryClient();
  const canEditDate = isOwner || canEdit;
  const [editingDate, setEditingDate] = useState(false);
  const [newDate, setNewDate] = useState(session.session_date);
  const [savingDate, setSavingDate] = useState(false);

  useEffect(() => {
    setNewDate(session.session_date);
    setEditingDate(false);
  }, [session.id, session.session_date]);

  const saveDate = async () => {
    if (!newDate || newDate === session.session_date) {
      setEditingDate(false);
      return;
    }
    setSavingDate(true);
    try {
      const data = await updatePhotoSessionDate(session.id, newDate);
      qc.setQueryData<PhotoSession[]>(photoKeys.sessions(session.user_id), (old) =>
        (old ?? [])
          .map((s) => (s.id === session.id ? data : s))
          .sort((a, b) => (a.session_date < b.session_date ? 1 : -1)),
      );
      qc.invalidateQueries({ queryKey: photoKeys.sessions(session.user_id) });
      toast.success("Fecha actualizada");
      setEditingDate(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar la fecha");
    } finally {
      setSavingDate(false);
    }
  };

  const { data: photos } = useSessionPhotos(session.id);

  const byAngle = useMemo(() => {
    const m: Partial<Record<Angle, Photo>> = {};
    photos?.forEach((p) => (m[p.angle] = p));
    return m;
  }, [photos]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
            <CalendarDays className="h-3 w-3" /> Carpeta
          </div>
          {editingDate ? (
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <Input
                aria-label="Nueva fecha"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-auto"
                disabled={savingDate}
              />
              <Button size="sm" onClick={saveDate} disabled={savingDate}>
                {savingDate ? (
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                ) : (
                  <Save className="h-3 w-3 mr-2" />
                )}
                Guardar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setNewDate(session.session_date);
                  setEditingDate(false);
                }}
                disabled={savingDate}
              >
                <X className="h-3 w-3 mr-2" /> Cancelar
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3 flex-wrap">
              <CardTitle className="text-xl">{formatDateLong(session.session_date)}</CardTitle>
              {canEditDate && (
                <Button size="sm" variant="outline" onClick={() => setEditingDate(true)}>
                  <Pencil className="h-3 w-3 mr-2" /> Cambiar fecha
                </Button>
              )}
            </div>
          )}
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {ANGLES.map((a) => (
          <AngleSlot
            key={a.key}
            session={session}
            angle={a.key}
            label={a.label}
            photo={byAngle[a.key] ?? null}
            canEdit={canEdit}
            isOwner={isOwner}
            onChanged={() => {
              qc.invalidateQueries({ queryKey: photoKeys.session(session.id) });
            }}
          />
        ))}
      </div>
    </div>
  );
}
