// Resumos de treino (sem acesso ao banco). Datas no formato do banco (AAAA-MM-DD).
import type { TrainingRow } from "@/types/database";

const DAY = 24 * 60 * 60 * 1000;
const toUtc = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Segunda-feira da semana de uma data (semana de segunda a domingo). */
export function weekStart(iso: string): string {
  const ms = toUtc(iso);
  const weekday = (new Date(ms).getUTCDay() + 6) % 7; // 0 = segunda
  return toIso(ms - weekday * DAY);
}

export type Totals = { sessions: number; distanceKm: number; seconds: number };

export function totals(list: Pick<TrainingRow, "distance_km" | "duration_seconds">[]): Totals {
  return list.reduce<Totals>(
    (acc, t) => ({
      sessions: acc.sessions + 1,
      distanceKm: acc.distanceKm + (t.distance_km ? Number(t.distance_km) : 0),
      seconds: acc.seconds + (t.duration_seconds ?? 0),
    }),
    { sessions: 0, distanceKm: 0, seconds: 0 },
  );
}

export type WeekBucket = Totals & { start: string };

/** Últimas `count` semanas (a atual por último), inclusive as sem treino. */
export function weeklyBuckets(list: TrainingRow[], today: string, count = 8): WeekBucket[] {
  const current = toUtc(weekStart(today));
  const buckets: WeekBucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const start = toIso(current - i * 7 * DAY);
    const end = toIso(current - i * 7 * DAY + 6 * DAY);
    const inWeek = list.filter((t) => t.training_date >= start && t.training_date <= end);
    buckets.push({ start, ...totals(inWeek) });
  }
  return buckets;
}

/** Treinos dos últimos `days` dias (inclui hoje). */
export function lastDays<T extends Pick<TrainingRow, "training_date">>(list: T[], today: string, days: number): T[] {
  const from = toIso(toUtc(today) - (days - 1) * DAY);
  return list.filter((t) => t.training_date >= from && t.training_date <= today);
}

/** Agrupa por mês ("2026-12"), mantendo a ordem recebida. */
export function groupByMonth<T extends Pick<TrainingRow, "training_date">>(list: T[]): Array<{ month: string; items: T[] }> {
  const groups: Array<{ month: string; items: T[] }> = [];
  for (const t of list) {
    const month = t.training_date.slice(0, 7);
    const last = groups.at(-1);
    if (last && last.month === month) last.items.push(t);
    else groups.push({ month, items: [t] });
  }
  return groups;
}

/** "2026-12" → "dezembro de 2026". */
export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-15T12:00:00Z`),
  );
}

/** Duração para resumos: 5400 → "1h30"; 2700 → "45min". */
export function formatHours(seconds: number): string {
  if (seconds <= 0) return "0h";
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}
