export function Stat({
  label,
  value,
  detail,
  icon,
  className,
  wrap,
}: {
  label: string;
  value: string;
  /** Texto secundario bajo el valor. */
  detail?: string;
  icon?: React.ReactNode;
  className?: string;
  wrap?: boolean;
}) {
  return (
    <div className={`rounded-lg border border-border bg-muted/30 px-3 py-2 ${className ?? ""}`}>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
        {icon}
        {label}
      </div>
      <div
        className={`text-sm font-medium text-foreground ${wrap ? "break-words whitespace-normal" : "truncate"}`}
      >
        {value}
      </div>
      {detail && <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}
