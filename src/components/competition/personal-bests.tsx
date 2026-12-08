import Link from "next/link";
import { Zap } from "lucide-react";
import type { PersonalBest } from "@/lib/competition-stats";
import { sportLabel } from "@/lib/constants/profile";
import { formatDistanceKm, formatDuration, formatEventDate } from "@/lib/format";

type Props = {
  bests: PersonalBest[];
  /** Monta o link da prova onde a marca foi feita. */
  hrefFor: (competitionId: string) => string;
};

/** Melhor tempo por modalidade e distância, calculado a partir das provas visíveis. */
export function PersonalBests({ bests, hrefFor }: Props) {
  if (bests.length === 0) return null;
  return (
    <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-7">
      <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">
        <Zap className="size-5 text-accent-500" aria-hidden="true" />
        Melhores marcas
      </h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {bests.map((best) => (
          <li key={`${best.sport}-${best.distanceKm}`} className="min-w-0">
            <Link
              href={hrefFor(best.competitionId)}
              className="block h-full rounded-xl bg-navy-950 p-4 text-white transition-colors hover:bg-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            >
              <span className="block text-xs font-bold uppercase tracking-wider text-accent-400">
                {sportLabel(best.sport)} · {best.label || formatDistanceKm(best.distanceKm)}
              </span>
              <span className="mt-2 block font-display text-3xl font-extrabold italic leading-none tabular-nums">
                {formatDuration(best.seconds)}
              </span>
              <span className="mt-2 block truncate text-xs text-navy-200">
                {best.competitionName} · {formatEventDate(best.eventDate)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
