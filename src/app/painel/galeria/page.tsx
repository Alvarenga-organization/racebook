import type { Metadata } from "next";
import Link from "next/link";
import { Images, Lock, PenLine, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { DeletePhotoButton } from "@/components/gallery/delete-photo-button";
import { GalleryUploader } from "@/components/gallery/gallery-uploader";
import { requireUser } from "@/lib/auth";
import { competitionOptions } from "@/lib/competition-options";
import { getOwnCompetitions } from "@/lib/competitions";
import { photoKindLabel } from "@/lib/constants/gallery";
import { getOwnPhotos } from "@/lib/gallery";
import { photoIdSchema } from "@/lib/validations/gallery";

export const metadata: Metadata = { title: "Galeria" };

type Props = { searchParams: Promise<{ prova?: string; salvo?: string; erro?: string }> };

const SAVED: Record<string, string> = {
  atualizada: "Foto atualizada.",
  excluida: "Foto excluída.",
};

export default async function GalleryPage({ searchParams }: Props) {
  const [{ prova, salvo, erro }, user] = await Promise.all([searchParams, requireUser("/painel/galeria")]);
  const [photos, competitions] = await Promise.all([getOwnPhotos(user.id), getOwnCompetitions(user.id)]);

  const byId = new Map(competitions.map((c) => [c.id, c]));
  const filter = prova && photoIdSchema.safeParse(prova).success && byId.has(prova) ? byId.get(prova)! : null;
  const shown = filter ? photos.filter((p) => p.competitionId === filter.id) : photos;
  const back = filter ? `/painel/galeria?prova=${filter.id}` : "/painel/galeria";

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Galeria de conquistas</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
          {filter ? "Fotos da prova" : "Minha galeria"}
        </h1>
        {filter ? (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-navy-500">
            {filter.name}
            <Link href="/painel/galeria" className="inline-flex items-center gap-1 font-semibold text-accent-600 hover:underline">
              <X className="size-3.5" aria-hidden="true" /> Ver todas
            </Link>
          </p>
        ) : (
          <p className="mt-2 text-sm text-navy-500">
            Medalhas, troféus, pódios, certificados e momentos marcantes. {photos.length} {photos.length === 1 ? "foto" : "fotos"}.
          </p>
        )}
      </div>

      <div aria-live="polite">
        {salvo && SAVED[salvo] ? <Alert tone="success">{SAVED[salvo]}</Alert> : null}
        {erro === "exclusao" ? <Alert tone="error">Não foi possível excluir a foto. Tente novamente.</Alert> : null}
      </div>

      <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
        <h2 className="mb-4 font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">
          Enviar fotos
        </h2>
        <GalleryUploader competitions={competitionOptions(competitions)} defaultCompetitionId={filter?.id} />
      </section>

      {shown.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-navy-200 bg-white px-5 py-12 text-center">
          <Images className="mx-auto size-8 text-accent-500" aria-hidden="true" />
          <p className="mx-auto mt-3 max-w-md text-navy-500">
            {filter ? "Nenhuma foto desta prova ainda." : "Sua galeria está vazia. Envie a primeira foto acima."}
          </p>
        </section>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((photo) => {
            const competition = photo.competitionId ? byId.get(photo.competitionId) : null;
            return (
              <li key={photo.id} className="overflow-hidden rounded-2xl border border-navy-100 bg-white">
                <div className="relative aspect-square bg-navy-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.url} alt={photo.caption ?? ""} loading="lazy" className="size-full object-cover" />
                  <span className="absolute top-2 left-2 rounded-full bg-navy-950/75 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                    {photoKindLabel(photo.kind)}
                  </span>
                  {!photo.isPublic ? (
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-navy-700">
                      <Lock className="size-3" aria-hidden="true" /> Privada
                    </span>
                  ) : null}
                </div>
                <div className="space-y-2 p-3">
                  <p className="line-clamp-2 min-h-10 text-sm text-navy-700">
                    {photo.caption || <span className="text-navy-300">Sem legenda</span>}
                  </p>
                  {competition ? <p className="truncate text-xs font-semibold text-navy-400">{competition.name}</p> : null}
                  <div className="flex items-center gap-1">
                    <ButtonLink href={`/painel/galeria/${photo.id}/editar`} variant="outline" size="sm" aria-label="Editar foto">
                      <PenLine className="size-4" aria-hidden="true" />
                      Editar
                    </ButtonLink>
                    <DeletePhotoButton id={photo.id} back={back} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
