"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { MEDIA_BUCKET } from "@/lib/media";
import { cleanupOrphanFiles, verifyUploadedImage } from "@/lib/media-server";
import { isUploadPath } from "@/lib/validations/gallery";
import {
  toTrainingColumns,
  trainingIdSchema,
  trainingSchema,
  type TrainingFormValues,
} from "@/lib/validations/training";
import type { EditableProfile } from "@/types/database";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

export type TrainingFormState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof TrainingFormValues, string[] | undefined>>;
  values?: TrainingFormValues;
};

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

function readValues(formData: FormData): TrainingFormValues {
  return {
    sport: text(formData, "sport"),
    trainingDate: text(formData, "trainingDate"),
    title: text(formData, "title"),
    distanceKm: text(formData, "distanceKm"),
    duration: text(formData, "duration"),
    effort: text(formData, "effort"),
    notes: text(formData, "notes"),
    isPublic: formData.get("isPublic") === "on",
  };
}

async function revalidateAthlete(supabase: ServerSupabase, userId: string) {
  revalidatePath("/painel", "layout");
  const { data: profile } = await supabase
    .from("profiles")
    .select("slug")
    .eq("id", userId)
    .maybeSingle<Pick<EditableProfile, "slug">>();
  if (profile?.slug) revalidatePath(`/atleta/${profile.slug}`, "layout");
}

function invalid(values: TrainingFormValues, error: z.ZodError): TrainingFormState {
  return {
    error: "Revise os campos destacados.",
    fieldErrors: z.flattenError(error).fieldErrors as TrainingFormState["fieldErrors"],
    values,
  };
}

const dbError = (error: { code?: string }) =>
  error.code === "23514"
    ? "Alguns dados não foram aceitos. Revise os campos e tente novamente."
    : "Não foi possível salvar o treino. Tente novamente.";

// -----------------------------------------------------------------------------
// Criar: depois de salvar, abre a edição (onde dá para enviar fotos)
// -----------------------------------------------------------------------------
export async function createTrainingAction(_prev: TrainingFormState, formData: FormData): Promise<TrainingFormState> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/treinos/novo");

  const values = readValues(formData);
  const parsed = trainingSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trainings")
    .insert({ athlete_id: user.id, ...toTrainingColumns(parsed.data) })
    .select("id")
    .single<{ id: string }>();
  if (error || !data) return { error: dbError(error ?? {}), values };

  await revalidateAthlete(supabase, user.id);
  redirect(`/painel/treinos/${data.id}/editar?salvo=criado`);
}

// -----------------------------------------------------------------------------
// Editar
// -----------------------------------------------------------------------------
export async function updateTrainingAction(_prev: TrainingFormState, formData: FormData): Promise<TrainingFormState> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/treinos");

  const idParsed = trainingIdSchema.safeParse(text(formData, "id"));
  if (!idParsed.success) return { error: "Treino não encontrado." };

  const values = readValues(formData);
  const parsed = trainingSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trainings")
    .update(toTrainingColumns(parsed.data))
    .eq("id", idParsed.data)
    .eq("athlete_id", user.id)
    .select("id");
  if (error) return { error: dbError(error), values };
  if (!data || data.length === 0) return { error: "Treino não encontrado ou já excluído.", values };

  await revalidateAthlete(supabase, user.id);
  redirect("/painel/treinos?salvo=atualizado");
}

// -----------------------------------------------------------------------------
// Excluir (fotos: linhas em cascata, arquivos apagados aqui)
// -----------------------------------------------------------------------------
export async function deleteTrainingAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/treinos");

  const idParsed = trainingIdSchema.safeParse(text(formData, "id"));
  if (!idParsed.success) redirect("/painel/treinos?erro=exclusao");

  const supabase = await createClient();
  const { data: photos } = await supabase
    .from("training_photos")
    .select("storage_path")
    .eq("training_id", idParsed.data)
    .returns<Array<{ storage_path: string }>>();

  const { data, error } = await supabase
    .from("trainings")
    .delete()
    .eq("id", idParsed.data)
    .eq("athlete_id", user.id)
    .select("id");
  if (error || !data || data.length === 0) redirect("/painel/treinos?erro=exclusao");

  if (photos?.length) await supabase.storage.from(MEDIA_BUCKET).remove(photos.map((p) => p.storage_path));
  await revalidateAthlete(supabase, user.id);
  redirect("/painel/treinos?salvo=excluido");
}

// -----------------------------------------------------------------------------
// Fotos do treino
// -----------------------------------------------------------------------------
export type TrainingPhotoResult = { ok: true } | { ok: false; error: string };

export async function addTrainingPhotoAction(trainingId: string, path: string): Promise<TrainingPhotoResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Sua sessão expirou. Entre novamente." };
  if (!trainingIdSchema.safeParse(trainingId).success) return { ok: false, error: "Treino inválido." };
  if (typeof path !== "string" || !isUploadPath(user.id, "training", path)) return { ok: false, error: "Arquivo inválido." };

  const supabase = await createClient();
  const storage = supabase.storage.from(MEDIA_BUCKET);
  const check = await verifyUploadedImage(supabase, path);
  if (!check.ok) {
    if (check.reason === "invalid") await storage.remove([path]);
    return { ok: false, error: check.error };
  }

  const { error } = await supabase
    .from("training_photos")
    .insert({ athlete_id: user.id, training_id: trainingId, storage_path: path });
  if (error) {
    await storage.remove([path]);
    if (error.message?.includes("photo_limit")) return { ok: false, error: "Cada treino pode ter no máximo 6 fotos." };
    if (error.message?.includes("não pertence")) return { ok: false, error: "Treino não encontrado." };
    return { ok: false, error: "Não foi possível salvar a foto. Tente novamente." };
  }
  return { ok: true };
}

export async function finishTrainingPhotosAction(): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const supabase = await createClient();
  const { data } = await supabase
    .from("training_photos")
    .select("storage_path")
    .eq("athlete_id", user.id)
    .returns<Array<{ storage_path: string }>>();
  if (data) {
    await cleanupOrphanFiles(
      supabase,
      `${user.id}/training`,
      data.map((r) => r.storage_path),
    );
  }
  await revalidateAthlete(supabase, user.id);
}

export async function deleteTrainingPhotoAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/treinos");

  const trainingId = trainingIdSchema.safeParse(text(formData, "trainingId"));
  const photoId = z.uuid().safeParse(text(formData, "photoId"));
  if (!trainingId.success || !photoId.success) redirect("/painel/treinos?erro=exclusao");
  const back = `/painel/treinos/${trainingId.data}/editar`;

  const supabase = await createClient();
  const { data } = await supabase
    .from("training_photos")
    .delete()
    .eq("id", photoId.data)
    .eq("training_id", trainingId.data)
    .eq("athlete_id", user.id)
    .select("storage_path")
    .returns<Array<{ storage_path: string }>>();
  if (!data || data.length === 0) redirect(`${back}?erro=foto`);

  await supabase.storage.from(MEDIA_BUCKET).remove([data[0].storage_path]);
  await revalidateAthlete(supabase, user.id);
  redirect(`${back}?salvo=foto-excluida`);
}
