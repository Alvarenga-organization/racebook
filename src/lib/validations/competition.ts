import { z } from "zod";
import { SPORT_VALUES, STATE_VALUES } from "@/lib/constants/profile";
import {
  AWARD_MAX,
  CATEGORY_NAME_MAX,
  COMPETITION_CITY_MAX,
  COMPETITION_NAME_MAX,
  DISTANCE_KM_MAX,
  DISTANCE_LABEL_MAX,
  FINISH_TIME_MAX,
  MIN_EVENT_DATE,
  NOTES_MAX,
  ORGANIZER_MAX,
  SEGMENTS_MAX,
  SEGMENT_DISCIPLINE_VALUES,
  disciplineUnit,
} from "@/lib/constants/competition";
import {
  isValidIsoDate,
  parseDecimal,
  parseDuration,
  parsePositiveInt,
  todayInBrazil,
} from "@/lib/format";
import type { CompetitionSegment } from "@/types/database";

/** Valores crus do formulário (tudo texto), também devolvidos ao formulário quando há erro. */
export type CompetitionFormValues = {
  name: string;
  sport: string;
  eventDate: string;
  city: string;
  state: string;
  organizer: string;
  distanceLabel: string;
  distanceKm: string;
  finishTime: string;
  overallPosition: string;
  overallTotal: string;
  categoryName: string;
  categoryPosition: string;
  categoryTotal: string;
  award: string;
  notes: string;
  /** JSON com as linhas do editor de segmentos. */
  segments: string;
  isPublic: boolean;
  /** Equipamentos marcados (validados à parte, com equipmentIdsSchema). */
  equipmentIds: string[];
};

/** Linha do editor de segmentos, como o navegador envia. */
export type SegmentFormRow = { discipline: string; distance: string; time: string };

const collapse = (v: string) => v.trim().replace(/\s+/g, " ");

/** Texto opcional: vazio vira null. */
const optionalText = (max: number, min: number, label: string) =>
  z
    .string()
    .transform(collapse)
    .pipe(
      z.union([
        z.literal("").transform(() => null),
        z
          .string()
          .min(min, `${label} precisa ter pelo menos ${min} caracteres.`)
          .max(max, `${label} pode ter no máximo ${max} caracteres.`),
      ]),
    );

/** Inteiro positivo opcional digitado como texto. */
const optionalPositiveInt = (label: string) =>
  z.string().transform((value, ctx) => {
    const n = parsePositiveInt(value);
    if (Number.isNaN(n)) {
      ctx.addIssue({ code: "custom", message: `${label}: informe um número inteiro maior que zero.` });
      return z.NEVER;
    }
    return n;
  });

const segmentsSchema = z.string().transform((raw, ctx): CompetitionSegment[] => {
  if (raw.trim() === "") return [];
  let rows: unknown;
  try {
    rows = JSON.parse(raw);
  } catch {
    ctx.addIssue({ code: "custom", message: "Não foi possível ler os segmentos. Revise-os e tente de novo." });
    return z.NEVER;
  }
  if (!Array.isArray(rows)) {
    ctx.addIssue({ code: "custom", message: "Segmentos inválidos." });
    return z.NEVER;
  }

  const result: CompetitionSegment[] = [];
  for (const [index, row] of rows.entries()) {
    const position = index + 1;
    if (typeof row !== "object" || row === null) continue;
    const { discipline = "", distance = "", time = "" } = row as Partial<SegmentFormRow>;
    if (typeof discipline !== "string" || typeof distance !== "string" || typeof time !== "string") {
      ctx.addIssue({ code: "custom", message: `Segmento ${position}: dados inválidos.` });
      return z.NEVER;
    }
    // Linha completamente vazia: ignorada.
    if (!discipline && !distance.trim() && !time.trim()) continue;

    if (!(SEGMENT_DISCIPLINE_VALUES as readonly string[]).includes(discipline)) {
      ctx.addIssue({ code: "custom", message: `Segmento ${position}: escolha a modalidade.` });
      return z.NEVER;
    }

    const segment: CompetitionSegment = { discipline };
    const unit = disciplineUnit(discipline);

    if (unit !== null && distance.trim()) {
      const value = parseDecimal(distance);
      const meters = value == null ? null : Math.round(unit === "m" ? value : value * 1000);
      if (value == null || Number.isNaN(value) || !meters || meters <= 0 || meters > DISTANCE_KM_MAX * 1000) {
        ctx.addIssue({ code: "custom", message: `Segmento ${position}: distância inválida.` });
        return z.NEVER;
      }
      segment.distance_m = meters;
    }

    if (time.trim()) {
      const seconds = parseDuration(time);
      if (seconds == null || Number.isNaN(seconds) || seconds <= 0 || seconds > FINISH_TIME_MAX) {
        ctx.addIssue({
          code: "custom",
          message: `Segmento ${position}: tempo inválido. Use h:mm:ss ou mm:ss.`,
        });
        return z.NEVER;
      }
      segment.time_seconds = seconds;
    }

    result.push(segment);
  }

  if (result.length > SEGMENTS_MAX) {
    ctx.addIssue({ code: "custom", message: `Cadastre no máximo ${SEGMENTS_MAX} segmentos.` });
    return z.NEVER;
  }
  return result;
});

export const competitionSchema = z
  .object({
    name: z
      .string()
      .transform(collapse)
      .pipe(
        z
          .string()
          .min(2, "Informe o nome da prova.")
          .max(COMPETITION_NAME_MAX, `O nome pode ter no máximo ${COMPETITION_NAME_MAX} caracteres.`),
      ),
    sport: z.enum(SPORT_VALUES, { error: "Selecione a modalidade." }),
    eventDate: z
      .string()
      .trim()
      .refine((v) => v !== "", "Informe a data da prova.")
      .refine((v) => v === "" || isValidIsoDate(v), "Data inválida.")
      .refine((v) => !isValidIsoDate(v) || v >= MIN_EVENT_DATE, "A data precisa ser a partir de 1950.")
      .refine((v) => !isValidIsoDate(v) || v <= todayInBrazil(), "A data não pode estar no futuro."),
    city: optionalText(COMPETITION_CITY_MAX, 2, "A cidade"),
    state: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => v === "" || STATE_VALUES.includes(v), "Selecione um estado válido.")
      .transform((v) => (v === "" ? null : v)),
    organizer: optionalText(ORGANIZER_MAX, 2, "O organizador"),
    distanceLabel: optionalText(DISTANCE_LABEL_MAX, 1, "A distância"),
    distanceKm: z.string().transform((value, ctx) => {
      const km = parseDecimal(value);
      if (km == null) return null;
      if (Number.isNaN(km) || km <= 0 || km > DISTANCE_KM_MAX) {
        ctx.addIssue({ code: "custom", message: "Informe a distância em km, por exemplo 21,1." });
        return z.NEVER;
      }
      // Mesma precisão do banco: numeric(8,3).
      return Math.round(km * 1000) / 1000;
    }),
    finishTime: z.string().transform((value, ctx) => {
      const seconds = parseDuration(value);
      if (seconds == null) return null;
      if (Number.isNaN(seconds) || seconds <= 0 || seconds > FINISH_TIME_MAX) {
        ctx.addIssue({ code: "custom", message: "Tempo inválido. Use h:mm:ss (ex.: 1:45:30) ou mm:ss." });
        return z.NEVER;
      }
      return seconds;
    }),
    overallPosition: optionalPositiveInt("Colocação geral"),
    overallTotal: optionalPositiveInt("Total de participantes"),
    categoryName: optionalText(CATEGORY_NAME_MAX, 1, "A categoria"),
    categoryPosition: optionalPositiveInt("Colocação na categoria"),
    categoryTotal: optionalPositiveInt("Total da categoria"),
    award: optionalText(AWARD_MAX, 2, "A premiação"),
    notes: z
      .string()
      .trim()
      .transform((v) => v.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n"))
      .pipe(
        z.union([
          z.literal("").transform(() => null),
          z.string().max(NOTES_MAX, `As observações podem ter no máximo ${NOTES_MAX} caracteres.`),
        ]),
      ),
    segments: segmentsSchema,
    isPublic: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.overallPosition && data.overallTotal && data.overallPosition > data.overallTotal) {
      ctx.addIssue({
        code: "custom",
        path: ["overallPosition"],
        message: "A colocação não pode ser maior que o total de participantes.",
      });
    }
    if (data.categoryPosition && data.categoryTotal && data.categoryPosition > data.categoryTotal) {
      ctx.addIssue({
        code: "custom",
        path: ["categoryPosition"],
        message: "A colocação não pode ser maior que o total da categoria.",
      });
    }
    if ((data.categoryPosition || data.categoryTotal) && !data.categoryName) {
      ctx.addIssue({
        code: "custom",
        path: ["categoryName"],
        message: "Informe a categoria (ex.: M 35-39) para registrar a colocação nela.",
      });
    }
  });

export type CompetitionInput = z.infer<typeof competitionSchema>;

/** Converte os dados validados para as colunas do banco. */
export function toCompetitionColumns(input: CompetitionInput) {
  return {
    name: input.name,
    sport: input.sport,
    event_date: input.eventDate,
    city: input.city,
    state: input.state,
    organizer: input.organizer,
    distance_label: input.distanceLabel,
    distance_km: input.distanceKm,
    segments: input.segments,
    finish_time_seconds: input.finishTime,
    overall_position: input.overallPosition,
    overall_total: input.overallTotal,
    category_name: input.categoryName,
    category_position: input.categoryPosition,
    category_total: input.categoryTotal,
    award: input.award,
    notes: input.notes,
    is_public: input.isPublic,
  };
}

export const competitionIdSchema = z.uuid({ error: "Prova inválida." });
