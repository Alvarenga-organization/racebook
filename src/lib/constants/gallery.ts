// Tipos de foto da galeria. Devem espelhar o banco (competition_photos_kind_valid).

export const PHOTO_KINDS = [
  { value: "foto", label: "Foto" },
  { value: "medalha", label: "Medalha" },
  { value: "trofeu", label: "Troféu" },
  { value: "podio", label: "Pódio" },
  { value: "certificado", label: "Certificado" },
  { value: "momento", label: "Momento" },
] as const;

export type PhotoKind = (typeof PHOTO_KINDS)[number]["value"];
export const PHOTO_KIND_VALUES = PHOTO_KINDS.map((k) => k.value) as [PhotoKind, ...PhotoKind[]];

const LABELS = Object.fromEntries(PHOTO_KINDS.map((k) => [k.value, k.label])) as Record<string, string>;
export const photoKindLabel = (value: string) => LABELS[value] ?? value;

export const CAPTION_MAX = 300;
/** Máximo de fotos por atleta (igual ao banco). */
export const GALLERY_MAX_PHOTOS = 500;
/** Arquivos enviados de uma vez no seletor. */
export const UPLOAD_BATCH_MAX = 20;
/** Dimensão final das fotos da galeria após a compressão no navegador. */
export const GALLERY_PHOTO_SIZE = { width: 2000, height: 2000, crop: false } as const;
/** Fotos exibidas no perfil antes do link "ver galeria completa". */
export const PROFILE_GALLERY_PREVIEW = 8;
