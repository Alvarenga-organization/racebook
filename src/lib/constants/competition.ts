// Valores de domínio das provas. Devem espelhar o banco
// (public.valid_sports() e public.valid_segment_disciplines()).

import type { SportValue } from "@/lib/constants/profile";

export const COMPETITION_NAME_MAX = 150;
export const COMPETITION_CITY_MAX = 80;
export const ORGANIZER_MAX = 120;
export const DISTANCE_LABEL_MAX = 40;
export const CATEGORY_NAME_MAX = 40;
export const AWARD_MAX = 150;
export const NOTES_MAX = 3000;
export const SEGMENTS_MAX = 10;
export const DISTANCE_KM_MAX = 10000;
/** 30 dias, em segundos (ultras e provas por etapas). */
export const FINISH_TIME_MAX = 30 * 24 * 60 * 60;
export const MIN_EVENT_DATE = "1950-01-01";

// -----------------------------------------------------------------------------
// Segmentos (provas multiesporte)
// -----------------------------------------------------------------------------
export const SEGMENT_DISCIPLINES = [
  { value: "natacao", label: "Natação", unit: "m" },
  { value: "ciclismo", label: "Ciclismo", unit: "km" },
  { value: "corrida", label: "Corrida", unit: "km" },
  { value: "transicao", label: "Transição", unit: null },
  { value: "remo", label: "Remo", unit: "m" },
  { value: "canoagem", label: "Canoagem", unit: "km" },
  { value: "outros", label: "Outros", unit: "km" },
] as const;

export type SegmentDiscipline = (typeof SEGMENT_DISCIPLINES)[number]["value"];
export type SegmentUnit = (typeof SEGMENT_DISCIPLINES)[number]["unit"];

export const SEGMENT_DISCIPLINE_VALUES = SEGMENT_DISCIPLINES.map((d) => d.value) as [
  SegmentDiscipline,
  ...SegmentDiscipline[],
];

const DISCIPLINE_INFO = Object.fromEntries(SEGMENT_DISCIPLINES.map((d) => [d.value, d])) as Record<
  string,
  (typeof SEGMENT_DISCIPLINES)[number] | undefined
>;

export const disciplineLabel = (value: string) => DISCIPLINE_INFO[value]?.label ?? value;
/** Unidade usada no formulário: natação/remo em metros, transição sem distância, demais em km. */
export const disciplineUnit = (value: string): SegmentUnit => DISCIPLINE_INFO[value]?.unit ?? "km";

/** Modalidades em que o formulário já abre a seção de segmentos. */
export const MULTISPORT_SPORTS: ReadonlyArray<string> = ["triathlon", "duathlon"];

// -----------------------------------------------------------------------------
// Distâncias sugeridas por modalidade (preenchem o formulário com um clique)
// -----------------------------------------------------------------------------
export type DistancePresetSegment = { discipline: SegmentDiscipline; distance_m: number };
export type DistancePreset = {
  label: string;
  km: number;
  segments?: DistancePresetSegment[];
};

const tri = (label: string, swim: number, bike: number, run: number): DistancePreset => ({
  label,
  km: Math.round(swim + bike * 1000 + run * 1000) / 1000,
  segments: [
    { discipline: "natacao", distance_m: swim },
    { discipline: "ciclismo", distance_m: bike * 1000 },
    { discipline: "corrida", distance_m: run * 1000 },
  ],
});

const du = (label: string, run1: number, bike: number, run2: number): DistancePreset => ({
  label,
  km: run1 + bike + run2,
  segments: [
    { discipline: "corrida", distance_m: run1 * 1000 },
    { discipline: "ciclismo", distance_m: bike * 1000 },
    { discipline: "corrida", distance_m: run2 * 1000 },
  ],
});

const road: DistancePreset[] = [
  { label: "5 km", km: 5 },
  { label: "10 km", km: 10 },
  { label: "15 km", km: 15 },
  { label: "Meia maratona", km: 21.0975 },
  { label: "Maratona", km: 42.195 },
];

const water: DistancePreset[] = [
  { label: "1,5 km", km: 1.5 },
  { label: "3 km", km: 3 },
  { label: "5 km", km: 5 },
  { label: "10 km", km: 10 },
];

export const DISTANCE_PRESETS: Partial<Record<SportValue, DistancePreset[]>> = {
  corrida: road,
  maratona: [
    { label: "Meia maratona", km: 21.0975 },
    { label: "Maratona", km: 42.195 },
    { label: "Ultramaratona 50 km", km: 50 },
  ],
  triathlon: [
    tri("Super Sprint", 400, 10, 2.5),
    tri("Sprint", 750, 20, 5),
    tri("Olímpico", 1500, 40, 10),
    tri("Meio Ironman (70.3)", 1900, 90, 21.1),
    tri("Ironman", 3800, 180, 42.2),
  ],
  duathlon: [du("Sprint", 5, 20, 2.5), du("Padrão", 10, 40, 5)],
  natacao: [
    { label: "400 m", km: 0.4 },
    { label: "1.500 m", km: 1.5 },
  ],
  maratona_aquatica: water,
};

// -----------------------------------------------------------------------------
// Premiações sugeridas (o campo continua livre)
// -----------------------------------------------------------------------------
export const AWARD_SUGGESTIONS = [
  "Medalha de participação",
  "Troféu de campeão",
  "Troféu de pódio",
  "Medalha de pódio",
  "Prêmio em dinheiro",
] as const;

/** Modalidades cujo ritmo é exibido em min/km, km/h ou min/100 m. */
export type PaceKind = "per_km" | "speed" | "per_100m" | null;

export function paceKind(sport: string): PaceKind {
  switch (sport) {
    case "corrida":
    case "maratona":
    case "trail_running":
      return "per_km";
    case "ciclismo":
    case "mountain_bike":
      return "speed";
    case "natacao":
    case "maratona_aquatica":
      return "per_100m";
    default:
      return null;
  }
}
