import type { Metadata } from "next";
import { TrainingForm } from "@/components/training/training-form";
import { createTrainingAction } from "@/lib/actions/training";
import { requireUser } from "@/lib/auth";
import { todayInBrazil } from "@/lib/format";

export const metadata: Metadata = { title: "Novo treino" };

export default async function NewTrainingPage() {
  await requireUser("/painel/treinos/novo");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Treinos</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
          Novo treino
        </h1>
        <p className="mt-2 text-sm text-navy-500">Depois de salvar, você pode adicionar fotos.</p>
      </div>
      <TrainingForm
        action={createTrainingAction}
        submitLabel="Salvar treino"
        initial={{
          sport: "",
          trainingDate: todayInBrazil(),
          title: "",
          distanceKm: "",
          duration: "",
          effort: "",
          notes: "",
          isPublic: false,
        }}
      />
    </div>
  );
}
