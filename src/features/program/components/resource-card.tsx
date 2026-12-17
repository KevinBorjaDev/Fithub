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
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteResource,
  resourceDownloadUrl,
  resourceViewUrl,
  updateResource,
  type Resource,
} from "@/features/program/api";
import { formatFileSize } from "@/lib/format";

import {
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Pencil,
  Save,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function ResourceCard({
  resource,
  canEdit,
  canDelete,
  onChanged,
}: {
  resource: Resource;
  canEdit: boolean;
  canDelete: boolean;
  onChanged: () => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [editing, setEditing] = useState(false);
  const [meta, setMeta] = useState({
    title: resource.title,
    description: resource.description ?? "",
  });
  const [saving, setSaving] = useState(false);

  const Icon =
    resource.resource_type === "image"
      ? ImageIcon
      : resource.resource_type === "video"
        ? Video
        : resource.resource_type === "link"
          ? Link2
          : FileText;

  const isLink = resource.resource_type === "link";

  const openPreview = async () => {
    if (isLink) {
      if (resource.external_url)
        window.open(resource.external_url, "_blank", "noopener,noreferrer");
      return;
    }
    if (!resource.storage_path) return;
    setLoadingPreview(true);
    try {
      const url = await resourceViewUrl(resource.storage_path);
      if (!url) throw new Error("Sin URL");
      setPreviewUrl(url);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo abrir");
    } finally {
      setLoadingPreview(false);
    }
  };

  const download = async () => {
    if (isLink) {
      if (resource.external_url)
        window.open(resource.external_url, "_blank", "noopener,noreferrer");
      return;
    }
    if (!resource.storage_path) return;
    const url = await resourceDownloadUrl(resource);
    if (!url) {
      toast.error("No se pudo generar el enlace");
      return;
    }
    window.open(url, "_blank");
  };

  const remove = async () => {
    try {
      await deleteResource(resource);
      toast.success("Recurso eliminado");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

  const saveMeta = async () => {
    setSaving(true);
    try {
      await updateResource(resource.id, {
        title: meta.title.trim(),
        description: meta.description.trim() || null,
      });
      toast.success("Actualizado");
      setEditing(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card className="h-full flex flex-col">
        <CardContent className="p-5 flex flex-col gap-3 h-full">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              {editing ? (
                <div className="space-y-2">
                  <Input
                    aria-label="Título"
                    value={meta.title}
                    onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
                  />
                  <Textarea
                    aria-label="Descripción"
                    rows={2}
                    value={meta.description}
                    onChange={(e) => setMeta((m) => ({ ...m, description: e.target.value }))}
                  />
                </div>
              ) : (
                <>
                  <div className="font-medium text-foreground truncate">{resource.title}</div>
                  {resource.description && (
                    <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                      {resource.description}
                    </p>
                  )}
                  {isLink ? (
                    <div className="text-xs text-muted-foreground mt-1 truncate">
                      {resource.external_url}
                    </div>
                  ) : (
                    <div className="text-xs text-muted-foreground mt-1">
                      {resource.original_filename} · {formatFileSize(resource.size_bytes)}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
            <Button size="sm" variant="outline" onClick={openPreview} disabled={loadingPreview}>
              {loadingPreview ? (
                <Loader2 className="h-3 w-3 mr-2 animate-spin" />
              ) : (
                <ExternalLink className="h-3 w-3 mr-2" />
              )}
              Ver
            </Button>
            <Button size="sm" variant="outline" onClick={download}>
              <Download className="h-3 w-3 mr-2" /> Descargar
            </Button>
            {canEdit && !editing && (
              <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
                <Pencil className="h-3 w-3 mr-2" /> Editar
              </Button>
            )}
            {canEdit && editing && (
              <>
                <Button size="sm" onClick={saveMeta} disabled={saving}>
                  {saving ? (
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
                    setEditing(false);
                    setMeta({ title: resource.title, description: resource.description ?? "" });
                  }}
                  disabled={saving}
                >
                  <X className="h-3 w-3 mr-2" /> Cancelar
                </Button>
              </>
            )}
            {canDelete && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    aria-label="Eliminar recurso"
                    size="icon"
                    variant="ghost"
                    className="ml-auto text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Eliminar recurso</AlertDialogTitle>
                    <AlertDialogDescription>
                      Esta acción no se puede deshacer.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={remove}>Eliminar</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!previewUrl} onOpenChange={(o) => !o && setPreviewUrl(null)}>
        <DialogContent className="max-w-4xl w-[95vw] h-[85vh] p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-2">
            <DialogTitle className="truncate">{resource.title}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 bg-black/50 overflow-hidden">
            {previewUrl && resource.resource_type === "image" && (
              <img src={previewUrl} alt={resource.title} className="w-full h-full object-contain" />
            )}
            {previewUrl && resource.resource_type === "video" && (
              <video src={previewUrl} controls className="w-full h-full" />
            )}
            {previewUrl &&
              (resource.resource_type === "pdf" || resource.resource_type === "file") && (
                <iframe
                  src={previewUrl}
                  className="w-full h-full bg-white"
                  title={resource.title}
                />
              )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
