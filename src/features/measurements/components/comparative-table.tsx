import { Card } from "@/components/ui/card";
import { Row } from "@/features/measurements/calculations";
import { formatDateShort } from "@/lib/dates";

export type CompRow = { key: string; label: string; unit?: string; digits?: number };
type CompEntry = {
  row: Row;
  bmi: number | null;
  sum: number;
  fat: number | null;
  jp: number | null;
};

export function ComparativeTable({
  title,
  rowsDef,
  entries,
  color,
  cellValue,
}: {
  title: string;
  rowsDef: CompRow[];
  entries: CompEntry[];
  color: string;
  cellValue: (e: CompEntry, key: string) => number | null;
}) {
  const headerStyle = {
    backgroundColor: `${color}22`,
    color,
    borderColor: `${color}55`,
  } as React.CSSProperties;
  const accentBar = { backgroundColor: color } as React.CSSProperties;

  return (
    <section>
      <div className="mb-3 flex items-center gap-3">
        <span className="h-6 w-1.5 rounded-full" style={accentBar} />
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <Card className="overflow-hidden" style={{ borderColor: `${color}55` }}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th
                  className="sticky left-0 z-10 border-b px-3 py-2 text-left font-medium"
                  style={headerStyle}
                >
                  Indicador
                </th>
                {entries.map((e) => (
                  <th
                    key={e.row.id}
                    className="whitespace-nowrap border-b px-3 py-2 text-center font-medium"
                    style={headerStyle}
                  >
                    {formatDateShort(e.row.measurement_date)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rowsDef.map((r, i) => {
                const values = entries.map((e) => cellValue(e, r.key));
                return (
                  <tr key={r.key} className={i % 2 === 0 ? "bg-muted/20" : ""}>
                    <td
                      className="sticky left-0 z-10 border-b border-border/60 bg-background px-3 py-2 font-medium"
                      style={{ borderLeft: `3px solid ${color}` }}
                    >
                      {r.label}
                      {r.unit && (
                        <span className="ml-1 text-xs text-muted-foreground">({r.unit})</span>
                      )}
                    </td>
                    {values.map((v, j) => {
                      const prev = j > 0 ? values[j - 1] : null;
                      const diff = v != null && prev != null ? v - prev : null;
                      const diffStr =
                        diff != null && Math.abs(diff) >= 0.005
                          ? `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff).toFixed(r.digits ?? 1)}`
                          : null;
                      const diffColor =
                        diff == null || Math.abs(diff) < 0.005
                          ? "text-muted-foreground"
                          : diff > 0
                            ? "text-emerald-500"
                            : "text-red-500";
                      return (
                        <td
                          key={j}
                          className="whitespace-nowrap border-b border-border/60 px-3 py-2 text-center"
                        >
                          <div
                            className="font-semibold"
                            style={{ color: v == null ? undefined : color }}
                          >
                            {v == null ? "—" : v.toFixed(r.digits ?? 1)}
                          </div>
                          {diffStr && <div className={`text-[10px] ${diffColor}`}>{diffStr}</div>}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}
