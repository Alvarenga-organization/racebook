import { Activity, CalendarRange, Route, Timer } from "lucide-react";
import { formatHours, type Totals } from "@/lib/training-stats";

/** Quatro números de resumo (stat tiles). */
export function TrainingSummary({ week, month }: { week: Totals; month: Totals }) {
  const km = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
  const items = [
    { label: "Treinos na semana", value: String(week.sessions), icon: Activity },
    { label: "Tempo na semana", value: formatHours(week.seconds), icon: Timer },
    { label: "Distância na semana", value: km(week.distanceKm), icon: Route },
    { label: "Treinos em 30 dias", value: String(month.sessions), icon: CalendarRange },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ label, value, icon: Icon }) => (
        <div key={label} className="rounded-2xl border border-navy-100 bg-white p-4">
          <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-400">
            <Icon className="size-4 shrink-0 text-accent-500" aria-hidden="true" />
            {label}
          </dt>
          <dd className="mt-2 font-display text-3xl font-extrabold italic leading-none tabular-nums text-navy-950">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
