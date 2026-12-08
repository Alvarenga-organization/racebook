import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { signMediaPaths } from "@/lib/media";
import { GALLERY_PHOTO_COLUMNS, type GalleryPhotoRow } from "@/types/database";

/** Foto pronta para exibir (link assinado). Fotos sem link (erro ao assinar) são descartadas. */
export type PhotoView = {
  id: string;
  url: string;
  kind: string;
  caption: string | null;
  competitionId: string | null;
  isPublic: boolean;
  createdAt: string;
};

/** Fotos visíveis para quem consulta (a RLS decide), mais recentes primeiro. */
export async function listAthletePhotos(supabase: SupabaseClient, athleteId: string): Promise<PhotoView[]> {
  const { data } = await supabase
    .from("competition_photos")
    .select(GALLERY_PHOTO_COLUMNS)
    .eq("athlete_id", athleteId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(500)
    .returns<GalleryPhotoRow[]>();
  const rows = data ?? [];
  const urls = await signMediaPaths(
    supabase,
    rows.map((r) => r.storage_path),
  );
  return rows
    .filter((r) => urls[r.storage_path])
    .map((r) => ({
      id: r.id,
      url: urls[r.storage_path],
      kind: r.kind,
      caption: r.caption,
      competitionId: r.competition_id,
      isPublic: r.is_public,
      createdAt: r.created_at,
    }));
}

/** Fotos do usuário logado (memorizado por requisição). */
export const getOwnPhotos = cache(async (userId: string) => {
  const supabase = await createClient();
  return listAthletePhotos(supabase, userId);
});
