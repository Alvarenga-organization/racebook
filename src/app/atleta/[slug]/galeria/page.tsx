import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PhotoLightboxGrid } from "@/components/gallery/photo-lightbox-grid";
import { OwnerBar } from "@/components/profile/owner-bar";
import { PublicFooter, PublicHeader } from "@/components/profile/public-chrome";
import { getSessionUser } from "@/lib/auth";
import { PHOTO_KINDS, photoKindLabel } from "@/lib/constants/gallery";
import { SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from "@/lib/constants/profile";
import { toLightboxPhotos } from "@/lib/gallery-view";
import { getAthletePage, getOwnSlug } from "@/lib/profile";
import { cn } from "@/lib/utils";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ visitante?: string; tipo?: string }>;
};

const isValidSlugPath = (slug: string) =>
  slug.length >= SLUG_MIN && slug.length <= SLUG_MAX && SLUG_PATTERN.test(slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const normalized = slug.toLowerCase();
  const data = isValidSlugPath(normalized) ? await getAthletePage(normalized, false) : null;
  if (!data || data.photos.length === 0) return { title: "Galeria indisponível", robots: { index: false, follow: false } };
  const title = `Galeria de ${data.profile.display_name}`;
  const description = `${data.photos.length} fotos de medalhas, troféus, pódios e momentos de ${data.profile.display_name}.`;
  return {
    title,
    description,
    alternates: { canonical: `/atleta/${data.profile.slug}/galeria` },
    openGraph: { title: `${title} · Racebook`, description, url: `/atleta/${data.profile.slug}/galeria` },
  };
}

export default async function AthleteGalleryPage({ params, searchParams }: Props) {
  const [{ slug: rawSlug }, { visitante, tipo }] = await Promise.all([params, searchParams]);
  const slug = rawSlug.toLowerCase();
  if (!isValidSlugPath(slug)) notFound();
  if (slug !== rawSlug) permanentRedirect(`/atleta/${slug}/galeria`);

  const user = await getSessionUser();
  const isOwner = Boolean(user && (await getOwnSlug(user.id)) === slug);
  const visitorMode = isOwner && visitante === "1";
  const asOwner = isOwner && !visitorMode;

  const page = await getAthletePage(slug, asOwner);
  if (!page) notFound();
  const { profile, photos, competitions } = page;

  const suffix = visitorMode ? "visitante=1" : "";
  const withQuery = (path: string, extra?: string) => {
    const query = [suffix, extra].filter(Boolean).join("&");
    return query ? `${path}?${query}` : path;
  };
  const kinds = PHOTO_KINDS.filter((k) => photos.some((p) => p.kind === k.value));
  const activeKind = kinds.some((k) => k.value === tipo) ? tipo : null;
  const shown = activeKind ? photos.filter((p) => p.kind === activeKind) : photos;
  const lightbox = toLightboxPhotos(shown, competitions, (id) => withQuery(`/atleta/${profile.slug}/provas/${id}`));
  const showLoggedInChrome = Boolean(user) && !visitorMode;

  return (
    <div className="min-h-dvh bg-navy-50/40">
      {isOwner ? <OwnerBar slug={profile.slug} isPublic={profile.is_public} visitorMode={visitorMode} /> : null}
      <PublicHeader loggedIn={showLoggedInChrome} />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <Link
          href={withQuery(`/atleta/${profile.slug}`)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-500 hover:text-navy-950"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Perfil de {profile.display_name}
        </Link>
        <div>
          <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Galeria de conquistas</p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
            {profile.display_name}
          </h1>
        </div>

        {photos.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center text-navy-500">
            Nenhuma foto por aqui ainda.
          </p>
        ) : (
          <>
            {kinds.length > 1 ? (
              <nav aria-label="Filtrar por tipo" className="flex flex-wrap gap-2">
                {[{ value: null, label: `Todas (${photos.length})` }, ...kinds.map((k) => ({ value: k.value, label: photoKindLabel(k.value) }))].map(
                  (item) => {
                    const active = item.value === activeKind;
                    return (
                      <Link
                        key={item.label}
                        href={withQuery(`/atleta/${profile.slug}/galeria`, item.value ? `tipo=${item.value}` : undefined)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
                          active
                            ? "border-navy-900 bg-navy-900 text-white"
                            : "border-navy-100 bg-white text-navy-700 hover:border-navy-200",
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  },
                )}
              </nav>
            ) : null}
            <PhotoLightboxGrid photos={lightbox} athleteName={profile.display_name} />
          </>
        )}
      </main>
      <PublicFooter loggedIn={showLoggedInChrome} />
    </div>
  );
}
