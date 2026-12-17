import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  calcBMI,
  faulkner,
  jacksonPollock,
  PERIMETERS,
  Row,
  SKINFOLDS,
  sumSkinfolds,
} from "@/features/measurements/calculations";
import { formatDateShort } from "@/lib/dates";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function ChartsView({ rows }: { rows: Row[] }) {
  // Enrich with derived series and sort ascending by date
  const data = useMemo(() => {
    const sorted = [...rows].sort((a, b) => a.measurement_date.localeCompare(b.measurement_date));
    return sorted.map((r) => ({
      date: r.measurement_date,
      label: formatDateShort(r.measurement_date),
      peso: r.weight_kg,
      imc: (() => {
        const b = calcBMI(r.weight_kg, r.height_cm);
        return b != null ? Number(b.toFixed(2)) : null;
      })(),
      p_abdominal: r.p_abdominal,
      p_chest: r.p_chest,
      p_shoulders: r.p_shoulders,
      p_arm_relaxed: r.p_arm_relaxed,
      p_arm_contracted: r.p_arm_contracted,
      p_thigh: r.p_thigh,
      p_hip: r.p_hip,
      p_waist: r.p_waist,
      p_calves: r.p_calves,
      s_calves: r.s_calves,
      s_triceps: r.s_triceps,
      s_biceps: r.s_biceps,
      s_abdominal: r.s_abdominal,
      s_suprailiac: r.s_suprailiac,
      s_pectoral: r.s_pectoral,
      s_axillary: r.s_axillary,
      s_supraspinal: r.s_supraspinal,
      s_subscapular: r.s_subscapular,
      sum_pliegues: (() => {
        const v = sumSkinfolds(r);
        return v > 0 ? Number(v.toFixed(1)) : null;
      })(),
      masa_grasa: (() => {
        const v = faulkner(r);
        return v != null ? Number(v.toFixed(2)) : null;
      })(),
      pct_grasa: (() => {
        const v = jacksonPollock(r);
        return v != null ? Number(v.toFixed(2)) : null;
      })(),
    }));
  }, [rows]);

  if (data.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          Aún no hay datos para graficar.
        </CardContent>
      </Card>
    );
  }

  const generales: { key: string; label: string }[] = [
    { key: "peso", label: "Peso (kg)" },
    { key: "imc", label: "IMC" },
  ];
  const perims = PERIMETERS.map((p) => ({ key: p.key as string, label: `${p.label} (cm)` }));
  const pliegues = [
    ...SKINFOLDS.filter((s) =>
      [
        "s_calves",
        "s_triceps",
        "s_biceps",
        "s_abdominal",
        "s_suprailiac",
        "s_pectoral",
        "s_axillary",
        "s_supraspinal",
      ].includes(s.key as string),
    ).map((s) => ({ key: s.key as string, label: `${s.label} (mm)` })),
    { key: "sum_pliegues", label: "Sumatoria de pliegues (mm)" },
  ];
  const composicion = [
    { key: "masa_grasa", label: "Masa grasa Faulkner (%)" },
    { key: "pct_grasa", label: "% grasa J&P 7 (%)" },
  ];

  return (
    <div className="space-y-8">
      <ChartGroup title="Datos generales" charts={generales} data={data} color="#ef4444" />
      <ChartGroup title="Perímetros" charts={perims} data={data} color="#22c55e" />
      <ChartGroup title="Pliegues" charts={pliegues} data={data} color="#3b82f6" />
      <ChartGroup title="Composición corporal" charts={composicion} data={data} color="#eab308" />
    </div>
  );
}

function ChartGroup({
  title,
  charts,
  data,
  color,
}: {
  title: string;
  charts: { key: string; label: string }[];
  data: Record<string, string | number | null>[];
  color: string;
}) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {charts.map((c) => {
          const gradId = `grad-${c.key}`;
          return (
            <Card key={c.key}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{c.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                          <stop offset="100%" stopColor={color} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: 8,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey={c.key}
                        stroke={color}
                        strokeWidth={2.5}
                        fill={`url(#${gradId})`}
                        dot={{ r: 3, fill: color, strokeWidth: 0 }}
                        activeDot={{
                          r: 5,
                          fill: color,
                          stroke: "hsl(var(--background))",
                          strokeWidth: 2,
                        }}
                        connectNulls
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
