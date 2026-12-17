export function calcAge(birth: string | null) {
  if (!birth) return null;
  const b = new Date(birth);
  const diff = Date.now() - b.getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
}

export function calcBMI(weight: number | null, height: number | null) {
  if (!weight || !height) return null;
  const m = height / 100;
  return (weight / (m * m)).toFixed(1);
}

export function daysUntil(d: string | null): number | null {
  if (!d) return null;
  const end = new Date(d + "T00:00:00");
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((end.getTime() - today.getTime()) / (24 * 3600 * 1000));
}
