import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowRight, Dumbbell, Flag, Images, Lock, Package, PenLine, Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { OwnerBar } from "@/components/profile/owner-bar";
import { ProfileHero } from "@/components/profile/profile-hero";
import { ProfileStatsGrid } from "@/components/profile/profile-stats";
import { ProfileUnavailable } from "@/components/profile/profile-unavailable";
import { PublicFooter, PublicHeader } from "@/components/profile/public-chrome";
import { CompetitionTimeline } from "@/components/competition/competition-timeline";
import { PersonalBests } from "@/components/competition/personal-bests";
import { EquipmentCard } from "@/components/equipment/equipment-card";
import { PhotoLightboxGrid } from "@/components/gallery/photo-lightbox-grid";
import { PROFILE_GALLERY_PREVIEW } from "@/lib/constants/gallery";
import { toLightboxPhotos } from "@/lib/gallery-view";
import { TrainingCard } from "@/components/training/training-card";
import { WeeklyVolumeChart } from "@/components/training/weekly-volume-chart";
import { todayInBrazil } from "@/lib/format";
import { weeklyBuckets } from "@/lib/training-stats";
import { computePersonalBests } from "@/lib/competition-stats";
import { ShareProfileButton } from "@/components/profile/share-profile-button";
import { getSessionUser } from "@/lib/auth";
import { getSiteUrl } from "@/lib/env";
import { getAthletePage, getOwnSlug } from "@/lib/profile";
import { sportLabel } from "@/lib/constants/profile";
import { SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from "@/lib/constants/profile";

/** Só o formato (palavras reservadas bloqueiam a edição, não a visualização). */
const isValidSlugPath = (slug: string) =>
  slug.length >= SLUG_MIN && slug.length <= SLUG_MAX && SLUG_PATTERN.test(slug);

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ visitante?: string }>;
};

/** Metadados SEMPRE a partir da visão pública: nada privado vai para buscadores/redes sociais. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const normalized = slug.toLowerCase();
  const data = isValidSlugPath(normalized) ? await getAthletePage(normalized, false) : null;

  if (!data) {
    return { title: "Perfil indisponível", robots: { index: false, follow: false } };
  }

  const { profile } = data;
  const location = [profile.city, profile.state].filter(Boolean).join(", ");
  const sports = profile.sports.map(sportLabel).join(", ");
  const description =
    profile.bio?.slice(0, 160) ||
    [sports && `Atleta de ${sports}`, location].filter(Boolean).join(" · ") ||
    `Portfólio esportivo de ${profile.display_name} no Racebook.`;

  return {
    title: profile.display_name,
    description,
    alternates: { canonical: `/atleta/${profile.slug}` },
    openGraph: {
      type: "profile",
      title: `${profile.display_name} · Racebook`,
      description,
      url: `/atleta/${profile.slug}`,
    },
    twitter: { card: "summary", title: `${profile.display_name} · Racebook`, description },
  };
}

export default async function AthletePage({ params, searchParams }: Props) {
  const [{ slug: rawSlug }, { visitante }] = await Promise.all([params, searchParams]);
  const slug = rawSlug.toLowerCase();

  if (!isValidSlugPath(slug)) notFound();
  if (slug !== rawSlug) permanentRedirect(`/atleta/${slug}`);

  const user = await getSessionUser();
  const isOwner = Boolean(user && (await getOwnSlug(user.id)) === slug);
  const visitorMode = isOwner && visitante === "1";

  // Dono: sessão dele (vê tudo). Qualquer outra pessoa — ou o dono no modo
  // visitante — usa o papel anônimo, então a RLS decide o que aparece.
  const data = await getAthletePage(slug, isOwner && !visitorMode);

  if (!data) {
    if (!visitorMode) notFound();
    // O dono pediu para ver como visitante, mas o perfil está privado.
    return (
      <div className="min-h-dvh bg-navy-50/40">
        <OwnerBar slug={slug} isPublic={false} visitorMode />
        <PublicHeader loggedIn={false} />
        <ProfileUnavailable />
        <div className="mx-auto -mt-10 max-w-md px-5 pb-16">
          <div className="rounded-2xl border border-accent-200 bg-accent-50 p-5 text-sm text-navy-800">
            <p className="flex items-center gap-2 font-semibold text-navy-950">
              <Lock className="size-4 text-accent-600" aria-hidden="true" /> Seu perfil está privado
            </p>
            <p className="mt-1">
              Visitantes veem a mensagem acima. Para que todos vejam seu perfil, ative a opção “Perfil público”.
            </p>
            <ButtonLink href="/painel/perfil" size="sm" className="mt-4">
              Alterar privacidade
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  const { profile, stats, avatarUrl, coverUrl, competitions, equipment, photos, trainings } = data;
  // Na página pública, o dono também vê só os treinos públicos (é a vitrine).
  const publicTrainings = trainings.filter((t) => t.is_public);
  const bests = computePersonalBests(competitions);
  // No modo visitante, os links das provas mantêm o modo ativo.
  const competitionHref = (id: string) => `/atleta/${profile.slug}/provas/${id}${visitorMode ? "?visitante=1" : ""}`;
  const galleryPreview = toLightboxPhotos(photos.slice(0, PROFILE_GALLERY_PREVIEW), competitions, competitionHref);
  const shareUrl = `${getSiteUrl()}/atleta/${profile.slug}`;
  const showOwnerTools = isOwner && !visitorMode;
  // No modo visitante, topo e rodapé são os de uma pessoa não logada.
  const showLoggedInChrome = Boolean(user) && !visitorMode;

  return (
    <div className="min-h-dvh bg-navy-50/40">
      {isOwner ? <OwnerBar slug={profile.slug} isPublic={profile.is_public} visitorMode={visitorMode} /> : null}
      <PublicHeader loggedIn={showLoggedInChrome} />

      <main className="pb-16">
        <ProfileHero
          profile={profile}
          avatarUrl={avatarUrl}
          coverUrl={coverUrl}
          actions={profile.is_public ? <ShareProfileButton url={shareUrl} title={profile.display_name} /> : null}
        />

        <div className="mx-auto mt-8 max-w-5xl space-y-6 px-4 sm:px-6">
          <ProfileStatsGrid stats={stats} />

          {profile.bio ? (
            <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
              <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">Sobre</h2>
              <p className="mt-4 whitespace-pre-line leading-relaxed text-navy-700">{profile.bio}</p>
            </section>
          ) : showOwnerTools ? (
            <section className="rounded-2xl border border-dashed border-navy-200 bg-white p-5 text-center sm:p-7">
              <p className="text-navy-500">Você ainda não escreveu sua biografia. Visitantes não veem esta seção.</p>
              <ButtonLink href="/painel/perfil" variant="outline" size="sm" className="mt-4">
                <PenLine className="size-4" aria-hidden="true" />
                Escrever biografia
              </ButtonLink>
            </section>
          ) : null}

          <PersonalBests bests={bests} hrefFor={competitionHref} />

          {photos.length > 0 ? (
            <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">
                  Galeria de conquistas
                </h2>
                <div className="flex flex-wrap gap-2">
                  {showOwnerTools ? (
                    <ButtonLink href="/painel/galeria" variant="outline" size="sm">
                      <Images className="size-4" aria-hidden="true" />
                      Gerenciar
                    </ButtonLink>
                  ) : null}
                  {photos.length > PROFILE_GALLERY_PREVIEW ? (
                    <ButtonLink
                      href={`/atleta/${profile.slug}/galeria${visitorMode ? "?visitante=1" : ""}`}
                      variant="ghost"
                      size="sm"
                    >
                      Ver todas ({photos.length})
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </ButtonLink>
                  ) : null}
                </div>
              </div>
              <PhotoLightboxGrid photos={galleryPreview} athleteName={profile.display_name} />
            </section>
          ) : showOwnerTools ? (
            <section className="rounded-2xl border border-dashed border-navy-200 bg-white p-5 text-center sm:p-7">
              <Images className="mx-auto size-6 text-accent-500" aria-hidden="true" />
              <p className="mt-2 text-navy-500">
                Sua galeria de conquistas está vazia. Visitantes não veem esta seção enquanto ela estiver vazia.
              </p>
              <ButtonLink href="/painel/galeria" size="sm" className="mt-4">
                <Plus className="size-4" aria-hidden="true" />
                Enviar fotos
              </ButtonLink>
            </section>
          ) : null}

          {competitions.length > 0 ? (
            <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">
                  Provas e resultados
                </h2>
                {showOwnerTools ? (
                  <ButtonLink href="/painel/provas/nova" variant="outline" size="sm">
                    <Plus className="size-4" aria-hidden="true" />
                    Nova prova
                  </ButtonLink>
                ) : null}
              </div>
              <CompetitionTimeline competitions={competitions} hrefFor={competitionHref} showPrivacy={showOwnerTools} />
            </section>
          ) : showOwnerTools ? (
            <section className="rounded-2xl border border-dashed border-navy-200 bg-white p-5 text-center sm:p-7">
              <Flag className="mx-auto size-6 text-accent-500" aria-hidden="true" />
              <p className="mt-2 text-navy-500">
                Você ainda não cadastrou provas. Visitantes não veem esta seção enquanto ela estiver vazia.
              </p>
              <ButtonLink href="/painel/provas/nova" size="sm" className="mt-4">
                <Plus className="size-4" aria-hidden="true" />
                Cadastrar prova
              </ButtonLink>
            </section>
          ) : null}

          {publicTrainings.length > 0 ? (
            <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">Treinos</h2>
                {showOwnerTools ? (
                  <ButtonLink href="/painel/treinos" variant="outline" size="sm">
                    <Dumbbell className="size-4" aria-hidden="true" />
                    Gerenciar
                  </ButtonLink>
                ) : null}
              </div>
              <WeeklyVolumeChart
                weeks={weeklyBuckets(publicTrainings, todayInBrazil(), 8)}
                caption="Horas de treino por semana (treinos públicos, últimas 8)"
              />
              <h3 className="mt-8 mb-3 text-sm font-bold uppercase tracking-wider text-navy-400">Treinos recentes</h3>
              <ul className="space-y-2">
                {publicTrainings.slice(0, 5).map((t) => (
                  <li key={t.id}>
                    <TrainingCard training={t} expanded />
                  </li>
                ))}
              </ul>
            </section>
          ) : showOwnerTools ? (
            <section className="rounded-2xl border border-dashed border-navy-200 bg-white p-5 text-center sm:p-7">
              <Dumbbell className="mx-auto size-6 text-accent-500" aria-hidden="true" />
              <p className="mt-2 text-navy-500">
                {trainings.length > 0
                  ? "Seus treinos são privados. Marque algum como público para mostrá-lo aqui."
                  : "Você ainda não registrou treinos. Eles são privados por padrão."}
              </p>
              <ButtonLink href="/painel/treinos" size="sm" className="mt-4">
                {trainings.length > 0 ? "Ver meus treinos" : "Registrar treino"}
              </ButtonLink>
            </section>
          ) : null}

          {equipment.length > 0 ? (
            <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">
                  Equipamentos
                </h2>
                {showOwnerTools ? (
                  <ButtonLink href="/painel/equipamentos" variant="outline" size="sm">
                    <Package className="size-4" aria-hidden="true" />
                    Gerenciar
                  </ButtonLink>
                ) : null}
              </div>
              <ul className="grid gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
                {equipment.map((e) => (
                  <li key={e.id}>
                    <EquipmentCard equipment={e} />
                  </li>
                ))}
              </ul>
            </section>
          ) : showOwnerTools ? (
            <section className="rounded-2xl border border-dashed border-navy-200 bg-white p-5 text-center sm:p-7">
              <Package className="mx-auto size-6 text-accent-500" aria-hidden="true" />
              <p className="mt-2 text-navy-500">
                Você ainda não cadastrou equipamentos. Visitantes não veem esta seção enquanto ela estiver vazia.
              </p>
              <ButtonLink href="/painel/equipamentos/novo" size="sm" className="mt-4">
                <Plus className="size-4" aria-hidden="true" />
                Cadastrar equipamento
              </ButtonLink>
            </section>
          ) : null}
        </div>
      </main>

      <PublicFooter loggedIn={showLoggedInChrome} />
    </div>
  );
}
