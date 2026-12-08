import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export const MEDIA_BUCKET = "media";
/** Validade dos links assinados das imagens (segundos). */
const SIGNED_URL_TTL = 60 * 60;

/**
 * Gera links temporários para arquivos do bucket privado.
 * O Storage só assina o que a RLS permite a este cliente:
 * arquivos do próprio usuário ou vinculados a perfis públicos.
 */
export async function signMediaPaths(
  supabase: SupabaseClient,
  paths: Array<string | null | undefined>,
): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter((p): p is string => Boolean(p))));
  if (unique.length === 0) return {};
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(unique, SIGNED_URL_TTL);
  if (error || !data) return {};
  const result: Record<string, string> = {};
  for (const item of data) {
    if (item.path && item.signedUrl && !item.error) result[item.path] = item.signedUrl;
  }
  return result;
}
