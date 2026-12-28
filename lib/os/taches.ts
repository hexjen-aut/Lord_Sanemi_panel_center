import { dayOfWeek, weekNumber } from "@/lib/date";
import type { SanemiTask } from "@/lib/types";

const rang = (t: Pick<SanemiTask, "year" | "week_number" | "day_of_week">) =>
  t.year * 1000 + t.week_number * 10 + t.day_of_week;

const maintenant = () => ({
  year: new Date().getFullYear(),
  week_number: weekNumber(new Date()),
  day_of_week: dayOfWeek(),
});

export const enRetard = (t: SanemiTask) => !t.done && rang(t) < rang(maintenant());

/** Les tâches d'aujourd'hui, plus celles d'avant qui ne sont pas faites. */
export const tachesDuJour = (ts: SanemiTask[]) =>
  ts.filter((t) => rang(t) === rang(maintenant()) || enRetard(t));

/** Pour la semaine : cette semaine et la suite. Une vieille tâche pas faite est
 *  ramenée à aujourd'hui, une vieille tâche faite ne s'affiche plus. */
export function tachesVisibles(ts: SanemiTask[]): SanemiTask[] {
  const m = maintenant();
  return ts
    .filter((t) => (t.year === m.year && t.week_number === m.week_number) || enRetard(t))
    .map((t) => (t.year === m.year && t.week_number === m.week_number ? t : { ...t, day_of_week: m.day_of_week }));
}

export const nouvelleTache = (title: string, project: string, userId: string) => ({
  title,
  project,
  priority: "moyenne" as const,
  duration: 1,
  done: false,
  user_id: userId,
  ...maintenant(),
});
