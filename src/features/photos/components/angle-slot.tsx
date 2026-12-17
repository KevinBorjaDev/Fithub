import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  updatePhoto,
  uploadSessionPhoto,
  type Photo,
  type PhotoSession,
} from "@/features/photos/api";
import { Angle } from "@/features/photos/constants";
import { BUCKETS, useSignedUrl } from "@/integrations/supabase/storage";
import { Camera, Loader2, Save, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export function AngleSlot({
  session,
  angle,
  label,
  photo,
  canEdit,
  isOwner,
  onChanged,
}: {
  session: PhotoSession;
  angle: Angle;
  label: string;
  photo: Photo | null;
  canEdit: boolean;
  isOwner: boolean;
  onChanged: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { data: signedImg } = useSignedUrl(BUCKETS.patientPhotos, photo?.storage_path);
  const imgUrl = signedImg ?? undefined;
  const [patientComment, setPatientComment] = useState(photo?.patient_comment ?? "");
  const [nutriComment, setNutriComment] = useState(photo?.nutritionist_comment ?? "");
  const [savingPatient, setSavingPatient] = useState(false);
  const [savingNutri, setSavingNutri] = useState(false);

  useEffect(() => {
    setPatientComment(photo?.patient_comment ?? "");
    setNutriComment(photo?.nutritionist_comment ?? "");
  }, [photo?.id, photo?.patient_comment, photo?.nutritionist_comment]);

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Debe ser una imagen.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("La imagen no debe superar los 10 MB.");
      return;
    }
    setUploading(true);
    try {
      await uploadSessionPhoto({ session, angle, file, current: photo });
      toast.success("Foto subida");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir la foto");
    } finally {
      setUploading(false);
    }
  };

  const savePatient = async () => {
    if (!photo) {
      toast.error("Sube primero la foto.");
      return;
    }
    setSavingPatient(true);
    try {
      await updatePhoto(photo.id, { patient_comment: patientComment });
      toast.success("Comentario del paciente guardado");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSavingPatient(false);
    }
  };

  const saveNutri = async () => {
    if (!photo) {
      toast.error("Aún no hay foto.");
      return;
    }
    setSavingNutri(true);
    try {
      await updatePhoto(photo.id, { nutritionist_comment: nutriComment });
      toast.success("Comentario del nutricionista guardado");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSavingNutri(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{label}</CardTitle>
          {photo ? (
            <Badge variant="outline" className="text-[10px]">
              Subida
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-[10px]">
              Pendiente
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-muted/40 border border-border flex items-center justify-center">
          {imgUrl ? (
            <img src={imgUrl} alt={label} className="h-full w-full object-cover" />
          ) : (
            <div className="text-center text-muted-foreground text-sm">
              <Camera className="h-8 w-8 mx-auto mb-2 opacity-60" />
              Sin foto
            </div>
          )}
        </div>

        {isOwner && (
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onUpload}
            />
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" /> Subiendo…
                </>
              ) : (
                <>
                  <Upload className="h-3 w-3 mr-2" />
                  {photo ? "Reemplazar foto" : "Subir foto"}
                </>
              )}
            </Button>
          </div>
        )}

        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Comentario del paciente
          </label>
          <Textarea
            aria-label="Comentario del paciente"
            value={patientComment}
            onChange={(e) => setPatientComment(e.target.value)}
            placeholder={
              isOwner ? "¿Cómo te ves? Sensaciones, notas…" : "Sin comentario del paciente"
            }
            rows={3}
            disabled={!isOwner || !photo}
          />
          {isOwner && (
            <Button
              size="sm"
              variant="secondary"
              onClick={savePatient}
              disabled={savingPatient || !photo}
            >
              {savingPatient ? (
                <Loader2 className="h-3 w-3 mr-2 animate-spin" />
              ) : (
                <Save className="h-3 w-3 mr-2" />
              )}
              Guardar
            </Button>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Comentario del nutricionista
          </label>
          <Textarea
            aria-label="Comentario del nutricionista"
            value={nutriComment}
            onChange={(e) => setNutriComment(e.target.value)}
            placeholder={
              canEdit ? "Observaciones profesionales…" : "Aún sin comentario del nutricionista"
            }
            rows={3}
            disabled={!canEdit || !photo}
          />
          {canEdit && (
            <Button
              size="sm"
              variant="secondary"
              onClick={saveNutri}
              disabled={savingNutri || !photo}
            >
              {savingNutri ? (
                <Loader2 className="h-3 w-3 mr-2 animate-spin" />
              ) : (
                <Save className="h-3 w-3 mr-2" />
              )}
              Guardar
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
