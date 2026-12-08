import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { COMPETITION_COLUMNS, type CompetitionRow } from "@/types/database";

/** Limite de provas carregadas de uma vez (paginação fica para quando for necessária). */
const LIST_LIMIT = 500;

/** Normaliza campos numéricos/JSON vindos do PostgREST. */
function normalize(row: CompetitionRow): CompetitionRow {
  return {
    ...row,
    distance_km: row.distance_km == null ? null : Number(row.distance_km),
    segments: Array.isArray(row.segments) ? row.segments : [],
  };
}

/**
 * Provas de um atleta, da mais recente para a mais antiga.
 * O cliente decide o que aparece: com a sessão do dono vêm todas; com o
 * cliente anônimo, só as públicas de perfis públicos (RLS).
 */
export async function listAthleteCompetitions(
  supabase: SupabaseClient,
  athleteId: string,
): Promise<CompetitionRow[]> {
  const { data } = await supabase
    .from("competitions")
    .select(COMPETITION_COLUMNS)
    .eq("athlete_id", athleteId)
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT)
    .returns<CompetitionRow[]>();
  return (data ?? []).map(normalize);
}

/** Uma prova de um atleta (null se não existir ou se a RLS não liberar). */
export async function getAthleteCompetition(
  supabase: SupabaseClient,
  athleteId: string,
  competitionId: string,
): Promise<CompetitionRow | null> {
  const { data } = await supabase
    .from("competitions")
    .select(COMPETITION_COLUMNS)
    .eq("id", competitionId)
    .eq("athlete_id", athleteId)
    .maybeSingle<CompetitionRow>();
  return data ? normalize(data) : null;
}

/** Provas do usuário logado (memorizado por requisição). */
export const getOwnCompetitions = cache(async (userId: string) => {
  const supabase = await createClient();
  return listAthleteCompetitions(supabase, userId);
});

/** Uma prova do usuário logado, para edição. */
export const getOwnCompetition = cache(async (userId: string, competitionId: string) => {
  const supabase = await createClient();
  return getAthleteCompetition(supabase, userId, competitionId);
});
