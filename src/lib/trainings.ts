import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { signMediaPaths } from "@/lib/media";
import { TRAINING_COLUMNS, type TrainingPhotoRow, type TrainingRow } from "@/types/database";

export type TrainingPhotoView = { id: string; trainingId: string; url: string; caption: string | null };
export type TrainingView = TrainingRow & { photos: TrainingPhotoView[] };

const normalize = (t: TrainingRow): TrainingRow => ({
  ...t,
  distance_km: t.distance_km == null ? null : Number(t.distance_km),
});

/**
 * Treinos visíveis para quem consulta (RLS), mais recentes primeiro, com fotos assinadas.
 * Visitantes só recebem treinos públicos de perfis públicos.
 */
export async function listAthleteTrainings(
  supabase: SupabaseClient,
  athleteId: string,
  limit = 400,
): Promise<TrainingView[]> {
  const { data } = await supabase
    .from("trainings")
    .select(TRAINING_COLUMNS)
    .eq("athlete_id", athleteId)
    .order("training_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<TrainingRow[]>();
  const rows = (data ?? []).map(normalize);
  if (rows.length === 0) return [];

  const { data: photoRows } = await supabase
    .from("training_photos")
    .select("id, training_id, storage_path, caption, created_at")
    // Por atleta (a RLS esconde fotos de treinos privados); evita URLs enormes com muitos IDs.
    .eq("athlete_id", athleteId)
    .order("created_at", { ascending: true })
    .limit(3000)
    .returns<TrainingPhotoRow[]>();
  const ids = new Set(rows.map((t) => t.id));
  const photos = (photoRows ?? []).filter((p) => ids.has(p.training_id));
  const urls = await signMediaPaths(
    supabase,
    photos.map((p) => p.storage_path),
  );

  const byTraining = new Map<string, TrainingPhotoView[]>();
  for (const p of photos) {
    const url = urls[p.storage_path];
    if (!url) continue;
    const list = byTraining.get(p.training_id) ?? [];
    list.push({ id: p.id, trainingId: p.training_id, url, caption: p.caption });
    byTraining.set(p.training_id, list);
  }
  return rows.map((t) => ({ ...t, photos: byTraining.get(t.id) ?? [] }));
}

/** Treinos do usuário logado (memorizado por requisição). */
export const getOwnTrainings = cache(async (userId: string) => {
  const supabase = await createClient();
  return listAthleteTrainings(supabase, userId);
});

/** Um treino do usuário logado, com fotos (para edição). */
export const getOwnTraining = cache(async (userId: string, trainingId: string): Promise<TrainingView | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("trainings")
    .select(TRAINING_COLUMNS)
    .eq("id", trainingId)
    .eq("athlete_id", userId)
    .maybeSingle<TrainingRow>();
  if (!data) return null;
  const { data: photoRows } = await supabase
    .from("training_photos")
    .select("id, training_id, storage_path, caption, created_at")
    .eq("training_id", trainingId)
    .order("created_at", { ascending: true })
    .returns<TrainingPhotoRow[]>();
  const urls = await signMediaPaths(
    supabase,
    (photoRows ?? []).map((p) => p.storage_path),
  );
  const photos = (photoRows ?? [])
    .filter((p) => urls[p.storage_path])
    .map((p) => ({ id: p.id, trainingId: p.training_id, url: urls[p.storage_path], caption: p.caption }));
  return { ...normalize(data), photos };
});
