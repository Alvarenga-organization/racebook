import { z } from "zod";
import {
  EQUIPMENT_BRAND_MAX,
  EQUIPMENT_CATEGORY_VALUES,
  EQUIPMENT_DESCRIPTION_MAX,
  EQUIPMENT_MODEL_MAX,
  EQUIPMENT_NAME_MAX,
  EQUIPMENT_PER_COMPETITION_MAX,
} from "@/lib/constants/equipment";
import { PROFILE_IMAGE_MAX_BYTES, PROFILE_IMAGE_TYPES } from "@/lib/constants/profile";

export type EquipmentFormValues = {
  name: string;
  category: string;
  brand: string;
  model: string;
  description: string;
  retired: boolean;
  /** Caminho de uma foto recém-enviada (vazio = manter a atual). */
  photoPath: string;
  /** "1" = remover a foto atual. */
  removePhoto: boolean;
};

const collapse = (v: string) => v.trim().replace(/\s+/g, " ");

const optionalText = (max: number, label: string) =>
  z
    .string()
    .transform(collapse)
    .pipe(
      z.union([
        z.literal("").transform(() => null),
        z.string().max(max, `${label} pode ter no máximo ${max} caracteres.`),
      ]),
    );

export const equipmentSchema = z.object({
  name: z
    .string()
    .transform(collapse)
    .pipe(
      z
        .string()
        .min(1, "Dê um nome ao equipamento.")
        .max(EQUIPMENT_NAME_MAX, `O nome pode ter no máximo ${EQUIPMENT_NAME_MAX} caracteres.`),
    ),
  category: z.enum(EQUIPMENT_CATEGORY_VALUES, { error: "Selecione a categoria." }),
  brand: optionalText(EQUIPMENT_BRAND_MAX, "A marca"),
  model: optionalText(EQUIPMENT_MODEL_MAX, "O modelo"),
  description: z
    .string()
    .trim()
    .transform((v) => v.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n"))
    .pipe(
      z.union([
        z.literal("").transform(() => null),
        z
          .string()
          .max(EQUIPMENT_DESCRIPTION_MAX, `A descrição pode ter no máximo ${EQUIPMENT_DESCRIPTION_MAX} caracteres.`),
      ]),
    ),
  retired: z.boolean(),
  photoPath: z.string().trim(),
  removePhoto: z.boolean(),
});

export type EquipmentInput = z.infer<typeof equipmentSchema>;

export const equipmentIdSchema = z.uuid({ error: "Equipamento inválido." });

/** Lista de equipamentos marcados no formulário da prova. */
export const equipmentIdsSchema = z
  .array(z.uuid({ error: "Equipamento inválido." }))
  .max(EQUIPMENT_PER_COMPETITION_MAX, `Selecione no máximo ${EQUIPMENT_PER_COMPETITION_MAX} equipamentos.`)
  .transform((ids) => Array.from(new Set(ids)));

export const prepareEquipmentPhotoSchema = z.object({
  contentType: z.enum(Object.keys(PROFILE_IMAGE_TYPES) as [string, ...string[]], {
    error: "Formato não suportado. Use JPG, PNG ou WEBP.",
  }),
  size: z
    .number()
    .int()
    .positive("Arquivo vazio.")
    .max(PROFILE_IMAGE_MAX_BYTES, "A imagem precisa ter no máximo 5 MB."),
});

/** Caminho no formato gerado pelo servidor para fotos de equipamento. */
export function isEquipmentPhotoPath(userId: string, path: string): boolean {
  return new RegExp(
    `^${userId}/equipment/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$`,
  ).test(path);
}
