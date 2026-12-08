import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PhotoEditForm } from "@/components/gallery/photo-edit-form";
import { requireUser } from "@/lib/auth";
import { competitionOptions } from "@/lib/competition-options";
import { getOwnCompetitions } from "@/lib/competitions";
import { getOwnPhotos } from "@/lib/gallery";
import { photoIdSchema } from "@/lib/validations/gallery";

export const metadata: Metadata = { title: "Editar foto" };

type Props = { params: Promise<{ id: string }> };

export default async function EditPhotoPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/painel/galeria/${encodeURIComponent(id)}/editar`);
  if (!photoIdSchema.safeParse(id).success) notFound();

  const [photos, competitions] = await Promise.all([getOwnPhotos(user.id), getOwnCompetitions(user.id)]);
  const photo = photos.find((p) => p.id === id);
  if (!photo) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Galeria</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
          Editar foto
        </h1>
      </div>
      <div className="grid gap-6 rounded-2xl border border-navy-100 bg-white p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-xl bg-navy-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt={photo.caption ?? ""} className="size-full max-h-[32rem] object-contain" />
        </div>
        <PhotoEditForm
          id={photo.id}
          competitions={competitionOptions(competitions)}
          initial={{
            kind: photo.kind,
            caption: photo.caption ?? "",
            competitionId: photo.competitionId ?? "",
            isPublic: photo.isPublic,
          }}
        />
      </div>
    </div>
  );
}
