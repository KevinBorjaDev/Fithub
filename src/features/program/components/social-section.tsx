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
import { Input } from "@/components/ui/input";
import {
  createSocialCategory,
  deleteSocialCategory,
  renameSocialCategory,
  type SocialCategory,
  type SocialVideo,
} from "@/features/program/api";
import { VideoCard } from "@/features/program/components/video-card";
import { AddVideoDialog, EditVideoDialog } from "@/features/program/components/video-dialogs";
import { programKeys, useSocialCategories, useSocialVideos } from "@/features/program/queries";
import { useQueryClient } from "@tanstack/react-query";
import { Folder, Loader2, Pencil, Plus, Save, Share2, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function SocialSection({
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
  const [videoDialogCat, setVideoDialogCat] = useState<SocialCategory | null>(null);
  const [editVideo, setEditVideo] = useState<SocialVideo | null>(null);

  const mainQuery = useSocialCategories();
  const { data: categories, isLoading } = mainQuery;
  const { data: videos } = useSocialVideos();

  const refresh = () => {
    qc.invalidateQueries({ queryKey: programKeys.socialCategories() });
    qc.invalidateQueries({ queryKey: programKeys.socialVideos() });
  };

  const q = search.trim().toLowerCase();
  const matches = (v: SocialVideo, catName: string) =>
    !q ||
    v.title.toLowerCase().includes(q) ||
    v.url.toLowerCase().includes(q) ||
    v.platform.toLowerCase().includes(q) ||
    catName.toLowerCase().includes(q);

  const addCategory = async () => {
    const name = newCategory.trim();
    if (!name) return;
    setSavingCat(true);
    try {
      await createSocialCategory(name);
      toast.success("Categoría creada");
      setNewCategory("");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear categoría");
    } finally {
      setSavingCat(false);
    }
  };

  const removeCategory = async (id: string) => {
    try {
      await deleteSocialCategory(id);
      toast.success("Categoría eliminada");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

  const renameCategory = async (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      await renameSocialCategory(id, trimmed);
      toast.success("Categoría actualizada");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al renombrar");
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="text-xl">Redes sociales</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Videos organizados por categorías. Enlaces de TikTok, Instagram, YouTube u otras
                plataformas.
              </p>
            </div>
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

      {mainQuery.isError ? (
        <QueryErrorState query={mainQuery} />
      ) : isLoading ? (
        <LoadingState />
      ) : categories && categories.length > 0 ? (
        <div className="space-y-4">
          {categories.map((cat) => {
            const allCatVideos = (videos ?? []).filter((v) => v.category_id === cat.id);
            const catVideos = allCatVideos.filter((v) => matches(v, cat.name));
            const categoryMatchesQuery = !q || cat.name.toLowerCase().includes(q);
            if (q && catVideos.length === 0 && !categoryMatchesQuery) return null;
            return (
              <Card key={cat.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                        <Folder className="h-5 w-5" />
                      </div>
                      <CategoryTitle
                        cat={cat}
                        count={catVideos.length}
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
                            onClick={() => setVideoDialogCat(cat)}
                          >
                            <Plus className="h-3 w-3 mr-2" /> Agregar video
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
                                  Se eliminarán también todos los videos ({catVideos.length})
                                  asociados a esta categoría.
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
                  {catVideos.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Sin videos en esta categoría todavía.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {catVideos.map((v) => (
                        <VideoCard
                          key={v.id}
                          video={v}
                          canEdit={canEdit}
                          canDelete={canDelete}
                          onChanged={refresh}
                          onEdit={() => setEditVideo(v)}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Share2 className="h-6 w-6 text-primary" />
            </div>
            <div className="text-lg font-semibold text-foreground">Aún no hay categorías</div>
            <p className="text-sm text-muted-foreground mt-1">
              {canEdit
                ? "Crea la primera categoría para agrupar los videos."
                : "El nutricionista aún no ha publicado videos."}
            </p>
          </CardContent>
        </Card>
      )}

      <AddVideoDialog
        category={videoDialogCat}
        onClose={() => setVideoDialogCat(null)}
        onSaved={refresh}
      />

      <EditVideoDialog video={editVideo} onClose={() => setEditVideo(null)} onSaved={refresh} />
    </div>
  );
}

function CategoryTitle({
  cat,
  count,
  canEdit,
  onRename,
}: {
  cat: SocialCategory;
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
        {count} video{count === 1 ? "" : "s"}
      </p>
    </div>
  );
}
