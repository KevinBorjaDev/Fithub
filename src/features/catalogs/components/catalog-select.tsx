import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CatalogKind } from "@/features/catalogs/api";
import { CATALOGS } from "@/features/catalogs/catalogs";
import { useCatalog } from "@/features/catalogs/queries";

// Radix Select no admite "" como valor de una opción.
const NONE = "__none__";

/** Selector de una opción de un catálogo, con la descripción de la elegida debajo. */
export function CatalogSelect({
  kind,
  value,
  onChange,
  disabled,
  label,
}: {
  kind: CatalogKind;
  value: string | null;
  onChange: (key: string | null) => void;
  disabled?: boolean;
  label: string;
}) {
  const { data: items = [] } = useCatalog(kind);
  const selected = items.find((i) => i.key === value);
  return (
    <div className="space-y-1">
      <Select
        value={value ?? NONE}
        onValueChange={(next) => onChange(next === NONE ? null : next)}
        disabled={disabled}
      >
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{CATALOGS[kind].empty}</SelectItem>
          {items.map((i) => (
            <SelectItem key={i.key} value={i.key} title={i.description || undefined}>
              {i.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {selected?.description && (
        <p className="text-xs text-muted-foreground">{selected.description}</p>
      )}
    </div>
  );
}
