import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, Building2, CalendarDays, Gauge, Lock, MapPin, PenLine, Route, Timer, Trophy, Users } from "lucide-react";
import { OwnerBar } from "@/components/profile/owner-bar";
import { PublicFooter, PublicHeader } from "@/components/profile/public-chrome";
import { ShareProfileButton } from "@/components/profile/share-profile-button";
import { PodiumMark } from "@/components/competition/result-badges";
import { EquipmentCard } from "@/components/equipment/equipment-card";
import { PhotoLightboxGrid } from "@/components/gallery/photo-lightbox-grid";
import { toLightboxPhotos } from "@/lib/gallery-view";
import { ButtonLink } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth";
import { getAthleteCompetition } from "@/lib/competitions";
import { disciplineLabel, disciplineUnit, paceKind } from "@/lib/constants/competition";
import { SLUG_MAX, SLUG_MIN, SLUG_PATTERN, sportLabel } from "@/lib/constants/profile";
import { getSiteUrl } from "@/lib/env";
import {
  formatDistanceKm,
  formatDuration,
  formatEventDate,
  formatPace,
  formatSegmentDistance,
  ordinal,
} from "@/lib/format";
import { getAthletePage, getOwnSlug } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { competitionIdSchema } from "@/lib/validations/competition";
import type { CompetitionRow } from "@/types/database";

type Props = {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ visitante?: string }>;
};

const isValidSlugPath = (slug: string) =>
  slug.length >= SLUG_MIN && slug.length <= SLUG_MAX && SLUG_PATTERN.test(slug);

/** Prova vista por um visitante (cliente anônimo): base dos metadados. */
async function getPublicCompetition(slug: string, id: string) {
  if (!isValidSlugPath(slug) || !competitionIdSchema.safeParse(id).success) return null;
  const data = await getAthletePage(slug, false);
  const competition = data?.competitions.find((c) => c.id === id);
  return data && competition ? { profile: data.profile, competition } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const data = await getPublicCompetition(slug.toLowerCase(), id);
  if (!data) return { title: "Prova indisponível", robots: { index: false, follow: false } };

  const { profile, competition: c } = data;
  const parts = [
    sportLabel(c.sport),
    c.distance_label || formatDistanceKm(c.distance_km),
    c.finish_time_seconds ? `Tempo ${formatDuration(c.finish_time_seconds)}` : null,
    c.overall_position ? `${ordinal(c.overall_position)} geral` : null,
    c.category_position ? `${ordinal(c.category_position)} ${c.category_name ?? "categoria"}` : null,
    formatEventDate(c.event_date),
  ].filter(Boolean);
  const title = `${c.name} · ${profile.display_name}`;
  const description = parts.join(" · ");
  const url = `/atleta/${profile.slug}/provas/${c.id}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title: `${title} · Racebook`, description, url },
    twitter: { card: "summary", title: `${title} · Racebook`, description },
  };
}

export default async function CompetitionPage({ params, searchParams }: Props) {
  const [{ slug: rawSlug, id }, { visitante }] = await Promise.all([params, searchParams]);
  const slug = rawSlug.toLowerCase();

  if (!isValidSlugPath(slug) || !competitionIdSchema.safeParse(id).success) notFound();
  if (slug !== rawSlug) permanentRedirect(`/atleta/${slug}/provas/${id}`);

  const user = await getSessionUser();
  const isOwner = Boolean(user && (await getOwnSlug(user.id)) === slug);
  const visitorMode = isOwner && visitante === "1";
  const asOwner = isOwner && !visitorMode;

  // Mesmo critério da página do perfil: dono vê tudo; os demais, o que a RLS libera ao visitante.
  const page = await getAthletePage(slug, asOwner);
  if (!page) notFound();

  const competition = asOwner
    ? await getAthleteCompetition(await createClient(), page.profile.id, id)
    : (page.competitions.find((c) => c.id === id) ?? null);
  // Prova inexistente, de outro atleta ou privada: mesma resposta.
  if (!competition) notFound();

  const { profile } = page;
  const c = competition;
  const usedIds = new Set(page.equipmentLinks.filter((l) => l.competition_id === c.id).map((l) => l.equipment_id));
  const usedEquipment = page.equipment.filter((e) => usedIds.has(e.id));
  // Sem link da prova dentro da própria prova.
  const competitionPhotos = toLightboxPhotos(
    page.photos.filter((p) => p.competitionId === c.id),
    [],
    () => "",
  );
  const showLoggedInChrome = Boolean(user) && !visitorMode;
  const profileHref = `/atleta/${profile.slug}${visitorMode ? "?visitante=1" : ""}`;
  const shareUrl = `${getSiteUrl()}/atleta/${profile.slug}/provas/${c.id}`;
  const location = [c.city, c.state].filter(Boolean).join(" · ");
  const pace = formatPace(paceKind(c.sport), c.distance_km, c.finish_time_seconds);

  return (
    <div className="min-h-dvh bg-navy-50/40">
      {isOwner ? <OwnerBar slug={profile.slug} isPublic={profile.is_public} visitorMode={visitorMode} /> : null}
      <PublicHeader loggedIn={showLoggedInChrome} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <Link
          href={profileHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-500 hover:text-navy-950"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Perfil de {profile.display_name}
        </Link>

        <section className="relative overflow-hidden rounded-3xl bg-navy-950 px-6 py-8 text-white sm:px-10 sm:py-10">
          <div className="bg-speed-stripes absolute inset-0" aria-hidden="true" />
          <div className="absolute -top-24 -right-24 size-72 rounded-full bg-accent-500/25 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-400">
                {sportLabel(c.sport)}
              </span>
              <PodiumMark competition={c} tone="dark" />
              {asOwner && !c.is_public ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider">
                  <Lock className="size-3" aria-hidden="true" /> Privada: só você vê
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 font-display text-4xl font-extrabold uppercase italic leading-[0.95] sm:text-6xl">{c.name}</h1>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-navy-100">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4 text-accent-400" aria-hidden="true" />
                {formatEventDate(c.event_date, "long")}
              </span>
              {location ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 text-accent-400" aria-hidden="true" />
                  {location}
                </span>
              ) : null}
              {c.organizer ? (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="size-4 text-accent-400" aria-hidden="true" />
                  {c.organizer}
                </span>
              ) : null}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {asOwner ? (
                <ButtonLink href={`/painel/provas/${c.id}/editar`} variant="light" size="sm">
                  <PenLine className="size-4" aria-hidden="true" />
                  Editar prova
                </ButtonLink>
              ) : null}
              {profile.is_public && c.is_public ? <ShareProfileButton url={shareUrl} title={c.name} variant="light" /> : null}
            </div>
          </div>
        </section>

        <ResultGrid
          items={[
            { label: "Tempo final", value: formatDuration(c.finish_time_seconds), icon: Timer },
            {
              label: "Distância",
              value: formatDistanceKm(c.distance_km) || c.distance_label || "",
              detail: c.distance_km != null && c.distance_label ? c.distance_label : undefined,
              icon: Route,
            },
            { label: "Ritmo", value: pace, icon: Gauge },
            {
              label: "Geral",
              value: c.overall_position ? ordinal(c.overall_position) : "",
              detail: c.overall_total ? `de ${c.overall_total}` : undefined,
              icon: Users,
            },
            {
              label: "Categoria",
              value: c.category_position ? ordinal(c.category_position) : "",
              detail: [c.category_total ? `de ${c.category_total}` : null, c.category_name].filter(Boolean).join(" · ") || undefined,
              icon: Trophy,
            },
          ]}
        />

        {c.award ? (
          <section className="flex items-center gap-4 rounded-2xl border border-accent-200 bg-accent-50 p-5">
            <Trophy className="size-8 shrink-0 text-accent-500" aria-hidden="true" />
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-accent-700">Premiação</h2>
              <p className="mt-0.5 text-lg font-semibold text-navy-950">{c.award}</p>
            </div>
          </section>
        ) : null}

        {competitionPhotos.length > 0 ? (
          <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">Fotos</h2>
              {asOwner ? (
                <ButtonLink href={`/painel/galeria?prova=${c.id}`} variant="outline" size="sm">
                  Gerenciar fotos
                </ButtonLink>
              ) : null}
            </div>
            <PhotoLightboxGrid photos={competitionPhotos} athleteName={profile.display_name} />
          </section>
        ) : asOwner ? (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-navy-200 bg-white p-5">
            <p className="text-sm text-navy-500">Nenhuma foto desta prova. Visitantes não veem este aviso.</p>
            <ButtonLink href={`/painel/galeria?prova=${c.id}`} size="sm">
              Enviar fotos da prova
            </ButtonLink>
          </section>
        ) : null}

        <Segments competition={c} />

        {usedEquipment.length > 0 ? (
          <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
            <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">
              Equipamentos usados
            </h2>
            <ul className="mt-5 grid gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {usedEquipment.map((e) => (
                <li key={e.id}>
                  <EquipmentCard equipment={e} showUsage={false} compact />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {c.notes ? (
          <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
            <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">
              Como foi a prova
            </h2>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-navy-700">{c.notes}</p>
          </section>
        ) : null}
      </main>

      <PublicFooter loggedIn={showLoggedInChrome} />
    </div>
  );
}

type ResultItem = { label: string; value: string; detail?: string; icon: typeof Timer };

function ResultGrid({ items }: { items: ResultItem[] }) {
  const filled = items.filter((item) => item.value);
  if (filled.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
      {filled.map(({ label, value, detail, icon: Icon }) => (
        <div key={label} className="rounded-2xl border border-navy-100 bg-white p-4 sm:p-5">
          <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-400">
            <Icon className="size-4 shrink-0 text-accent-500" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </dt>
          <dd className="mt-2 font-display text-3xl font-extrabold italic leading-none tabular-nums text-navy-950 sm:text-4xl">
            {value}
            {detail ? (
              <span className="mt-1.5 block text-sm font-semibold not-italic leading-snug text-navy-400">{detail}</span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Segments({ competition }: { competition: CompetitionRow }) {
  if (competition.segments.length === 0) return null;
  return (
    <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
      <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">Parciais</h2>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <thead>
            <tr className="border-b border-navy-100 text-xs font-bold uppercase tracking-wider text-navy-400">
              <th scope="col" className="py-2 pr-4">Segmento</th>
              <th scope="col" className="py-2 pr-4">Distância</th>
              <th scope="col" className="py-2 pr-4">Tempo</th>
              <th scope="col" className="py-2">Ritmo</th>
            </tr>
          </thead>
          <tbody>
            {competition.segments.map((s, index) => {
              const unit = disciplineUnit(s.discipline);
              const km = s.distance_m ? s.distance_m / 1000 : null;
              return (
                <tr key={index} className="border-b border-navy-50 last:border-0">
                  <th scope="row" className="py-3 pr-4 font-semibold text-navy-950">
                    {disciplineLabel(s.discipline)}
                  </th>
                  <td className="py-3 pr-4 tabular-nums text-navy-700">{formatSegmentDistance(s.distance_m, unit) || "—"}</td>
                  <td className="py-3 pr-4 font-semibold tabular-nums text-navy-950">
                    {formatDuration(s.time_seconds) || "—"}
                  </td>
                  <td className="py-3 tabular-nums text-navy-500">
                    {formatPace(paceKind(s.discipline), km, s.time_seconds) || "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
