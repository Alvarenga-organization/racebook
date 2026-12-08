import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { TrainingForm } from "@/components/training/training-form";
import { TrainingPhotos } from "@/components/training/training-photos";
import { updateTrainingAction } from "@/lib/actions/training";
import { requireUser } from "@/lib/auth";
import { trainingSportLabel } from "@/lib/constants/training";
import { formatDuration, kmToInput } from "@/lib/format";
import { getOwnTraining } from "@/lib/trainings";
import { trainingIdSchema } from "@/lib/validations/training";

export const metadata: Metadata = { title: "Editar treino" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ salvo?: string; erro?: string }> };

export default async function EditTrainingPage({ params, searchParams }: Props) {
  const [{ id }, { salvo, erro }] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/painel/treinos/${encodeURIComponent(id)}/editar`);
  if (!trainingIdSchema.safeParse(id).success) notFound();
  const training = await getOwnTraining(user.id, id);
  if (!training) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Editar treino</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
          {training.title || trainingSportLabel(training.sport)}
        </h1>
      </div>
      <div aria-live="polite">
        {salvo === "criado" ? <Alert tone="success">Treino salvo! Se quiser, adicione fotos abaixo.</Alert> : null}
        {salvo === "foto-excluida" ? <Alert tone="success">Foto excluída.</Alert> : null}
        {erro === "foto" ? <Alert tone="error">Não foi possível excluir a foto. Tente novamente.</Alert> : null}
      </div>
      <TrainingForm
        action={updateTrainingAction}
        trainingId={training.id}
        submitLabel="Salvar alterações"
        initial={{
          sport: training.sport,
          trainingDate: training.training_date,
          title: training.title ?? "",
          distanceKm: kmToInput(training.distance_km),
          duration: formatDuration(training.duration_seconds),
          effort: training.perceived_effort ? String(training.perceived_effort) : "",
          notes: training.notes ?? "",
          isPublic: training.is_public,
        }}
      />
      <TrainingPhotos trainingId={training.id} photos={training.photos} />
    </div>
  );
}
