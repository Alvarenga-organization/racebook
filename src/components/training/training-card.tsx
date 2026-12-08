import Link from "next/link";
import { Camera, Gauge, Lock, Route, Timer } from "lucide-react";
import type { ReactNode } from "react";
import { trainingPaceKind, trainingSportLabel } from "@/lib/constants/training";
import { eventDateParts, formatDistanceKm, formatDuration, formatPace } from "@/lib/format";
import type { TrainingView } from "@/lib/trainings";
import { cn } from "@/lib/utils";

type Props = {
  training: TrainingView;
  href?: string;
  actions?: ReactNode;
  showPrivacy?: boolean;
  /** Mostra as anotações e as miniaturas das fotos (perfil público). */
  expanded?: boolean;
};

export function TrainingCard({ training: t, href, actions, showPrivacy = false, expanded = false }: Props) {
  const date = eventDateParts(t.training_date);
  const pace = formatPace(trainingPaceKind(t.sport), t.distance_km, t.duration_seconds);
  const title = t.title || trainingSportLabel(t.sport);

  const body = (
    <div className="flex min-w-0 flex-1 gap-4">
      <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-navy-50 py-2" aria-hidden="true">
        <span className="font-display text-xl font-extrabold italic leading-none text-navy-950">{date.day}</span>
        <span className="mt-0.5 text-[10px] font-bold tracking-wider text-accent-600">{date.month}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-navy-400">{trainingSportLabel(t.sport)}</span>
          {showPrivacy && !t.is_public ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-navy-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-navy-600">
              <Lock className="size-3" aria-hidden="true" /> Privado
            </span>
          ) : null}
          {!expanded && t.photos.length > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy-400">
              <Camera className="size-3.5" aria-hidden="true" /> {t.photos.length}
            </span>
          ) : null}
        </div>
        <h3 className="mt-0.5 truncate text-base font-bold text-navy-950">{title}</h3>
        <p className="sr-only">{`Data: ${t.training_date.split("-").reverse().join("/")}.`}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-navy-600">
          {t.distance_km ? (
            <span className="inline-flex items-center gap-1 font-semibold">
              <Route className="size-3.5 text-accent-500" aria-hidden="true" /> {formatDistanceKm(t.distance_km)}
            </span>
          ) : null}
          {t.duration_seconds ? (
            <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
              <Timer className="size-3.5 text-accent-500" aria-hidden="true" /> {formatDuration(t.duration_seconds)}
            </span>
          ) : null}
          {pace ? <span className="tabular-nums text-navy-500">{pace}</span> : null}
          {t.perceived_effort ? (
            <span className="inline-flex items-center gap-1 text-navy-500">
              <Gauge className="size-3.5" aria-hidden="true" /> Esforço {t.perceived_effort}/10
            </span>
          ) : null}
        </p>
        {expanded && t.notes ? <p className="mt-2 whitespace-pre-line text-sm text-navy-600">{t.notes}</p> : null}
        {expanded && t.photos.length > 0 ? (
          <ul className="mt-3 flex gap-2 overflow-x-auto">
            {t.photos.map((p) => (
              <li key={p.id} className="size-20 shrink-0 overflow-hidden rounded-lg bg-navy-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.caption ?? `Foto do treino ${title}`} loading="lazy" className="size-full object-cover" />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-navy-100 bg-white p-4 sm:flex-row sm:items-center",
        href && "transition-colors hover:border-navy-200",
      )}
    >
      {href ? (
        <Link
          href={href}
          className="flex min-w-0 flex-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500"
        >
          {body}
        </Link>
      ) : (
        body
      )}
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
    </article>
  );
}
