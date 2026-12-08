import { photoKindLabel } from "@/lib/constants/gallery";
import type { LightboxPhoto } from "@/components/gallery/photo-lightbox-grid";
import type { PhotoView } from "@/lib/gallery";
import type { CompetitionRow } from "@/types/database";

/** Converte fotos para a grade pública, com o link da prova vinculada (se visível). */
export function toLightboxPhotos(
  photos: PhotoView[],
  competitions: Pick<CompetitionRow, "id" | "name">[],
  competitionHref: (id: string) => string,
): LightboxPhoto[] {
  const names = new Map(competitions.map((c) => [c.id, c.name]));
  return photos.map((p) => ({
    id: p.id,
    url: p.url,
    kindLabel: photoKindLabel(p.kind),
    caption: p.caption,
    competition:
      p.competitionId && names.has(p.competitionId)
        ? { name: names.get(p.competitionId)!, href: competitionHref(p.competitionId) }
        : null,
  }));
}
