"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { MEDIA_BUCKET } from "@/lib/media";
import {
  competitionIdSchema,
  competitionSchema,
  toCompetitionColumns,
  type CompetitionFormValues,
} from "@/lib/validations/competition";
import { equipmentIdsSchema } from "@/lib/validations/equipment";
import type { EditableProfile } from "@/types/database";

export type CompetitionFormState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof CompetitionFormValues, string[] | undefined>>;
  values?: CompetitionFormValues;
};

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

function readValues(formData: FormData): CompetitionFormValues {
  return {
    name: text(formData, "name"),
    sport: text(formData, "sport"),
    eventDate: text(formData, "eventDate"),
    city: text(formData, "city"),
    state: text(formData, "state"),
    organizer: text(formData, "organizer"),
    distanceLabel: text(formData, "distanceLabel"),
    distanceKm: text(formData, "distanceKm"),
    finishTime: text(formData, "finishTime"),
    overallPosition: text(formData, "overallPosition"),
    overallTotal: text(formData, "overallTotal"),
    categoryName: text(formData, "categoryName"),
    categoryPosition: text(formData, "categoryPosition"),
    categoryTotal: text(formData, "categoryTotal"),
    award: text(formData, "award"),
    notes: text(formData, "notes"),
    segments: text(formData, "segments"),
    isPublic: formData.get("isPublic") === "on",
    equipmentIds: formData.getAll("equipmentIds").filter((v): v is string => typeof v === "string"),
  };
}

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

/** Atualiza painel, lista de provas e página pública do atleta. */
async function revalidateCompetitions(supabase: ServerSupabase, userId: string, _competitionId?: string) {
  revalidatePath("/painel", "layout");
  const { data: profile } = await supabase
    .from("profiles")
    .select("slug")
    .eq("id", userId)
    .maybeSingle<Pick<EditableProfile, "slug">>();
  if (profile?.slug) {
    // "layout": perfil, páginas das provas e galeria do atleta.
    revalidatePath(`/atleta/${profile.slug}`, "layout");
  }
}

/** Traduz erros do banco (restrições) em mensagens para o atleta. */
function databaseErrorMessage(error: { code?: string; message?: string }): string {
  if (error.code === "23514") return "Alguns dados não foram aceitos. Revise os campos e tente novamente.";
  if (error.code === "42501") return "Você não tem permissão para alterar esta prova.";
  return "Não foi possível salvar a prova. Tente novamente.";
}

function parse(formData: FormData) {
  const values = readValues(formData);
  const parsed = competitionSchema.safeParse(values);
  const equipment = equipmentIdsSchema.safeParse(values.equipmentIds);
  return { values, parsed, equipment };
}

function invalidState(
  values: CompetitionFormValues,
  error: z.ZodError | null,
  equipmentError: z.ZodError | null,
): CompetitionFormState {
  const fieldErrors = (error ? z.flattenError(error).fieldErrors : {}) as NonNullable<CompetitionFormState["fieldErrors"]>;
  if (equipmentError) fieldErrors.equipmentIds = [equipmentError.issues[0]?.message ?? "Equipamentos inválidos."];
  return { error: "Revise os campos destacados.", fieldErrors, values };
}

/**
 * Grava a lista de equipamentos da prova (função transacional no banco).
 * Devolve false se falhar; a prova em si já foi salva.
 */
async function saveEquipment(supabase: ServerSupabase, competitionId: string, ids: string[]): Promise<boolean> {
  const { error } = await supabase.rpc("set_competition_equipment", {
    p_competition_id: competitionId,
    p_equipment_ids: ids,
  });
  return !error;
}

// -----------------------------------------------------------------------------
// Criar
// -----------------------------------------------------------------------------
export async function createCompetitionAction(
  _prev: CompetitionFormState,
  formData: FormData,
): Promise<CompetitionFormState> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/provas/nova");

  const { values, parsed, equipment } = parse(formData);
  if (!parsed.success || !equipment.success) {
    return invalidState(values, parsed.error ?? null, equipment.error ?? null);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("competitions")
    .insert({ athlete_id: user.id, ...toCompetitionColumns(parsed.data) })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) return { error: databaseErrorMessage(error ?? {}), values };

  const equipmentSaved = await saveEquipment(supabase, data.id, equipment.data);

  await revalidateCompetitions(supabase, user.id, data.id);
  redirect(`/painel/provas?salvo=criada${equipmentSaved ? "" : "&aviso=equipamentos"}`);
}

// -----------------------------------------------------------------------------
// Editar
// -----------------------------------------------------------------------------
export async function updateCompetitionAction(
  _prev: CompetitionFormState,
  formData: FormData,
): Promise<CompetitionFormState> {
  const idParsed = competitionIdSchema.safeParse(text(formData, "id"));
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/provas");
  if (!idParsed.success) return { error: "Prova não encontrada." };
  const id = idParsed.data;

  const { values, parsed, equipment } = parse(formData);
  if (!parsed.success || !equipment.success) {
    return invalidState(values, parsed.error ?? null, equipment.error ?? null);
  }

  const supabase = await createClient();
  // .eq("athlete_id") é redundante com a RLS, mas deixa a intenção explícita.
  const { data, error } = await supabase
    .from("competitions")
    .update(toCompetitionColumns(parsed.data))
    .eq("id", id)
    .eq("athlete_id", user.id)
    .select("id");

  if (error) return { error: databaseErrorMessage(error), values };
  if (!data || data.length === 0) return { error: "Prova não encontrada ou já excluída.", values };

  const equipmentSaved = await saveEquipment(supabase, id, equipment.data);

  await revalidateCompetitions(supabase, user.id, id);
  redirect(`/painel/provas?salvo=atualizada${equipmentSaved ? "" : "&aviso=equipamentos"}`);
}

// -----------------------------------------------------------------------------
// Excluir
// -----------------------------------------------------------------------------
export async function deleteCompetitionAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/provas");

  const idParsed = competitionIdSchema.safeParse(text(formData, "id"));
  if (!idParsed.success) redirect("/painel/provas?erro=exclusao");

  const supabase = await createClient();
  // Fotos da prova: as linhas somem em cascata; os arquivos são apagados abaixo.
  const { data: photos } = await supabase
    .from("competition_photos")
    .select("storage_path")
    .eq("competition_id", idParsed.data)
    .eq("athlete_id", user.id)
    .returns<Array<{ storage_path: string }>>();

  const { data, error } = await supabase
    .from("competitions")
    .delete()
    .eq("id", idParsed.data)
    .eq("athlete_id", user.id)
    .select("id");

  if (error || !data || data.length === 0) redirect("/painel/provas?erro=exclusao");

  if (photos?.length) {
    await supabase.storage.from(MEDIA_BUCKET).remove(photos.map((p) => p.storage_path));
  }
  await revalidateCompetitions(supabase, user.id, idParsed.data);
  redirect("/painel/provas?salvo=excluida");
}
