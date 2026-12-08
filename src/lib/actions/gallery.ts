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
  isUploadPath,
  photoIdSchema,
  photoMetaSchema,
  prepareUploadSchema,
  type PhotoMetaValues,
} from "@/lib/validations/gallery";
import type { EditableProfile } from "@/types/database";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

/** Atualiza o painel e todas as páginas públicas do atleta. */
async function revalidateAthlete(supabase: ServerSupabase, userId: string) {
  revalidatePath("/painel", "layout");
  const { data: profile } = await supabase
    .from("profiles")
    .select("slug")
    .eq("id", userId)
    .maybeSingle<Pick<EditableProfile, "slug">>();
  if (profile?.slug) revalidatePath(`/atleta/${profile.slug}`, "layout");
}

/** Limpa arquivos abandonados da pasta da galeria (mais de 1 hora, fora de uso). */
async function cleanupGalleryFolder(supabase: ServerSupabase, userId: string) {
  const { data } = await supabase
    .from("competition_photos")
    .select("storage_path")
    .eq("athlete_id", userId)
    .returns<Array<{ storage_path: string }>>();
  if (!data) return;
  await cleanupOrphanFiles(
    supabase,
    `${userId}/gallery`,
    data.map((row) => row.storage_path),
  );
}

function insertErrorMessage(error: { code?: string; message?: string }): string {
  const message = error.message ?? "";
  if (message.includes("photo_limit")) return "Você atingiu o limite de 500 fotos. Exclua algumas para enviar novas.";
  if (message.includes("file_not_found")) return "Não encontramos o arquivo enviado. Tente novamente.";
  if (message.includes("invalid_")) return "Foto inválida. Envie uma imagem JPG, PNG ou WEBP de até 5 MB.";
  if (message.includes("não pertence")) return "A prova selecionada não foi encontrada.";
  return "Não foi possível salvar a foto. Tente novamente.";
}

// -----------------------------------------------------------------------------
// Link de upload (galeria e treinos)
// -----------------------------------------------------------------------------
export type PrepareUploadResult = { ok: true; path: string; token: string } | { ok: false; error: string };

export async function prepareMediaUploadAction(input: {
  folder: string;
  contentType: string;
  size: number;
}): Promise<PrepareUploadResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Sua sessão expirou. Entre novamente." };

  const parsed = prepareUploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Arquivo inválido." };

  const ext = PROFILE_IMAGE_TYPES[parsed.data.contentType as ProfileImageMime];
  const path = `${user.id}/${parsed.data.folder}/${randomUUID()}.${ext}`;

  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "Não foi possível iniciar o envio. Tente novamente." };
  return { ok: true, path: data.path, token: data.token };
}

// -----------------------------------------------------------------------------
// Registrar uma foto enviada na galeria
// -----------------------------------------------------------------------------
export type AddPhotoResult = { ok: true } | { ok: false; error: string };

export async function addGalleryPhotoAction(input: {
  path: string;
  kind: string;
  competitionId: string;
  isPublic: boolean;
}): Promise<AddPhotoResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Sua sessão expirou. Entre novamente." };

  const meta = photoMetaSchema.safeParse({
    kind: input?.kind,
    caption: "",
    competitionId: input?.competitionId ?? "",
    isPublic: Boolean(input?.isPublic),
  });
  if (!meta.success) return { ok: false, error: meta.error.issues[0]?.message ?? "Dados inválidos." };
  if (typeof input.path !== "string" || !isUploadPath(user.id, "gallery", input.path)) {
    return { ok: false, error: "Arquivo inválido." };
  }

  const supabase = await createClient();
  const storage = supabase.storage.from(MEDIA_BUCKET);

  const check = await verifyUploadedImage(supabase, input.path);
  if (!check.ok) {
    if (check.reason === "invalid") await storage.remove([input.path]);
    return { ok: false, error: check.error };
  }

  const { error } = await supabase.from("competition_photos").insert({
    athlete_id: user.id,
    storage_path: input.path,
    kind: meta.data.kind,
    competition_id: meta.data.competitionId,
    is_public: meta.data.isPublic,
  });
  if (error) {
    await storage.remove([input.path]);
    return { ok: false, error: insertErrorMessage(error) };
  }
  return { ok: true };
}

/** Chamada pelo navegador ao terminar um lote de envios. */
export async function finishGalleryUploadAction(): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const supabase = await createClient();
  await cleanupGalleryFolder(supabase, user.id);
  await revalidateAthlete(supabase, user.id);
}

// -----------------------------------------------------------------------------
// Editar dados da foto
// -----------------------------------------------------------------------------
export type PhotoFormState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof PhotoMetaValues, string[] | undefined>>;
  values?: PhotoMetaValues;
};

export async function updateGalleryPhotoAction(_prev: PhotoFormState, formData: FormData): Promise<PhotoFormState> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/galeria");

  const idParsed = photoIdSchema.safeParse(text(formData, "id"));
  if (!idParsed.success) return { error: "Foto não encontrada." };

  const values: PhotoMetaValues = {
    kind: text(formData, "kind"),
    caption: text(formData, "caption"),
    competitionId: text(formData, "competitionId"),
    isPublic: formData.get("isPublic") === "on",
  };
  const parsed = photoMetaSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Revise os campos destacados.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as PhotoFormState["fieldErrors"],
      values,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("competition_photos")
    .update({
      kind: parsed.data.kind,
      caption: parsed.data.caption,
      competition_id: parsed.data.competitionId,
      is_public: parsed.data.isPublic,
    })
    .eq("id", idParsed.data)
    .eq("athlete_id", user.id)
    .select("id");
  if (error) return { error: insertErrorMessage(error), values };
  if (!data || data.length === 0) return { error: "Foto não encontrada ou já excluída.", values };

  await revalidateAthlete(supabase, user.id);
  redirect("/painel/galeria?salvo=atualizada");
}

// -----------------------------------------------------------------------------
// Excluir
// -----------------------------------------------------------------------------
export async function deleteGalleryPhotoAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/painel/galeria");

  // Volta para a mesma lista (com ou sem filtro de prova).
  const back = text(formData, "back").startsWith("/painel/galeria") ? text(formData, "back") : "/painel/galeria";
  const join = back.includes("?") ? "&" : "?";

  const idParsed = photoIdSchema.safeParse(text(formData, "id"));
  if (!idParsed.success) redirect(`${back}${join}erro=exclusao`);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("competition_photos")
    .delete()
    .eq("id", idParsed.data)
    .eq("athlete_id", user.id)
    .select("storage_path")
    .returns<Array<{ storage_path: string }>>();
  if (error || !data || data.length === 0) redirect(`${back}${join}erro=exclusao`);

  await supabase.storage.from(MEDIA_BUCKET).remove([data[0].storage_path]);
  await revalidateAthlete(supabase, user.id);
  redirect(`${back}${join}salvo=excluida`);
}
