import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { listAthleteCompetitions } from "@/lib/competitions";
import { loadEquipmentViews, type EquipmentView } from "@/lib/equipment";
import { listAthletePhotos, type PhotoView } from "@/lib/gallery";
import { listAthleteTrainings, type TrainingView } from "@/lib/trainings";
import {
  type CompetitionEquipmentLink,
  type CompetitionRow,
  EDITABLE_PROFILE_COLUMNS,
  PUBLIC_PROFILE_COLUMNS,
  type EditableProfile,
  type ProfileStats,
  type PublicProfile,
} from "@/types/database";

export { MEDIA_BUCKET, signMediaPaths } from "@/lib/media";
import { signMediaPaths } from "@/lib/media";

/** Perfil do usuário logado (memorizado por requisição). */
export const getOwnProfile = cache(async (userId: string): Promise<EditableProfile | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select(EDITABLE_PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle<EditableProfile>();
  return data ?? null;
});

/** Perfil do usuário logado + links assinados de foto e capa. */
export const getOwnProfileWithImages = cache(async (userId: string) => {
  const profile = await getOwnProfile(userId);
  if (!profile) return null;
  const supabase = await createClient();
  const urls = await signMediaPaths(supabase, [profile.avatar_path, profile.cover_path]);
  return {
    profile,
    avatarUrl: profile.avatar_path ? (urls[profile.avatar_path] ?? null) : null,
    coverUrl: profile.cover_path ? (urls[profile.cover_path] ?? null) : null,
  };
});

export type AthletePageData = {
  profile: PublicProfile;
  stats: ProfileStats | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  /** Provas visíveis para quem está vendo (todas para o dono, só públicas para visitantes). */
  competitions: CompetitionRow[];
  /** Equipamentos com foto assinada e nº de provas visíveis em que foram usados. */
  equipment: EquipmentView[];
  /** Vínculos prova ↔ equipamento visíveis para quem está vendo. */
  equipmentLinks: CompetitionEquipmentLink[];
  /** Fotos da galeria visíveis para quem está vendo. */
  photos: PhotoView[];
  /** Treinos visíveis (todos para o dono; só os públicos para visitantes). Últimos 60. */
  trainings: TrainingView[];
};

/**
 * Carrega a página de um atleta (perfil, indicadores e provas).
 *  - asOwner = true  → usa a sessão do dono (vê tudo, inclusive se privado)
 *  - asOwner = false → usa o papel anônimo: exatamente o que um visitante vê
 * Perfis privados não são retornados para visitantes (a RLS bloqueia a linha).
 */
export const getAthletePage = cache(async (slug: string, asOwner: boolean): Promise<AthletePageData | null> => {
  const supabase = asOwner ? await createClient() : createPublicClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select(PUBLIC_PROFILE_COLUMNS)
    .eq("slug", slug)
    .maybeSingle<PublicProfile>();
  if (!profile) return null;

  const [{ data: stats }, urls, competitions, equipmentData, photos, trainings] = await Promise.all([
    supabase.from("profile_stats").select("*").eq("athlete_id", profile.id).maybeSingle<ProfileStats>(),
    signMediaPaths(supabase, [profile.avatar_path, profile.cover_path]),
    listAthleteCompetitions(supabase, profile.id),
    loadEquipmentViews(supabase, profile.id),
    listAthletePhotos(supabase, profile.id),
    listAthleteTrainings(supabase, profile.id, 60),
  ]);

  return {
    profile,
    stats: stats ?? null,
    competitions,
    equipment: equipmentData.equipment,
    equipmentLinks: equipmentData.links,
    photos,
    trainings,
    avatarUrl: profile.avatar_path ? (urls[profile.avatar_path] ?? null) : null,
    coverUrl: profile.cover_path ? (urls[profile.cover_path] ?? null) : null,
  };
});

/** Slug do perfil dono de uma sessão (para decidir se quem visita é o dono). */
export async function getOwnSlug(userId: string): Promise<string | null> {
  return (await getOwnProfile(userId))?.slug ?? null;
}
