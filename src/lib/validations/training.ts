import { z } from "zod";
import {
  TRAINING_DISTANCE_MAX,
  TRAINING_DURATION_MAX,
  TRAINING_NOTES_MAX,
  TRAINING_SPORT_VALUES,
  TRAINING_TITLE_MAX,
} from "@/lib/constants/training";
import { MIN_EVENT_DATE } from "@/lib/constants/competition";
import { isValidIsoDate, parseDecimal, parseDuration, todayInBrazil } from "@/lib/format";

export type TrainingFormValues = {
  sport: string;
  trainingDate: string;
  title: string;
  distanceKm: string;
  duration: string;
  effort: string;
  notes: string;
  isPublic: boolean;
};

export const trainingSchema = z.object({
  sport: z.enum(TRAINING_SPORT_VALUES, { error: "Selecione a modalidade." }),
  trainingDate: z
    .string()
    .trim()
    .refine((v) => v !== "", "Informe a data do treino.")
    .refine((v) => v === "" || isValidIsoDate(v), "Data inválida.")
    .refine((v) => !isValidIsoDate(v) || v >= MIN_EVENT_DATE, "A data precisa ser a partir de 1950.")
    .refine((v) => !isValidIsoDate(v) || v <= todayInBrazil(), "A data não pode estar no futuro."),
  title: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(
      z.union([
        z.literal("").transform(() => null),
        z
          .string()
          .min(2, "O título precisa ter pelo menos 2 caracteres.")
          .max(TRAINING_TITLE_MAX, `O título pode ter no máximo ${TRAINING_TITLE_MAX} caracteres.`),
      ]),
    ),
  distanceKm: z.string().transform((value, ctx) => {
    const km = parseDecimal(value);
    if (km == null) return null;
    if (Number.isNaN(km) || km <= 0 || km > TRAINING_DISTANCE_MAX) {
      ctx.addIssue({ code: "custom", message: "Informe a distância em km, por exemplo 12,5." });
      return z.NEVER;
    }
    return Math.round(km * 1000) / 1000;
  }),
  duration: z.string().transform((value, ctx) => {
    const seconds = parseDuration(value);
    if (seconds == null) return null;
    if (Number.isNaN(seconds) || seconds <= 0 || seconds > TRAINING_DURATION_MAX) {
      ctx.addIssue({ code: "custom", message: "Duração inválida. Use h:mm:ss (ex.: 1:05:00) ou mm:ss." });
      return z.NEVER;
    }
    return seconds;
  }),
  effort: z.string().transform((value, ctx) => {
    if (value.trim() === "") return null;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 10) {
      ctx.addIssue({ code: "custom", message: "Escolha um esforço de 1 a 10." });
      return z.NEVER;
    }
    return n;
  }),
  notes: z
    .string()
    .trim()
    .transform((v) => v.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n"))
    .pipe(
      z.union([
        z.literal("").transform(() => null),
        z.string().max(TRAINING_NOTES_MAX, `As anotações podem ter no máximo ${TRAINING_NOTES_MAX} caracteres.`),
      ]),
    ),
  isPublic: z.boolean(),
});

export type TrainingInput = z.infer<typeof trainingSchema>;
export const trainingIdSchema = z.uuid({ error: "Treino inválido." });

export function toTrainingColumns(input: TrainingInput) {
  return {
    sport: input.sport,
    training_date: input.trainingDate,
    title: input.title,
    distance_km: input.distanceKm,
    duration_seconds: input.duration,
    perceived_effort: input.effort,
    notes: input.notes,
    is_public: input.isPublic,
  };
}
