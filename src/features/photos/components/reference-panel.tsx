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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { deletePhotoReference, savePhotoReference } from "@/features/photos/api";
import { REF_ALLOWED_EXT, REF_MAX_MB } from "@/features/photos/constants";
import { photoKeys, usePhotoReference } from "@/features/photos/queries";
import { BUCKETS, useSignedUrl } from "@/integrations/supabase/storage";
import { useQueryClient } from "@tanstack/react-query";
import { Download, FileText, ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export function ReferencePanel({ canEdit, canDelete }: { canEdit: boolean; canDelete: boolean }) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const { data: ref, isLoading } = usePhotoReference();
  const { data: signed } = useSignedUrl(BUCKETS.photoReference, ref?.storage_path);
  const signedUrl = signed ?? undefined;
  const isImage = (ref?.mime_type ?? "").startsWith("image/");

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!REF_ALLOWED_EXT.includes(ext)) {
      toast.error(`Formato no permitido. Usa: ${REF_ALLOWED_EXT.join(", ")}.`);
      return;
    }
    if (file.size > REF_MAX_MB * 1024 * 1024) {
      toast.error(`El archivo no debe superar los ${REF_MAX_MB} MB.`);
      return;
    }
    setUploading(true);
    try {
      await savePhotoReference({ file, current: ref ?? null });
      toast.success("Referencia actualizada");
      qc.invalidateQueries({ queryKey: photoKeys.reference() });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  };

  const onRemove = async () => {
    if (!ref) return;
    try {
      await deletePhotoReference(ref);
      toast.success("Referencia eliminada");
      qc.invalidateQueries({ queryKey: photoKeys.reference() });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

  if (isLoading) return null;
  if (!ref && !canEdit) return null;

  return (
    <Card className="border-primary/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Referencia para tus fotos</CardTitle>
          </div>
          {(canEdit || canDelete) && (
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.ppt,.pptx"
                onChange={onUpload}
              />
              {canEdit && (
                <Button
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  style={{ background: "var(--gradient-primary)" }}
                >
                  {uploading ? (
                    <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-3 w-3 mr-2" />
                  )}
                  {ref ? "Reemplazar" : "Subir referencia"}
                </Button>
              )}
              {ref && canDelete && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      aria-label="Eliminar referencia"
                      size="icon"
                      variant="ghost"
                      className="text-muted-foreground hover:text-destructive h-8 w-8"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Eliminar referencia</AlertDialogTitle>
                      <AlertDialogDescription>
                        Los pacientes dejarán de ver esta referencia.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={onRemove}>Eliminar</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Usa esta imagen como guía de postura y encuadre para las 4 fotos (frontal, posterior,
          perfil izq. y der.).
        </p>
      </CardHeader>
      <CardContent className="pt-0">
        {ref ? (
          isImage && signedUrl ? (
            <div className="w-full overflow-hidden rounded-md bg-muted">
              <img
                src={signedUrl}
                alt={ref.title ?? "Referencia de fotos"}
                className="w-full h-auto max-h-72 object-contain mx-auto"
              />
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 p-4 rounded-md border border-border bg-muted/40">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="h-5 w-5 text-primary shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{ref.original_filename}</div>
                  <div className="text-xs text-muted-foreground">Documento de referencia</div>
                </div>
              </div>
              {signedUrl && (
                <Button size="sm" variant="outline" asChild>
                  <a href={signedUrl} target="_blank" rel="noreferrer">
                    <Download className="h-3 w-3 mr-2" /> Abrir
                  </a>
                </Button>
              )}
            </div>
          )
        ) : (
          <div className="text-sm text-muted-foreground italic">
            Aún no has subido una referencia. Sube una imagen panorámica o documento guía para los
            pacientes.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
