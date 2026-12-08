"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { MEDIA_BUCKET } from "@/lib/media";
import { cleanupOrphanFiles, verifyUploadedImage } from "@/lib/media-server";
import { PROFILE_IMAGE_TYPES, type ProfileImageMime } from "@/lib/constants/profile";
import {
  equipmentIdSchema,
  equipmentSchema,
  isEquipmentPhotoPath,
  prepareEquipmentPhotoSchema,
  type EquipmentFormValues,
  type EquipmentInput,
} from "@/lib/validations/equipment";
import type { EditableProfile } from "@/types/database";

export type EquipmentFormState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof EquipmentFormValues | "photo", string[] | undefined>>;
  values?: EquipmentFormValues;
};

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

function readValues(formData: FormData): EquipmentFormValues {
  return {
    name: text(formData, "name"),
    category: text(formData, "category"),
    brand: text(formData, "brand"),
    model: text(formData, "model"),
    description: text(formData, "description"),
    retired: formData.get("retired") === "on",
    photoPath: text(formData, "photoPath"),
    removePhoto: text(formData, "removePhoto") === "1",
  };
}

const equipmentFolder = (userId: string) => `${userId}/equipment`;

/** Atualiza o painel e todas as páginas públicas do atleta (perfil e provas). */
async function revalidateEquipment(supabase: ServerSupabase, userId: string) {
  revalidatePath("/painel", "layout");
  const { data: profile } = await supabase
    .from("profiles")
    .select("slug")
    .eq("id", userId)
    .maybeSingle<Pick<EditableProfile, "slug">>();
  if (profile?.slug) revalidatePath(`/atleta/${profile.slug}`, "layout");
}

/** Apaga arquivos de equipamento que não estão mais em uso (mais de 1 hora). */
async function cleanupEquipmentFolder(supabase: ServerSupabase, userId: string) {
  const { data } = await supabase
    .from("equipment")
    .select("photo_path")
    .eq("athlete_id", userId)
    .returns<Array<{ photo_path: string | null }>>();
  // Sem a lista do que está em uso, não apaga nada.
  if (!data) return;
  await cleanupOrphanFiles(
    supabase,
    equipmentFolder(userId),
    data.map((row) => row.photo_path),
  );
}

function databaseErrorMessage(error: { code?: string; message?: string }): string {
  const message = error.message ?? "";
  if (message.includes("file_not_found")) return "Não encontramos a foto enviada. Envie-a novamente.";
  if (message.includes("invalid_file") || message.includes("invalid_path")) {
    return "Foto inválida. Envie uma imagem JPG, PNG ou WEBP de até 5 MB.";
  }
  if (error.code === "23514") return "Alguns dados não foram aceitos. Revise os campos e tente novamente.";
  return "Não foi possível salvar o equipamento. Tente novamente.";
}

/**
 * Confere a foto recém-enviada (se houver). Devolve o caminho validado,
 * null (sem foto nova) ou um estado de erro para o formulário.
 */
async function checkNewPhoto(
  supabase: ServerSupabase,
  userId: string,
  input: EquipmentInput,
  values: EquipmentFormValues,
): Promise<{ path: string | null } | { state: EquipmentFormState }> {
  if (!input.photoPath) return { path: null };
  const invalidState = (message: string): { state: EquipmentFormState } => ({
    state: {
      error: "Revise os campos destacados.",
      fieldErrors: { photo: [message] },
      values: { ...values, photoPath: "" },
    },
  });
  if (!isEquipmentPhotoPath(userId, input.photoPath)) return invalidState("Foto inválida. Envie novamente.");

  const check = await verifyUploadedImage(supabase, input.photoPath);
  if (!check.ok) {
    if (check.reason === "invalid") await supabase.storage.from(MEDIA_BUCKET).remove([input.photoPath]);
    return invalidState(check.error);
  }
  return { path: input.photoPath };
}

function columns(input: EquipmentInput) {
  return {
    name: input.name,
    category: input.category,
    brand: input.brand,
    model: input.model,
    description: input.description,
    retired: input.retired,
  };
}

function invalid(values: EquipmentFormValues, error: z.ZodError): EquipmentFormState {
  return {
    error: "Revise os campos destacados.",
    fieldErrors: z.flattenError(error).fieldErrors as EquipmentFormState["fieldErrors"],
    values,
  };
}

// -----------------------------------------------------------------------------
// Foto: link de upload para um caminho escolhido pelo servidor
// -----------------------------------------------------------------------------
export type PrepareResult = { ok: true; path: string; token: string } | { ok: false; error: string };

export async function prepareEquipmentPhotoAction(input: { contentType: string; size: number }): Promise<PrepareResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Sua sessão expirou. Entre novamente." };

  const parsed = prepareEquipmentPhotoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Arquivo inválido." };

  const ext = PROFILE_IMAGE_TYPES[parsed.data.contentType as ProfileImageMime];
  const path = `${equipmentFolder(user.id)}/${randomUUID()}.${ext}`;

  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "Não foi possível iniciar o envio. Tente novamente." };
  return { ok: true, path: data.path, token: data.token };
}

// -----------------------------------------------------------------------------
// Criar
// -----------------------------------------------------------------------------
export async function createEquipmentAction(
  _prev: EquipmentFormState,
  formData: FormData,
): Promise<EquipmentFormState> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/equipamentos/novo");

  const values = readValues(formData);
  const parsed = equipmentSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);

  const supabase = await createClient();
  const photo = await checkNewPhoto(supabase, user.id, parsed.data, values);
  if ("state" in photo) return photo.state;

  const { error } = await supabase
    .from("equipment")
    .insert({ athlete_id: user.id, ...columns(parsed.data), photo_path: photo.path });
  if (error) return { error: databaseErrorMessage(error), values };

  await cleanupEquipmentFolder(supabase, user.id);
  await revalidateEquipment(supabase, user.id);
  redirect("/painel/equipamentos?salvo=criado");
}

// -----------------------------------------------------------------------------
// Editar
// -----------------------------------------------------------------------------
export async function updateEquipmentAction(
  _prev: EquipmentFormState,
  formData: FormData,
): Promise<EquipmentFormState> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/equipamentos");

  const idParsed = equipmentIdSchema.safeParse(text(formData, "id"));
  if (!idParsed.success) return { error: "Equipamento não encontrado." };
  const id = idParsed.data;

  const values = readValues(formData);
  const parsed = equipmentSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("equipment")
    .select("photo_path")
    .eq("id", id)
    .eq("athlete_id", user.id)
    .maybeSingle<{ photo_path: string | null }>();
  if (!current) return { error: "Equipamento não encontrado ou já excluído.", values };

  const photo = await checkNewPhoto(supabase, user.id, parsed.data, values);
  if ("state" in photo) return photo.state;

  // Foto nova substitui; "remover" limpa; caso contrário, mantém a atual.
  const nextPhoto = photo.path ?? (parsed.data.removePhoto ? null : current.photo_path);

  const { data, error } = await supabase
    .from("equipment")
    .update({ ...columns(parsed.data), photo_path: nextPhoto })
    .eq("id", id)
    .eq("athlete_id", user.id)
    .select("id");
  if (error) return { error: databaseErrorMessage(error), values };
  if (!data || data.length === 0) return { error: "Equipamento não encontrado ou já excluído.", values };

  // Apaga a foto anterior quando ela foi trocada ou removida.
  if (current.photo_path && current.photo_path !== nextPhoto) {
    await supabase.storage.from(MEDIA_BUCKET).remove([current.photo_path]);
  }
  await cleanupEquipmentFolder(supabase, user.id);
  await revalidateEquipment(supabase, user.id);
  redirect("/painel/equipamentos?salvo=atualizado");
}

// -----------------------------------------------------------------------------
// Excluir (os vínculos com provas são apagados em cascata)
// -----------------------------------------------------------------------------
export async function deleteEquipmentAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/equipamentos");

  const idParsed = equipmentIdSchema.safeParse(text(formData, "id"));
  if (!idParsed.success) redirect("/painel/equipamentos?erro=exclusao");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment")
    .delete()
    .eq("id", idParsed.data)
    .eq("athlete_id", user.id)
    .select("photo_path")
    .returns<Array<{ photo_path: string | null }>>();
  if (error || !data || data.length === 0) redirect("/painel/equipamentos?erro=exclusao");

  const photo = data[0]?.photo_path;
  if (photo) await supabase.storage.from(MEDIA_BUCKET).remove([photo]);

  await revalidateEquipment(supabase, user.id);
  redirect("/painel/equipamentos?salvo=excluido");
}
