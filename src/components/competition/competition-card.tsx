import Link from "next/link";
import { ChevronRight, Lock, MapPin, Timer } from "lucide-react";
import type { ReactNode } from "react";
import { sportLabel } from "@/lib/constants/profile";
import { paceKind } from "@/lib/constants/competition";
import { eventDateParts, formatDistanceKm, formatDuration, formatPace } from "@/lib/format";
import type { CompetitionRow } from "@/types/database";
import { cn } from "@/lib/utils";
import { PodiumMark, ResultBadges } from "./result-badges";

type Props = {
  competition: CompetitionRow;
  /** Link do cartão (página da prova). */
  href?: string;
  /** Botões extras (editar/excluir no painel). */
  actions?: ReactNode;
  /** Mostra o selo "Privada" (somente para o dono). */
  showPrivacy?: boolean;
};

/** Cartão de uma prova: data, nome, modalidade, distância, tempo e colocações. */
export function CompetitionCard({ competition: c, href, actions, showPrivacy = false }: Props) {
  const date = eventDateParts(c.event_date);
  const location = [c.city, c.state].filter(Boolean).join(" · ");
  const distance = c.distance_label || formatDistanceKm(c.distance_km);
  const pace = formatPace(paceKind(c.sport), c.distance_km, c.finish_time_seconds);

  const body = (
    <div className="flex min-w-0 flex-1 gap-4">
      <div
        className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-navy-950 py-2 text-white"
        aria-hidden="true"
      >
        <span className="font-display text-2xl font-extrabold italic leading-none">{date.day}</span>
        <span className="mt-0.5 text-[11px] font-bold tracking-wider text-accent-400">{date.month}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-navy-400">{sportLabel(c.sport)}</span>
          <PodiumMark competition={c} />
          {showPrivacy && !c.is_public ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-navy-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-navy-600">
              <Lock className="size-3" aria-hidden="true" /> Privada
            </span>
          ) : null}
        </div>
        <h3 className="mt-1 truncate font-display text-xl font-extrabold uppercase italic leading-tight text-navy-950 sm:text-2xl">
          {c.name}
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-navy-500">
          <span className="sr-only">{`Data: ${c.event_date.split("-").reverse().join("/")}.`}</span>
          {distance ? <span className="font-semibold text-navy-800">{distance}</span> : null}
          {c.finish_time_seconds ? (
            <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-navy-800">
              <Timer className="size-3.5 text-accent-500" aria-hidden="true" />
              {formatDuration(c.finish_time_seconds)}
            </span>
          ) : null}
          {pace ? <span className="tabular-nums">{pace}</span> : null}
          {location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" />
              {location}
            </span>
          ) : null}
        </p>
        <ResultBadges competition={c} className="mt-2.5" />
      </div>
    </div>
  );

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-navy-100 bg-white p-4 transition-colors sm:flex-row sm:items-center sm:p-5",
        href && "hover:border-navy-200",
      )}
    >
      {href ? (
        <Link
          href={href}
          className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500"
        >
          {body}
          {!actions ? (
            <ChevronRight
              className="size-5 shrink-0 text-navy-300 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          ) : null}
        </Link>
      ) : (
        body
      )}
      {actions ? <div className="flex shrink-0 gap-2 sm:pl-2">{actions}</div> : null}
    </article>
  );
}
