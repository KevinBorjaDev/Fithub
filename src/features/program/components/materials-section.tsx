import { LoadingState, QueryErrorState } from "@/components/query-states";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createMaterialCategory,
  deleteMaterialCategory,
  renameMaterialCategory,
  uploadResource,
  type MaterialCategory,
  type Resource,
} from "@/features/program/api";
import { ResourceCard } from "@/features/program/components/resource-card";
import { programKeys, useMaterialCategories, useResources } from "@/features/program/queries";
import { guessResourceType, MAX_MB } from "@/features/program/utils";
import { formatFileSize } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import {
  Folder,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

// ==========================================================
// Materiales educativos (con sub-categorías)
// ==========================================================
export function MaterialsSection({
  canEdit,
  canDelete,
  search,
}: {
  canEdit: boolean;
  canDelete: boolean;
  search: string;
}) {
  const qc = useQueryClient();
  const [newCategory, setNewCategory] = useState("");
  const [savingCat, setSavingCat] = useState(false);
  const [uploadCat, setUploadCat] = useState<MaterialCategory | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [meta, setMeta] = useState({ title: "", description: "" });
  const [uploading, setUploading] = useState(false);

  const mainQuery = useMaterialCategories();
  const { data: categories, isLoading } = mainQuery;
  const { data: resources } = useResources("materiales_educativos");

  const refresh = () => {
    qc.invalidateQueries({ queryKey: programKeys.materialCategories() });
    qc.invalidateQueries({ queryKey: programKeys.resources("materiales_educativos") });
  };

  const q = search.trim().toLowerCase();
  const matches = (r: Resource, catName: string) => {
    if (!q) return true;
    return [r.title, r.description ?? "", r.original_filename ?? "", r.external_url ?? "", catName]
      .join(" ")
      .toLowerCase()
      .includes(q);
  };

  const addCategory = async () => {
    const name = newCategory.trim();
    if (!name) return;
    setSavingCat(true);
    try {
      await createMaterialCategory(name);
      toast.success("Categoría creada");
      setNewCategory("");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear");
    } finally {
      setSavingCat(false);
    }
  };

  const renameCategory = async (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      await renameMaterialCategory(id, trimmed);
      toast.success("Categoría actualizada");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al renombrar");
    }
  };

  const removeCategory = async (id: string) => {
    try {
      await deleteMaterialCategory(id);
      toast.success("Categoría eliminada");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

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
    if (!pendingFile || !uploadCat) return;
    setUploading(true);
    try {
      await uploadResource({
        category: "materiales_educativos",
        materialCategoryId: uploadCat.id,
        file: pendingFile,
        title: meta.title.trim() || pendingFile.name,
        description: meta.description.trim() || null,
        resourceType: guessResourceType(pendingFile),
      });
      toast.success("Recurso subido");
      setPendingFile(null);
      setUploadCat(null);
      setMeta({ title: "", description: "" });
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  };

  const uncategorized = (resources ?? []).filter((r) => !r.material_category_id);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="text-xl">Materiales educativos</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Organiza imágenes y PDFs por categorías (nutrición, entrenamiento, suplementación,
              etc.).
            </p>
          </div>
          {canEdit && (
            <div className="flex flex-wrap gap-2 pt-3">
              <Input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Nueva categoría (ej. Suplementación)"
                className="max-w-xs"
                disabled={savingCat}
              />
              <Button onClick={addCategory} disabled={savingCat || !newCategory.trim()}>
                {savingCat ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Crear categoría
              </Button>
            </div>
          )}
        </CardHeader>
      </Card>

      <input
        ref={fileRef}
        type="file"
        className="hidden"
        accept="image/*,.pdf,.doc,.docx,.ppt,.pptx"
        onChange={handleFile}
      />

      {/* Upload metadata dialog */}
      <Dialog open={!!pendingFile} onOpenChange={(o) => !o && !uploading && setPendingFile(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Subir a {uploadCat?.name}</DialogTitle>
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
              Subir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {mainQuery.isError ? (
        <QueryErrorState query={mainQuery} />
      ) : isLoading ? (
        <LoadingState />
      ) : (categories && categories.length > 0) || uncategorized.length > 0 ? (
        <div className="space-y-4">
          {(categories ?? []).map((cat) => {
            const catRes = (resources ?? []).filter((r) => r.material_category_id === cat.id);
            const filtered = catRes.filter((r) => matches(r, cat.name));
            const categoryMatchesQuery = !q || cat.name.toLowerCase().includes(q);
            if (q && filtered.length === 0 && !categoryMatchesQuery) return null;
            return (
              <Card key={cat.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                        <Folder className="h-5 w-5" />
                      </div>
                      <MaterialCategoryTitle
                        cat={cat}
                        count={catRes.length}
                        canEdit={canEdit}
                        onRename={(name) => renameCategory(cat.id, name)}
                      />
                    </div>
                    {(canEdit || canDelete) && (
                      <div className="flex items-center gap-2">
                        {canEdit && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setUploadCat(cat);
                              fileRef.current?.click();
                            }}
                          >
                            <Upload className="h-3 w-3 mr-2" /> Subir archivo
                          </Button>
                        )}
                        {canDelete && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                aria-label="Eliminar categoría"
                                size="icon"
                                variant="ghost"
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Eliminar categoría</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Los archivos ({catRes.length}) quedarán sin categoría, no se
                                  borrarán.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => removeCategory(cat.id)}>
                                  Eliminar
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {filtered.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {q
                        ? "Sin coincidencias en esta categoría."
                        : "Sin archivos en esta categoría todavía."}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  )}
                </CardContent>
              </Card>
            );
          })}

          {uncategorized.length > 0 &&
            (() => {
              const filtered = uncategorized.filter((r) => matches(r, "Sin categoría"));
              if (q && filtered.length === 0) return null;
              return (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Sin categoría</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      Archivos antiguos aún sin agrupar.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  </CardContent>
                </Card>
              );
            })()}
        </div>
      ) : (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
            <div className="text-lg font-semibold text-foreground">Aún no hay categorías</div>
            <p className="text-sm text-muted-foreground mt-1">
              {canEdit
                ? "Crea la primera categoría para agrupar los materiales."
                : "El nutricionista aún no ha publicado materiales."}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MaterialCategoryTitle({
  cat,
  count,
  canEdit,
  onRename,
}: {
  cat: MaterialCategory;
  count: number;
  canEdit: boolean;
  onRename: (name: string) => Promise<void> | void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(cat.name);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim() || name.trim() === cat.name) {
      setEditing(false);
      setName(cat.name);
      return;
    }
    setSaving(true);
    try {
      await onRename(name);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (editing && canEdit) {
    return (
      <div className="flex items-center gap-2">
        <Input
          aria-label="Nombre de la categoría"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-8 max-w-[220px]"
          autoFocus
        />
        <Button
          aria-label="Guardar nombre"
          size="icon"
          variant="ghost"
          onClick={save}
          disabled={saving}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        </Button>
        <Button
          aria-label="Cancelar"
          size="icon"
          variant="ghost"
          onClick={() => {
            setEditing(false);
            setName(cat.name);
          }}
          disabled={saving}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <CardTitle className="text-lg">{cat.name}</CardTitle>
        {canEdit && (
          <Button
            aria-label="Renombrar categoría"
            size="icon"
            variant="ghost"
            className="h-6 w-6 text-muted-foreground"
            onClick={() => setEditing(true)}
          >
            <Pencil className="h-3 w-3" />
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {count} archivo{count === 1 ? "" : "s"}
      </p>
    </div>
  );
}
