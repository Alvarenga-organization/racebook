import { formatHours, type WeekBucket } from "@/lib/training-stats";

/**
 * Volume semanal (horas de treino), uma série: barras na cor de destaque,
 * topo arredondado, base reta, dica ao passar o mouse/focar e tabela para leitores de tela.
 */
export function WeeklyVolumeChart({ weeks, caption }: { weeks: WeekBucket[]; caption: string }) {
  const max = Math.max(...weeks.map((w) => w.seconds), 1);
  const label = (start: string) => start.slice(8, 10) + "/" + start.slice(5, 7);

  return (
    <figure>
      <figcaption className="text-sm font-semibold text-navy-900">{caption}</figcaption>
      <div className="mt-4 flex h-36 items-end gap-0.5 border-b border-navy-100" aria-hidden="true">
        {weeks.map((w, i) => {
          const height = w.seconds > 0 ? Math.max(4, Math.round((w.seconds / max) * 100)) : 0;
          const isCurrent = i === weeks.length - 1;
          return (
            <div key={w.start} className="group relative flex h-full flex-1 flex-col items-center justify-end">
              {/* Dica (hover/foco): o alvo é a coluna inteira, maior que a barra. */}
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max rounded-lg bg-navy-950 px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block">
                <span className="block font-semibold">Semana de {label(w.start)}</span>
                {formatHours(w.seconds)} · {w.sessions} {w.sessions === 1 ? "treino" : "treinos"}
                {w.distanceKm > 0 ? ` · ${w.distanceKm.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km` : ""}
              </div>
              {isCurrent && w.seconds > 0 ? (
                <span className="mb-1 text-xs font-semibold tabular-nums text-navy-700">{formatHours(w.seconds)}</span>
              ) : null}
              <div
                className={isCurrent ? "w-full max-w-6 rounded-t bg-accent-500" : "w-full max-w-6 rounded-t bg-accent-300"}
                style={{ height: `${height}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-0.5 text-[11px] text-navy-400" aria-hidden="true">
        {weeks.map((w) => (
          <span key={w.start} className="flex-1 text-center tabular-nums">
            {label(w.start)}
          </span>
        ))}
      </div>
      {/* Tabela fora da tela (leitores de tela); o div garante largura de 1px no celular. */}
      <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Semana iniciada em</th>
            <th scope="col">Horas</th>
            <th scope="col">Treinos</th>
            <th scope="col">Distância (km)</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.start}>
              <td>{label(w.start)}</td>
              <td>{formatHours(w.seconds)}</td>
              <td>{w.sessions}</td>
              <td>{w.distanceKm.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
