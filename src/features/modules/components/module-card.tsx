import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveModuleLabel } from "@/features/modules/api";
import { MODULES } from "@/features/modules/modules";
import { moduleKeys, useModuleLabel } from "@/features/modules/queries";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Loader2, Pencil, Save, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function ModuleCard({
  module: m,
  canEdit,
}: {
  module: (typeof MODULES)[number];
  canEdit: boolean;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState<string>(m.title);
  const [desc, setDesc] = useState<string>(m.desc);

  const { data: label } = useModuleLabel(m.id);

  const displayTitle = label?.title ?? m.title;
  const displayDesc = label?.description ?? m.desc;

  const startEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setTitle(displayTitle);
    setDesc(displayDesc);
    setEditing(true);
  };

  const cancel = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditing(false);
  };

  const save = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const t = title.trim();
    if (!t) {
      toast.error("El título es obligatorio");
      return;
    }
    setSaving(true);
    try {
      await saveModuleLabel({ moduleId: m.id, title: t, description: desc.trim() || null });
      toast.success("Nombre actualizado");
      qc.invalidateQueries({ queryKey: moduleKeys.label(m.id) });
      setEditing(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const content = (
    <Card className="h-full transition-all group-hover:border-primary/60 group-hover:-translate-y-0.5">
      <CardContent className="p-5 flex items-start gap-4">
        <div
          className="h-11 w-11 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-glow)" }}
        >
          <m.icon className="h-5 w-5 text-primary-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          {editing ? (
            <div className="space-y-2" onClick={(e) => e.preventDefault()}>
              <Input
                aria-label="Título del módulo"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder="Título del módulo"
                className="h-8"
                autoFocus
              />
              <Textarea
                aria-label="Descripción del módulo"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder="Descripción"
                rows={2}
                className="text-sm"
              />
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={save} disabled={saving}>
                  {saving ? (
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <Save className="h-3 w-3 mr-1" />
                  )}
                  Guardar
                </Button>
                <Button size="sm" variant="ghost" onClick={cancel} disabled={saving}>
                  <X className="h-3 w-3 mr-1" /> Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-foreground truncate">{displayTitle}</div>
                <div className="flex items-center gap-1 shrink-0">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={startEdit}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                      title="Editar nombre"
                      aria-label="Editar nombre del módulo"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{displayDesc}</p>
              <Badge variant="outline" className="mt-3 text-[10px] uppercase tracking-wider">
                Próximamente
              </Badge>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );

  if (editing) {
    return <div className="group">{content}</div>;
  }
  return (
    <Link to={m.href} className="group">
      {content}
    </Link>
  );
}
