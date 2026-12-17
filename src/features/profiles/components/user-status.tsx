import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUserStatuses } from "@/features/profiles/queries";
import { PENDING_STATUS } from "@/features/profiles/status";

/** Etiqueta con el nombre del estado de un usuario. */
export function UserStatusBadge({ status }: { status: string }) {
  const { data: statuses } = useUserStatuses();
  const info = statuses?.find((s) => s.key === status);
  if (!info) return null;
  return (
    <Badge
      variant={
        info.allows_access ? "secondary" : status === PENDING_STATUS ? "outline" : "destructive"
      }
      className="shrink-0 text-[10px]"
      title={info.description}
    >
      {info.name}
    </Badge>
  );
}

/**
 * Selector de estado. Solo ofrece los cambios que admite la BD: nadie pone "pendiente" a mano, y
 * una cuenta pendiente no se activa hasta que la persona crea su contraseña.
 */
export function UserStatusSelect({
  value,
  onChange,
  disabled,
  label,
  className,
}: {
  value: string;
  onChange: (status: string) => void;
  disabled?: boolean;
  label: string;
  className?: string;
}) {
  const { data: statuses = [] } = useUserStatuses();
  const options = statuses.filter(
    (s) =>
      s.key === value ||
      (s.key !== PENDING_STATUS && !(value === PENDING_STATUS && s.allows_access)),
  );
  return (
    <Select
      value={value}
      onValueChange={(next) => next && next !== value && onChange(next)}
      disabled={disabled}
    >
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((s) => (
          <SelectItem key={s.key} value={s.key}>
            {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
