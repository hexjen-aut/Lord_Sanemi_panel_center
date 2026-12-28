export function dayOfWeek(d: Date = new Date()): number {
  return (d.getDay() + 6) % 7;
}

export function weekNumber(d: Date): number {
  // Semaines du lundi au dimanche, comme dayOfWeek.
  const start = new Date(d.getFullYear(), 0, 1);
  const jour = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const jours = Math.round((jour.getTime() - start.getTime()) / 86400000);
  return Math.floor((jours + dayOfWeek(start)) / 7) + 1;
}

export function todayStr(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
