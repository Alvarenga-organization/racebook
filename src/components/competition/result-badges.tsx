import { Award, Medal, Trophy } from "lucide-react";
import { isPodium, isWin } from "@/lib/competition-stats";
import { ordinal } from "@/lib/format";
import type { CompetitionRow } from "@/types/database";
import { cn } from "@/lib/utils";

type Props = {
  competition: Pick<
    CompetitionRow,
    "overall_position" | "overall_total" | "category_name" | "category_position" | "category_total" | "award"
  >;
  className?: string;
  showAward?: boolean;
};

/** Colocações (geral e categoria) e premiação em forma de etiquetas. */
export function ResultBadges({ competition: c, className, showAward = true }: Props) {
  const items: Array<{ key: string; text: string; highlight: boolean; icon: typeof Medal }> = [];

  if (c.overall_position) {
    items.push({
      key: "overall",
      text: `${ordinal(c.overall_position)} geral${c.overall_total ? ` de ${c.overall_total}` : ""}`,
      highlight: c.overall_position <= 3,
      icon: c.overall_position === 1 ? Trophy : Medal,
    });
  }
  if (c.category_position) {
    items.push({
      key: "category",
      text: `${ordinal(c.category_position)} ${c.category_name ?? "categoria"}${c.category_total ? ` de ${c.category_total}` : ""}`,
      highlight: c.category_position <= 3,
      icon: c.category_position === 1 ? Trophy : Medal,
    });
  }
  if (showAward && c.award) {
    items.push({ key: "award", text: c.award, highlight: false, icon: Award });
  }
  if (items.length === 0) return null;

  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map(({ key, text, highlight, icon: Icon }) => (
        <li
          key={key}
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
            highlight ? "bg-accent-500 text-white" : "bg-navy-50 text-navy-700",
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
          {text}
        </li>
      ))}
    </ul>
  );
}

/** Ícone de destaque para provas com vitória ou pódio. */
export function PodiumMark({
  competition,
  tone = "light",
}: {
  competition: Pick<CompetitionRow, "overall_position" | "category_position">;
  /** "dark" para fundos escuros. */
  tone?: "light" | "dark";
}) {
  const color = tone === "dark" ? "text-accent-300" : "text-accent-600";
  if (isWin(competition)) {
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider", color)}>
        <Trophy className="size-3.5" aria-hidden="true" /> Vitória
      </span>
    );
  }
  if (isPodium(competition)) {
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider", color)}>
        <Medal className="size-3.5" aria-hidden="true" /> Pódio
      </span>
    );
  }
  return null;
}
