import { groupByYear } from "@/lib/competition-stats";
import type { CompetitionRow } from "@/types/database";
import { CompetitionCard } from "./competition-card";

type Props = {
  competitions: CompetitionRow[];
  hrefFor: (competitionId: string) => string;
  showPrivacy?: boolean;
  renderActions?: (competition: CompetitionRow) => React.ReactNode;
};

/** Provas agrupadas por ano, da mais recente para a mais antiga. */
export function CompetitionTimeline({ competitions, hrefFor, showPrivacy, renderActions }: Props) {
  return (
    <div className="space-y-8">
      {groupByYear(competitions).map(({ year, items }) => (
        <section key={year} aria-labelledby={`ano-${year}`}>
          <h3
            id={`ano-${year}`}
            className="mb-3 flex items-baseline gap-3 font-display text-3xl font-extrabold italic leading-none text-navy-950"
          >
            {year}
            <span className="text-sm font-semibold not-italic text-navy-400">
              {items.length} {items.length === 1 ? "prova" : "provas"}
            </span>
          </h3>
          <ul className="space-y-3">
            {items.map((c) => (
              <li key={c.id}>
                <CompetitionCard
                  competition={c}
                  href={hrefFor(c.id)}
                  showPrivacy={showPrivacy}
                  actions={renderActions?.(c)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
