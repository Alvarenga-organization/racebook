import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MEDIA_BUCKET } from "@/lib/media";
import { PROFILE_IMAGE_MAX_BYTES, PROFILE_IMAGE_TYPES } from "@/lib/constants/profile";
import { SIGNATURE_BYTES, detectImageMime, expectedMimeFromPath, selectOrphanFiles } from "@/lib/image-validation";

/** Lê os primeiros bytes do arquivo enviado para conferir a assinatura real. */
export async function readFileSignature(supabase: SupabaseClient, path: string): Promise<Uint8Array | null> {
  const { data } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, 60);
  if (!data?.signedUrl) return null;
  // Interrompe a conexão assim que os bytes necessários chegam (ou após 10 s),
  // mesmo que o servidor ignore o cabeçalho Range e envie o arquivo inteiro.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(data.signedUrl, {
      headers: { Range: `bytes=0-${SIGNATURE_BYTES - 1}` },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok || !response.body) return null;
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (total < SIGNATURE_BYTES) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.length;
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return bytes.slice(0, SIGNATURE_BYTES);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}

export type UploadCheck =
  | { ok: true }
  /** invalid = arquivo recusado (deve ser apagado); retry = falha temporária. */
  | { ok: false; reason: "missing" | "invalid" | "retry"; error: string };

export const INVALID_IMAGE_MESSAGE = "Arquivo inválido. Envie uma imagem JPG, PNG ou WEBP de até 5 MB.";

/**
 * Confere um arquivo recém-enviado ao Storage: existência, Content-Type,
 * tamanho, extensão do caminho e assinatura real (magic bytes).
 */
export async function verifyUploadedImage(supabase: SupabaseClient, path: string): Promise<UploadCheck> {
  const storage = supabase.storage.from(MEDIA_BUCKET);

  const { data: info, error: infoError } = await storage.info(path);
  if (infoError || !info) {
    return { ok: false, reason: "missing", error: "Não encontramos o arquivo enviado. Tente novamente." };
  }

  const contentType = (info.contentType ?? info.metadata?.mimetype ?? "") as string;
  const size = Number(info.size ?? info.metadata?.size ?? 0);
  if (!(contentType in PROFILE_IMAGE_TYPES) || size <= 0 || size > PROFILE_IMAGE_MAX_BYTES) {
    return { ok: false, reason: "invalid", error: INVALID_IMAGE_MESSAGE };
  }
  if (expectedMimeFromPath(path) !== contentType) {
    return { ok: false, reason: "invalid", error: INVALID_IMAGE_MESSAGE };
  }

  const signature = await readFileSignature(supabase, path);
  if (!signature) return { ok: false, reason: "retry", error: "Não foi possível verificar a imagem. Tente novamente." };
  if (detectImageMime(signature) !== contentType) {
    return { ok: false, reason: "invalid", error: INVALID_IMAGE_MESSAGE };
  }
  return { ok: true };
}

/**
 * Remove arquivos órfãos de uma pasta (uploads abandonados), preservando os
 * caminhos em uso e arquivos com menos de 1 hora.
 */
export async function cleanupOrphanFiles(
  supabase: SupabaseClient,
  folder: string,
  keep: Array<string | null | undefined>,
) {
  const storage = supabase.storage.from(MEDIA_BUCKET);
  const { data: files, error } = await storage.list(folder, {
    limit: 100,
    sortBy: { column: "created_at", order: "asc" },
  });
  if (error || !files) return;
  const orphans = selectOrphanFiles(folder, files, keep, Date.now());
  if (orphans.length) await storage.remove(orphans);
}
