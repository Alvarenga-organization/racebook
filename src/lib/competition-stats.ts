// Cálculos sobre a lista de provas (sem acesso ao banco).
import type { CompetitionRow } from "@/types/database";

export type PersonalBest = {
  sport: string;
  distanceKm: number;
  label: string | null;
  seconds: number;
  competitionId: string;
  competitionName: string;
  eventDate: string;
};

/**
 * Melhor tempo por modalidade + distância.
 * Só entram provas com distância e tempo informados. Em caso de empate,
 * vale a prova mais antiga (quem fez a marca primeiro).
 */
export function computePersonalBests(competitions: CompetitionRow[], limit = 8): PersonalBest[] {
  const best = new Map<string, PersonalBest>();
  for (const c of competitions) {
    if (c.distance_km == null || !c.finish_time_seconds) continue;
    const km = Number(c.distance_km);
    if (!Number.isFinite(km) || km <= 0) continue;
    const key = `${c.sport}|${km.toFixed(3)}`;
    const current = best.get(key);
    if (
      !current ||
      c.finish_time_seconds < current.seconds ||
      (c.finish_time_seconds === current.seconds && c.event_date < current.eventDate)
    ) {
      best.set(key, {
        sport: c.sport,
        distanceKm: km,
        label: c.distance_label,
        seconds: c.finish_time_seconds,
        competitionId: c.id,
        competitionName: c.name,
        eventDate: c.event_date,
      });
    }
  }
  // Ordem: modalidade, depois distância crescente.
  return Array.from(best.values())
    .sort((a, b) => a.sport.localeCompare(b.sport) || a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

/** Agrupa as provas por ano (mantendo a ordem recebida). */
export function groupByYear(competitions: CompetitionRow[]): Array<{ year: string; items: CompetitionRow[] }> {
  const groups: Array<{ year: string; items: CompetitionRow[] }> = [];
  for (const c of competitions) {
    const year = c.event_date.slice(0, 4);
    const last = groups.at(-1);
    if (last && last.year === year) last.items.push(c);
    else groups.push({ year, items: [c] });
  }
  return groups;
}

export const isPodium = (c: Pick<CompetitionRow, "overall_position" | "category_position">) =>
  (c.overall_position != null && c.overall_position <= 3) || (c.category_position != null && c.category_position <= 3);

export const isWin = (c: Pick<CompetitionRow, "overall_position" | "category_position">) =>
  c.overall_position === 1 || c.category_position === 1;
