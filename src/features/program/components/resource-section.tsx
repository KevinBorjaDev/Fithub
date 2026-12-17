import { LoadingState, QueryErrorState } from "@/components/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createLinkResource, uploadResource, type ResourceCategory } from "@/features/program/api";
import { ResourceCard } from "@/features/program/components/resource-card";
import { programKeys, useResources } from "@/features/program/queries";
import { guessResourceType, MAX_MB } from "@/features/program/utils";
import { formatFileSize } from "@/lib/format";
import { firstIssue, httpUrlSchema } from "@/lib/validation";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Link2, Loader2, Save, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

// ==========================================================
// Guías + Materiales educativos
// ==========================================================
export function ResourceSection({
  category,
  title,
  description,
  canEdit,
  canDelete,
  accept,
  emptyLabel,
  allowLink,
  search,
}: {
  category: ResourceCategory;
  title: string;
  description: string;
  canEdit: boolean;
  canDelete: boolean;
  accept: string;
  emptyLabel: string;
  allowLink?: boolean;
  search: string;
}) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [meta, setMeta] = useState({ title: "", description: "" });
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkForm, setLinkForm] = useState({ title: "", description: "", url: "" });
  const [savingLink, setSavingLink] = useState(false);

  const mainQuery = useResources(category);
  const { data, isLoading } = mainQuery;

  const refresh = () => qc.invalidateQueries({ queryKey: programKeys.resources(category) });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || !data) return data ?? [];
    return data.filter((r) => {
      const hay = [
        r.title,
        r.description ?? "",
        r.original_filename ?? "",
        r.mime_type ?? "",
        r.external_url ?? "",
        r.resource_type,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [data, search]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > MAX_MB * 1024 * 1024) {
      toast.error(`El archivo no debe superar los ${MAX_MB} MB.`);
      return;
    }
    setPendingFile(f);
    setMeta({ title: f.name.replace(/\.[^.]+$/, ""), description: "" });
  };

  const upload = async () => {
    if (!pendingFile) return;
    setUploading(true);
    try {
      await uploadResource({
        category,
        file: pendingFile,
        title: meta.title.trim() || pendingFile.name,
        description: meta.description.trim() || null,
        resourceType: guessResourceType(pendingFile),
      });
      toast.success("Recurso subido");
      setPendingFile(null);
      setMeta({ title: "", description: "" });
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  };

  const saveLink = async () => {
    const title = linkForm.title.trim();
    const urlRes = httpUrlSchema.safeParse(linkForm.url);
    if (!title) return;
    if (!urlRes.success) {
      toast.error(firstIssue(urlRes.error));
      return;
    }
    const url = urlRes.data;
    setSavingLink(true);
    try {
      await createLinkResource({
        category,
        title,
        description: linkForm.description.trim() || null,
        url,
      });
      toast.success("Enlace agregado");
      setLinkForm({ title: "", description: "", url: "" });
      setLinkOpen(false);
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSavingLink(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="text-xl">{title}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">{description}</p>
            </div>
            {canEdit && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  accept={accept}
                  onChange={handleFile}
                />
                <div className="flex gap-2">
                  <Button
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    style={{ background: "var(--gradient-primary)" }}
                  >
                    <Upload className="h-4 w-4 mr-2" /> Subir
                  </Button>
                  {allowLink && (
                    <Button variant="outline" onClick={() => setLinkOpen(true)}>
                      <Link2 className="h-4 w-4 mr-2" /> Agregar enlace
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Dialog to add title / description before uploading */}
      <Dialog open={!!pendingFile} onOpenChange={(o) => !o && !uploading && setPendingFile(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Detalles del recurso</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-xs text-muted-foreground">
              Archivo: <span className="font-medium text-foreground">{pendingFile?.name}</span> (
              {formatFileSize(pendingFile?.size ?? null)})
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Título
              </label>
              <Input
                aria-label="Título"
                value={meta.title}
                onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Descripción (opcional)
              </label>
              <Textarea
                aria-label="Descripción (opcional)"
                rows={3}
                value={meta.description}
                onChange={(e) => setMeta((m) => ({ ...m, description: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPendingFile(null)} disabled={uploading}>
              Cancelar
            </Button>
            <Button onClick={upload} disabled={uploading || !meta.title.trim()}>
              {uploading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Upload className="h-4 w-4 mr-2" />
              )}
              Subir recurso
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog to add link-only resource (e.g. Google Drive) */}
      <Dialog open={linkOpen} onOpenChange={(o) => !o && !savingLink && setLinkOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agregar enlace externo</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Título
              </label>
              <Input
                aria-label="Título"
                value={linkForm.title}
                onChange={(e) => setLinkForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Enlace
              </label>
              <Input
                aria-label="Enlace"
                value={linkForm.url}
                onChange={(e) => setLinkForm((f) => ({ ...f, url: e.target.value }))}
                placeholder="https://drive.google.com/..."
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Descripción (opcional)
              </label>
              <Textarea
                aria-label="Descripción (opcional)"
                rows={3}
                value={linkForm.description}
                onChange={(e) => setLinkForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setLinkOpen(false)} disabled={savingLink}>
              Cancelar
            </Button>
            <Button
              onClick={saveLink}
              disabled={savingLink || !linkForm.title.trim() || !linkForm.url.trim()}
            >
              {savingLink ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Guardar enlace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {mainQuery.isError ? (
        <QueryErrorState query={mainQuery} />
      ) : isLoading ? (
        <LoadingState />
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((r) => (
            <ResourceCard
              key={r.id}
              resource={r}
              canEdit={canEdit}
              canDelete={canDelete}
              onChanged={refresh}
            />
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            No hay resultados para "{search}".
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <BookOpen className="h-6 w-6 text-primary" />
            </div>
            <div className="text-lg font-semibold text-foreground">{emptyLabel}</div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
