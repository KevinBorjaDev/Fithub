import { Button } from "@/components/ui/button";
import { deleteMeasurementReference, saveMeasurementReference } from "@/features/measurements/api";
import { measurementKeys } from "@/features/measurements/queries";
import { BUCKETS, useSignedUrl } from "@/integrations/supabase/storage";
import type { Tables } from "@/integrations/supabase/types";
import { useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export type MeasurementRef = Tables<"measurement_references">;

const REF_ALLOWED_EXT_M = ["jpg", "jpeg", "png", "webp", "gif"];
const REF_MAX_MB_M = 5;

export function FieldRefThumb({
  fieldKey,
  label,
  canEditReferences,
  canDeleteReferences,
  refMap,
}: {
  fieldKey: string;
  label: string;
  canEditReferences: boolean;
  canDeleteReferences: boolean;
  refMap: Map<string, MeasurementRef> | undefined;
}) {
  const qc = useQueryClient();
  const ref = refMap?.get(fieldKey) ?? null;
  const { data: signedUrl } = useSignedUrl(BUCKETS.measurementReferences, ref?.storage_path);
  const url = signedUrl ?? undefined;
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!REF_ALLOWED_EXT_M.includes(ext)) {
      toast.error(`Formato no permitido. Usa: ${REF_ALLOWED_EXT_M.join(", ")}.`);
      return;
    }
    if (file.size > REF_MAX_MB_M * 1024 * 1024) {
      toast.error(`Máx ${REF_MAX_MB_M} MB.`);
      return;
    }
    setUploading(true);
    try {
      await saveMeasurementReference({ fieldKey, file, current: ref });
      toast.success("Referencia actualizada");
      qc.invalidateQueries({ queryKey: measurementKeys.references() });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  };

  const onRemove = async () => {
    if (!ref) return;
    try {
      await deleteMeasurementReference(ref);
      toast.success("Referencia eliminada");
      qc.invalidateQueries({ queryKey: measurementKeys.references() });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

  if (!ref && !canEditReferences) return null;

  return (
    <div className="mb-1.5 flex items-start gap-2">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border bg-muted/40">
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" title={`Ver referencia: ${label}`}>
            <img src={url} alt={`Referencia ${label}`} className="h-full w-full object-cover" />
          </a>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <ImageIcon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(canEditReferences || canDeleteReferences) && (
        <div className="flex flex-col gap-1">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onUpload}
          />
          {canEditReferences && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Upload className="h-3 w-3" />
              )}
              <span className="ml-1">{ref ? "Cambiar" : "Subir"}</span>
            </Button>
          )}
          {ref && canDeleteReferences && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-destructive hover:text-destructive"
              onClick={onRemove}
            >
              <Trash2 className="h-3 w-3" />
              <span className="ml-1">Quitar</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
