import { z } from "zod";
import { CAPTION_MAX, PHOTO_KIND_VALUES } from "@/lib/constants/gallery";
import { PROFILE_IMAGE_MAX_BYTES, PROFILE_IMAGE_TYPES } from "@/lib/constants/profile";

/** Pastas que aceitam envio pelo seletor de várias fotos. */
export const UPLOAD_FOLDERS = ["gallery", "training"] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export const prepareUploadSchema = z.object({
  folder: z.enum(UPLOAD_FOLDERS),
  contentType: z.enum(Object.keys(PROFILE_IMAGE_TYPES) as [string, ...string[]], {
    error: "Formato não suportado. Use JPG, PNG ou WEBP.",
  }),
  size: z
    .number()
    .int()
    .positive("Arquivo vazio.")
    .max(PROFILE_IMAGE_MAX_BYTES, "A imagem precisa ter no máximo 5 MB."),
});

/** Caminho no formato gerado pelo servidor: {id}/{pasta}/{uuid}.{ext}. */
export function isUploadPath(userId: string, folder: UploadFolder, path: string): boolean {
  return new RegExp(
    `^${userId}/${folder}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$`,
  ).test(path);
}

/** "" → null; senão precisa ser um UUID. */
const optionalId = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .pipe(z.uuid({ error: "Prova inválida." }).nullable());

export const photoMetaSchema = z.object({
  kind: z.enum(PHOTO_KIND_VALUES, { error: "Selecione o tipo da foto." }),
  caption: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(
      z.union([
        z.literal("").transform(() => null),
        z.string().max(CAPTION_MAX, `A legenda pode ter no máximo ${CAPTION_MAX} caracteres.`),
      ]),
    ),
  competitionId: optionalId,
  isPublic: z.boolean(),
});

export type PhotoMetaInput = z.infer<typeof photoMetaSchema>;
export type PhotoMetaValues = { kind: string; caption: string; competitionId: string; isPublic: boolean };

export const photoIdSchema = z.uuid({ error: "Foto inválida." });
