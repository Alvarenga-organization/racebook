// Conversão entre a prova do banco e os valores (texto) do formulário.
import { disciplineUnit } from "@/lib/constants/competition";
import { formatDuration, kmToInput, segmentDistanceToInput } from "@/lib/format";
import type { CompetitionFormValues, SegmentFormRow } from "@/lib/validations/competition";
import type { CompetitionRow, CompetitionSegment } from "@/types/database";

const str = (n: number | null | undefined) => (n == null ? "" : String(n));

export function segmentsToRows(segments: CompetitionSegment[]): SegmentFormRow[] {
  return segments.map((s) => ({
    discipline: s.discipline,
    distance: segmentDistanceToInput(s.distance_m, disciplineUnit(s.discipline)),
    time: formatDuration(s.time_seconds),
  }));
}

export function competitionToFormValues(c: CompetitionRow, equipmentIds: string[] = []): CompetitionFormValues {
  return {
    name: c.name,
    sport: c.sport,
    eventDate: c.event_date,
    city: c.city ?? "",
    state: c.state ?? "",
    organizer: c.organizer ?? "",
    distanceLabel: c.distance_label ?? "",
    distanceKm: kmToInput(c.distance_km),
    finishTime: formatDuration(c.finish_time_seconds),
    overallPosition: str(c.overall_position),
    overallTotal: str(c.overall_total),
    categoryName: c.category_name ?? "",
    categoryPosition: str(c.category_position),
    categoryTotal: str(c.category_total),
    award: c.award ?? "",
    notes: c.notes ?? "",
    segments: JSON.stringify(segmentsToRows(c.segments)),
    isPublic: c.is_public,
    equipmentIds,
  };
}

export const EMPTY_COMPETITION_VALUES: CompetitionFormValues = {
  name: "",
  sport: "",
  eventDate: "",
  city: "",
  state: "",
  organizer: "",
  distanceLabel: "",
  distanceKm: "",
  finishTime: "",
  overallPosition: "",
  overallTotal: "",
  categoryName: "",
  categoryPosition: "",
  categoryTotal: "",
  award: "",
  notes: "",
  segments: "[]",
  isPublic: true,
  equipmentIds: [],
};

/** Lê com segurança o JSON de segmentos guardado no formulário. */
export function parseSegmentRows(raw: string): SegmentFormRow[] {
  try {
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows)) return [];
    return rows
      .filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
      .map((r) => ({
        discipline: typeof r.discipline === "string" ? r.discipline : "",
        distance: typeof r.distance === "string" ? r.distance : "",
        time: typeof r.time === "string" ? r.time : "",
      }));
  } catch {
    return [];
  }
}
