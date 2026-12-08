import type { Metadata } from "next";
import { Dumbbell, PenLine, Plus } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { DeleteTrainingButton } from "@/components/training/delete-training-button";
import { TrainingCard } from "@/components/training/training-card";
import { TrainingSummary } from "@/components/training/training-summary";
import { WeeklyVolumeChart } from "@/components/training/weekly-volume-chart";
import { requireUser } from "@/lib/auth";
import { trainingSportLabel } from "@/lib/constants/training";
import { todayInBrazil } from "@/lib/format";
import { groupByMonth, lastDays, monthLabel, totals, weeklyBuckets, weekStart } from "@/lib/training-stats";
import { getOwnTrainings } from "@/lib/trainings";

export const metadata: Metadata = { title: "Meus treinos" };

type Props = { searchParams: Promise<{ salvo?: string; erro?: string }> };

const SAVED: Record<string, string> = {
  atualizado: "Treino atualizado.",
  excluido: "Treino excluído.",
};

export default async function TrainingsPage({ searchParams }: Props) {
  const [{ salvo, erro }, user] = await Promise.all([searchParams, requireUser("/painel/treinos")]);
  const trainings = await getOwnTrainings(user.id);
  const today = todayInBrazil();
  const thisWeek = trainings.filter((t) => t.training_date >= weekStart(today) && t.training_date <= today);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Treinos</p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
            Meus treinos
          </h1>
          <p className="mt-2 text-sm text-navy-500">Privados por padrão: só aparecem no perfil os que você marcar como públicos.</p>
        </div>
        <ButtonLink href="/painel/treinos/novo" className="shrink-0">
          <Plus className="size-4" aria-hidden="true" />
          Novo treino
        </ButtonLink>
      </div>

      <div aria-live="polite">
        {salvo && SAVED[salvo] ? <Alert tone="success">{SAVED[salvo]}</Alert> : null}
        {erro === "exclusao" ? <Alert tone="error">Não foi possível excluir o treino. Tente novamente.</Alert> : null}
      </div>

      {trainings.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-navy-200 bg-white px-5 py-12 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent-50">
            <Dumbbell className="size-7 text-accent-500" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-extrabold uppercase italic text-navy-950">Registre seu primeiro treino</h2>
          <p className="mx-auto mt-2 max-w-md text-navy-500">
            Distância, duração, esforço e fotos. Acompanhe seu volume semana a semana.
          </p>
          <ButtonLink href="/painel/treinos/novo" className="mt-6">
            <Plus className="size-4" aria-hidden="true" />
            Registrar treino
          </ButtonLink>
        </section>
      ) : (
        <>
          <TrainingSummary week={totals(thisWeek)} month={totals(lastDays(trainings, today, 30))} />
          <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
            <WeeklyVolumeChart weeks={weeklyBuckets(trainings, today, 8)} caption="Horas de treino por semana (últimas 8)" />
          </section>
          <div className="space-y-8">
            {groupByMonth(trainings).map(({ month, items }) => (
              <section key={month} aria-labelledby={`mes-${month}`}>
                <h2
                  id={`mes-${month}`}
                  className="mb-3 flex items-baseline gap-3 font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950"
                >
                  {monthLabel(month)}
                  <span className="text-sm font-semibold normal-case not-italic text-navy-400">
                    {items.length} {items.length === 1 ? "treino" : "treinos"}
                  </span>
                </h2>
                <ul className="space-y-2">
                  {items.map((t) => (
                    <li key={t.id}>
                      <TrainingCard
                        training={t}
                        href={`/painel/treinos/${t.id}/editar`}
                        showPrivacy
                        actions={
                          <>
                            <ButtonLink href={`/painel/treinos/${t.id}/editar`} variant="outline" size="sm" aria-label="Editar treino">
                              <PenLine className="size-4" aria-hidden="true" />
                              <span className="sm:sr-only">Editar</span>
                            </ButtonLink>
                            <DeleteTrainingButton id={t.id} label={t.title || trainingSportLabel(t.sport)} />
                          </>
                        }
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
