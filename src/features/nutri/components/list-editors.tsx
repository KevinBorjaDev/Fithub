import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type NutriItem } from "@/features/nutri/api";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

export function ItemsEditor({
  items,
  onChange,
  labelTitle = "Título",
  labelSubtitle = "Detalle",
}: {
  items: NutriItem[];
  onChange: (v: NutriItem[]) => void;
  labelTitle?: string;
  labelSubtitle?: string;
}) {
  const update = (i: number, patch: Partial<NutriItem>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="rounded-lg border border-border/60 p-3 space-y-2 bg-muted/20">
          <Input
            value={it.title}
            placeholder={labelTitle}
            onChange={(e) => update(i, { title: e.target.value })}
          />
          <Input
            value={it.subtitle ?? ""}
            placeholder={labelSubtitle}
            onChange={(e) => update(i, { subtitle: e.target.value })}
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => move(i, -1)}
              aria-label="Subir"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => move(i, 1)}
              aria-label="Bajar"
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              aria-label="Eliminar"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => onChange([...items, { title: "", subtitle: "" }])}
      >
        <Plus className="h-4 w-4 mr-2" /> Agregar
      </Button>
    </div>
  );
}

export function ListEditor({
  items,
  onChange,
}: {
  items: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            aria-label={`Elemento ${i + 1}`}
            value={it}
            onChange={(e) => onChange(items.map((v, idx) => (idx === i ? e.target.value : v)))}
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-destructive"
            onClick={() => onChange(items.filter((_, idx) => idx !== i))}
            aria-label="Eliminar"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" size="sm" variant="outline" onClick={() => onChange([...items, ""])}>
        <Plus className="h-4 w-4 mr-2" /> Agregar
      </Button>
    </div>
  );
}
