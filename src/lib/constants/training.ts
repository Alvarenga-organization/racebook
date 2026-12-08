// Modalidades de treino. Devem espelhar o banco (public.valid_training_sports()).
import type { PaceKind } from "@/lib/constants/competition";

export const TRAINING_SPORTS = [
  { value: "corrida", label: "Corrida" },
  { value: "ciclismo", label: "Ciclismo" },
  { value: "natacao", label: "Natação" },
  { value: "musculacao", label: "Musculação" },
  { value: "funcional", label: "Funcional" },
  { value: "outros", label: "Outros" },
] as const;

export type TrainingSport = (typeof TRAINING_SPORTS)[number]["value"];
export const TRAINING_SPORT_VALUES = TRAINING_SPORTS.map((s) => s.value) as [TrainingSport, ...TrainingSport[]];

const LABELS = Object.fromEntries(TRAINING_SPORTS.map((s) => [s.value, s.label])) as Record<string, string>;
export const trainingSportLabel = (value: string) => LABELS[value] ?? value;

/** Ritmo exibido por modalidade de treino. */
export function trainingPaceKind(sport: string): PaceKind {
  if (sport === "corrida") return "per_km";
  if (sport === "ciclismo") return "speed";
  if (sport === "natacao") return "per_100m";
  return null;
}

export const TRAINING_TITLE_MAX = 100;
export const TRAINING_NOTES_MAX = 3000;
export const TRAINING_DISTANCE_MAX = 1000;
/** 48 horas, em segundos. */
export const TRAINING_DURATION_MAX = 48 * 60 * 60;
export const TRAINING_PHOTOS_MAX = 6;

export const EFFORT_LEVELS = [
  { value: "1", label: "1 · Muito leve" },
  { value: "2", label: "2 · Leve" },
  { value: "3", label: "3 · Leve" },
  { value: "4", label: "4 · Moderado" },
  { value: "5", label: "5 · Moderado" },
  { value: "6", label: "6 · Um pouco forte" },
  { value: "7", label: "7 · Forte" },
  { value: "8", label: "8 · Muito forte" },
  { value: "9", label: "9 · Extremo" },
  { value: "10", label: "10 · Máximo" },
] as const;
