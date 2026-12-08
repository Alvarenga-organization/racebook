import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompetitionForm } from "@/components/competition/competition-form";
import { updateCompetitionAction } from "@/lib/actions/competition";
import { requireUser } from "@/lib/auth";
import { competitionToFormValues } from "@/lib/competition-form";
import { getOwnCompetition } from "@/lib/competitions";
import { getOwnProfile } from "@/lib/profile";
import { competitionIdSchema } from "@/lib/validations/competition";

export const metadata: Metadata = { title: "Editar prova" };

type Props = { params: Promise<{ id: string }> };

export default async function EditCompetitionPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/painel/provas/${encodeURIComponent(id)}/editar`);
  if (!competitionIdSchema.safeParse(id).success) notFound();

  const [competition, profile] = await Promise.all([getOwnCompetition(user.id, id), getOwnProfile(user.id)]);
  if (!competition) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Editar prova</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
          {competition.name}
        </h1>
      </div>
      <CompetitionForm
        action={updateCompetitionAction}
        initial={competitionToFormValues(competition)}
        competitionId={competition.id}
        submitLabel="Salvar alterações"
        profileIsPublic={profile?.is_public ?? false}
      />
    </div>
  );
}
