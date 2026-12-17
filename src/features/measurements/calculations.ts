import type { Enums, Tables } from "@/integrations/supabase/types";

export type Sex = Enums<"sex_type">;

export type Row = Tables<"anthropometric_measurements">;

export const PERIMETERS: { key: keyof Row; label: string }[] = [
  { key: "p_abdominal", label: "Abdominal" },
  { key: "p_chest", label: "Pecho" },
  { key: "p_shoulders", label: "Hombros" },
  { key: "p_arm_relaxed", label: "Brazo relajado" },
  { key: "p_arm_contracted", label: "Brazo contraído" },
  { key: "p_thigh", label: "Muslo" },
  { key: "p_hip", label: "Cadera" },
  { key: "p_waist", label: "Cintura" },
  { key: "p_calves", label: "Gemelos" },
];

export const SKINFOLDS: { key: keyof Row; label: string }[] = [
  { key: "s_calves", label: "Gemelos" },
  { key: "s_triceps", label: "Tríceps" },
  { key: "s_biceps", label: "Bíceps" },
  { key: "s_abdominal", label: "Abdominal" },
  { key: "s_quadriceps", label: "Cuádriceps" },
  { key: "s_suprailiac", label: "Suprailíaco" },
  { key: "s_pectoral", label: "Pectoral" },
  { key: "s_axillary", label: "Axilar" },
  { key: "s_supraspinal", label: "Supraespinal" },
  { key: "s_subscapular", label: "Supraescapular" },
];

export function calcBMI(w: number | null, h: number | null): number | null {
  if (!w || !h) return null;
  const m = h / 100;
  if (m <= 0) return null;
  return w / (m * m);
}

export function bmiDiagnosis(bmi: number | null): { label: string; tone: string } | null {
  if (bmi == null) return null;
  if (bmi < 18.5)
    return { label: "Bajo peso", tone: "bg-blue-500/15 text-blue-400 border-blue-500/30" };
  if (bmi < 25)
    return {
      label: "Peso normal",
      tone: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    };
  if (bmi < 30)
    return { label: "Sobrepeso", tone: "bg-amber-500/15 text-amber-400 border-amber-500/30" };
  if (bmi < 35)
    return {
      label: "Obesidad tipo 1",
      tone: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    };
  if (bmi < 40)
    return { label: "Obesidad tipo 2", tone: "bg-red-500/15 text-red-400 border-red-500/30" };
  return { label: "Obesidad tipo 3", tone: "bg-red-600/15 text-red-500 border-red-600/30" };
}

export function sumSkinfolds(r: Row): number {
  return SKINFOLDS.reduce((acc, s) => acc + (Number(r[s.key]) || 0), 0);
}

// Masa grasa Faulkner: (triceps + abdominal + suprailiaco + subescapular) * 0.153 + 5.783
export function faulkner(r: Row): number | null {
  const t = r.s_triceps,
    a = r.s_abdominal,
    si = r.s_suprailiac,
    sub = r.s_subscapular;
  if (t == null || a == null || si == null || sub == null) return null;
  return (t + a + si + sub) * 0.153 + 5.783;
}

// % grasa Jackson & Pollock 7 pliegues
export function jacksonPollock(r: Row): number | null {
  if (!r.sex || r.age == null) return null;
  const keys: (keyof Row)[] = [
    "s_triceps",
    "s_abdominal",
    "s_quadriceps",
    "s_pectoral",
    "s_axillary",
    "s_supraspinal",
    "s_subscapular",
  ];
  const vals = keys.map((k) => r[k]);
  if (vals.some((v) => v == null)) return null;
  const sum = vals.reduce<number>((a, v) => a + (v as number), 0);
  const age = r.age;
  let density: number;
  if (r.sex === "hombre") {
    density = 1.112 - 0.00043499 * sum + 0.00000055 * sum * sum - 0.00028826 * age;
  } else {
    density = 1.097 - 0.00046971 * sum + 0.00000056 * sum * sum - 0.00012828 * age;
  }
  if (density <= 0) return null;
  return (4.95 / density - 4.5) * 100;
}
