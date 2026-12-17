import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createSocialVideo,
  updateSocialVideo,
  type Platform,
  type SocialCategory,
  type SocialVideo,
} from "@/features/program/api";
import { detectPlatform } from "@/features/program/utils";
import { firstIssue, httpUrlSchema } from "@/lib/validation";
import { Loader2, Plus, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function EditVideoDialog({
  video,
  onClose,
  onSaved,
}: {
  video: SocialVideo | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({ title: "", url: "", platform: "other" as Platform });
  const [saving, setSaving] = useState(false);

  const initialize = () => {
    if (video) setForm({ title: video.title, url: video.url, platform: video.platform });
  };

  const submit = async () => {
    if (!video) return;
    const title = form.title.trim();
    const urlRes = httpUrlSchema.safeParse(form.url);
    if (!title) return;
    if (!urlRes.success) {
      toast.error(firstIssue(urlRes.error));
      return;
    }
    const url = urlRes.data;
    setSaving(true);
    try {
      await updateSocialVideo(video.id, { title, url, platform: form.platform });
      toast.success("Video actualizado");
      onClose();
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={!!video}
      onOpenChange={(o) => {
        if (o) initialize();
        else onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar video</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Título / Tema
            </label>
            <Input
              aria-label="Título / Tema"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Enlace del video
            </label>
            <Input
              aria-label="Enlace del video"
              value={form.url}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  url: e.target.value,
                  platform: detectPlatform(e.target.value),
                }))
              }
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Plataforma
            </label>
            <Select
              value={form.platform}
              onValueChange={(v) => setForm((f) => ({ ...f, platform: v as Platform }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tiktok">TikTok</SelectItem>
                <SelectItem value="instagram">Instagram</SelectItem>
                <SelectItem value="youtube">YouTube</SelectItem>
                <SelectItem value="other">Otro</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={saving || !form.title.trim() || !form.url.trim()}>
            {saving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AddVideoDialog({
  category,
  onClose,
  onSaved,
}: {
  category: SocialCategory | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({ title: "", url: "", platform: "" as Platform | "" });
  const [saving, setSaving] = useState(false);

  const reset = () => setForm({ title: "", url: "", platform: "" });

  const submit = async () => {
    if (!category) return;
    const title = form.title.trim();
    const urlRes = httpUrlSchema.safeParse(form.url);
    if (!title) return;
    if (!urlRes.success) {
      toast.error(firstIssue(urlRes.error));
      return;
    }
    const url = urlRes.data;
    const platform: Platform = form.platform || detectPlatform(url);
    setSaving(true);
    try {
      await createSocialVideo({ categoryId: category.id, title, url, platform });
      toast.success("Video agregado");
      reset();
      onClose();
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={!!category}
      onOpenChange={(o) => {
        if (!o) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Agregar video — {category?.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Título / Tema
            </label>
            <Input
              aria-label="Título / Tema"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Ej. Cómo calcular tus macros"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Enlace del video
            </label>
            <Input
              aria-label="Enlace del video"
              value={form.url}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  url: e.target.value,
                  platform: f.platform || (detectPlatform(e.target.value) as Platform),
                }))
              }
              placeholder="https://www.tiktok.com/... o https://www.instagram.com/..."
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Plataforma
            </label>
            <Select
              value={form.platform || detectPlatform(form.url)}
              onValueChange={(v) => setForm((f) => ({ ...f, platform: v as Platform }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecciona la plataforma" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tiktok">TikTok</SelectItem>
                <SelectItem value="instagram">Instagram</SelectItem>
                <SelectItem value="youtube">YouTube</SelectItem>
                <SelectItem value="other">Otro</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              onClose();
            }}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button onClick={submit} disabled={saving || !form.title.trim() || !form.url.trim()}>
            {saving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
