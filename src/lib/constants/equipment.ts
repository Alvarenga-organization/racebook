// Categorias de equipamento. Devem espelhar o banco (equipment_category_valid).

export const EQUIPMENT_CATEGORIES = [
  { value: "bicicleta", label: "Bicicleta", plural: "Bicicletas" },
  { value: "tenis", label: "Tênis", plural: "Tênis" },
  { value: "relogio", label: "Relógio / GPS", plural: "Relógios e GPS" },
  { value: "capacete", label: "Capacete", plural: "Capacetes" },
  { value: "oculos_natacao", label: "Óculos de natação", plural: "Óculos de natação" },
  { value: "roupa_borracha", label: "Roupa de borracha", plural: "Roupas de borracha" },
  { value: "vestuario", label: "Vestuário", plural: "Vestuário" },
  { value: "acessorio", label: "Acessório", plural: "Acessórios" },
  { value: "outros", label: "Outros", plural: "Outros" },
] as const;

export type EquipmentCategory = (typeof EQUIPMENT_CATEGORIES)[number]["value"];
export const EQUIPMENT_CATEGORY_VALUES = EQUIPMENT_CATEGORIES.map((c) => c.value) as [
  EquipmentCategory,
  ...EquipmentCategory[],
];

const INFO = Object.fromEntries(EQUIPMENT_CATEGORIES.map((c) => [c.value, c])) as Record<
  string,
  (typeof EQUIPMENT_CATEGORIES)[number] | undefined
>;
export const equipmentCategoryLabel = (value: string) => INFO[value]?.label ?? value;
export const equipmentCategoryPlural = (value: string) => INFO[value]?.plural ?? value;

export const EQUIPMENT_NAME_MAX = 100;
export const EQUIPMENT_BRAND_MAX = 60;
export const EQUIPMENT_MODEL_MAX = 80;
export const EQUIPMENT_DESCRIPTION_MAX = 1000;
/** Máximo de equipamentos vinculados a uma prova (igual ao banco). */
export const EQUIPMENT_PER_COMPETITION_MAX = 30;

/** Dimensão final da foto do equipamento após a compressão no navegador. */
export const EQUIPMENT_PHOTO_SIZE = { width: 1600, height: 1600, crop: false } as const;
