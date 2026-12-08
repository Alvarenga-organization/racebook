import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { signMediaPaths } from "@/lib/media";
import { EQUIPMENT_CATEGORY_VALUES } from "@/lib/constants/equipment";
import { EQUIPMENT_COLUMNS, type CompetitionEquipmentLink, type EquipmentRow } from "@/types/database";

/** Equipamento pronto para exibir: link assinado da foto e nº de provas em que foi usado. */
export type EquipmentView = EquipmentRow & { photoUrl: string | null; usageCount: number };

const categoryOrder = (c: string) => {
  const index = (EQUIPMENT_CATEGORY_VALUES as readonly string[]).indexOf(c);
  return index === -1 ? 99 : index;
};

/** Em uso primeiro, depois por categoria e nome. */
export function sortEquipment<T extends Pick<EquipmentRow, "retired" | "category" | "name">>(list: T[]): T[] {
  return [...list].sort(
    (a, b) =>
      Number(a.retired) - Number(b.retired) ||
      categoryOrder(a.category) - categoryOrder(b.category) ||
      a.name.localeCompare(b.name, "pt-BR"),
  );
}

/** Equipamentos de um atleta (visíveis para quem consulta, pela RLS). */
export async function listAthleteEquipment(supabase: SupabaseClient, athleteId: string): Promise<EquipmentRow[]> {
  const { data } = await supabase
    .from("equipment")
    .select(EQUIPMENT_COLUMNS)
    .eq("athlete_id", athleteId)
    .limit(300)
    .returns<EquipmentRow[]>();
  return sortEquipment(data ?? []);
}

/** Vínculos prova ↔ equipamento visíveis (a RLS só libera os de provas visíveis). */
export async function listEquipmentLinks(
  supabase: SupabaseClient,
  equipmentIds: string[],
): Promise<CompetitionEquipmentLink[]> {
  if (equipmentIds.length === 0) return [];
  const { data } = await supabase
    .from("competition_equipment")
    .select("competition_id, equipment_id")
    .in("equipment_id", equipmentIds)
    .returns<CompetitionEquipmentLink[]>();
  return data ?? [];
}

/** Equipamentos + fotos assinadas + vínculos, com o cliente de quem está vendo. */
export async function loadEquipmentViews(supabase: SupabaseClient, athleteId: string) {
  const equipment = await listAthleteEquipment(supabase, athleteId);
  const [links, urls] = await Promise.all([
    listEquipmentLinks(
      supabase,
      equipment.map((e) => e.id),
    ),
    signMediaPaths(
      supabase,
      equipment.map((e) => e.photo_path),
    ),
  ]);
  const usage = new Map<string, number>();
  for (const link of links) usage.set(link.equipment_id, (usage.get(link.equipment_id) ?? 0) + 1);
  const views: EquipmentView[] = equipment.map((e) => ({
    ...e,
    photoUrl: e.photo_path ? (urls[e.photo_path] ?? null) : null,
    usageCount: usage.get(e.id) ?? 0,
  }));
  return { equipment: views, links };
}

/** Equipamentos do usuário logado (memorizado por requisição). */
export const getOwnEquipment = cache(async (userId: string) => {
  const supabase = await createClient();
  return loadEquipmentViews(supabase, userId);
});

/** IDs dos equipamentos vinculados a uma prova do usuário logado. */
export async function getOwnCompetitionEquipmentIds(competitionId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("competition_equipment")
    .select("equipment_id")
    .eq("competition_id", competitionId)
    .returns<Array<{ equipment_id: string }>>();
  return (data ?? []).map((row) => row.equipment_id);
}
