// Tipos das tabelas usadas pela aplicação (espelham supabase/migrations).
// Conforme o projeto crescer, podem ser gerados com: npx supabase gen types typescript

export type Profile = {
  id: string;
  slug: string;
  display_name: string;
  avatar_path: string | null;
  cover_path: string | null;
  city: string | null;
  state: string | null;
  bio: string | null;
  birth_date: string | null;
  sports: string[];
  practicing_since: number | null;
  instagram_url: string | null;
  strava_url: string | null;
  website_url: string | null;
  other_links: { label: string; url: string }[];
  is_public: boolean;
  onboarding_done: boolean;
  created_at: string;
  updated_at: string;
};

/** Linha da view public.profile_stats (respeita a RLS de quem consulta). */
export type ProfileStats = {
  athlete_id: string;
  competitions_count: number;
  podiums_count: number;
  wins_count: number;
  sports_count: number;
};

/** Campos do perfil que podem aparecer na página pública (nunca inclui birth_date). */
export const PUBLIC_PROFILE_COLUMNS =
  "id, slug, display_name, avatar_path, cover_path, city, state, bio, sports, is_public, created_at" as const;

export type PublicProfile = Pick<
  Profile,
  | "id"
  | "slug"
  | "display_name"
  | "avatar_path"
  | "cover_path"
  | "city"
  | "state"
  | "bio"
  | "sports"
  | "is_public"
  | "created_at"
>;

/** Campos usados pela edição do perfil. */
export const EDITABLE_PROFILE_COLUMNS =
  "id, slug, display_name, avatar_path, cover_path, city, state, bio, sports, is_public, onboarding_done" as const;

export type EditableProfile = Pick<
  Profile,
  | "id"
  | "slug"
  | "display_name"
  | "avatar_path"
  | "cover_path"
  | "city"
  | "state"
  | "bio"
  | "sports"
  | "is_public"
  | "onboarding_done"
>;

// -----------------------------------------------------------------------------
// Provas (public.competitions)
// -----------------------------------------------------------------------------

/** Segmento de prova multiesporte (coluna jsonb "segments"). */
export type CompetitionSegment = {
  discipline: string;
  distance_m?: number;
  time_seconds?: number;
};

export type Competition = {
  id: string;
  athlete_id: string;
  name: string;
  sport: string;
  event_date: string;
  city: string | null;
  state: string | null;
  organizer: string | null;
  distance_label: string | null;
  /** numeric no banco: o PostgREST devolve como número. */
  distance_km: number | null;
  segments: CompetitionSegment[];
  finish_time_seconds: number | null;
  overall_position: number | null;
  overall_total: number | null;
  category_name: string | null;
  category_position: number | null;
  category_total: number | null;
  award: string | null;
  notes: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

/** Colunas carregadas nas listas e na página da prova. */
export const COMPETITION_COLUMNS =
  "id, athlete_id, name, sport, event_date, city, state, organizer, distance_label, distance_km, segments, finish_time_seconds, overall_position, overall_total, category_name, category_position, category_total, award, notes, is_public" as const;

export type CompetitionRow = Omit<Competition, "created_at" | "updated_at">;

// -----------------------------------------------------------------------------
// Equipamentos (public.equipment)
// -----------------------------------------------------------------------------
export type Equipment = {
  id: string;
  athlete_id: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  photo_path: string | null;
  description: string | null;
  retired: boolean;
  created_at: string;
  updated_at: string;
};

export const EQUIPMENT_COLUMNS =
  "id, athlete_id, name, category, brand, model, photo_path, description, retired" as const;

export type EquipmentRow = Omit<Equipment, "created_at" | "updated_at">;

/** Vínculo prova ↔ equipamento (public.competition_equipment). */
export type CompetitionEquipmentLink = { competition_id: string; equipment_id: string };

// -----------------------------------------------------------------------------
// Galeria (public.competition_photos)
// -----------------------------------------------------------------------------
export type GalleryPhotoRow = {
  id: string;
  athlete_id: string;
  competition_id: string | null;
  storage_path: string;
  kind: string;
  caption: string | null;
  is_public: boolean;
  sort_order: number;
  created_at: string;
};

export const GALLERY_PHOTO_COLUMNS =
  "id, athlete_id, competition_id, storage_path, kind, caption, is_public, sort_order, created_at" as const;

// -----------------------------------------------------------------------------
// Treinos (public.trainings, public.training_photos)
// -----------------------------------------------------------------------------
export type TrainingRow = {
  id: string;
  athlete_id: string;
  sport: string;
  training_date: string;
  title: string | null;
  distance_km: number | null;
  duration_seconds: number | null;
  perceived_effort: number | null;
  notes: string | null;
  is_public: boolean;
};

export const TRAINING_COLUMNS =
  "id, athlete_id, sport, training_date, title, distance_km, duration_seconds, perceived_effort, notes, is_public" as const;

export type TrainingPhotoRow = {
  id: string;
  training_id: string;
  storage_path: string;
  caption: string | null;
  created_at: string;
};
