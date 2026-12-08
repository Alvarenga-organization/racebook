import type { CompetitionRow } from "@/types/database";

/** Opções de prova para selects: "14/09/2026 · Triathlon de Santos". */
export function competitionOptions(competitions: Pick<CompetitionRow, "id" | "name" | "event_date">[]) {
  return competitions.map((c) => ({
    id: c.id,
    label: `${c.event_date.split("-").reverse().join("/")} · ${c.name}`,
  }));
}
