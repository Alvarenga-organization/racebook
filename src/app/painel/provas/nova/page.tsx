import type { Metadata } from "next";
import { CompetitionForm } from "@/components/competition/competition-form";
import { createCompetitionAction } from "@/lib/actions/competition";
import { requireUser } from "@/lib/auth";
import { EMPTY_COMPETITION_VALUES } from "@/lib/competition-form";
import { getOwnProfile } from "@/lib/profile";
import { getOwnCompetitionEquipmentIds, getOwnEquipment } from "@/lib/equipment";

export const metadata: Metadata = { title: "Nova prova" };

export default async function NewCompetitionPage() {
  const user = await requireUser("/painel/provas/nova");
  const [profile, { equipment }] = await Promise.all([getOwnProfile(user.id), getOwnEquipment(user.id)]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Provas e resultados</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
          Nova prova
        </h1>
      </div>
      <CompetitionForm
        action={createCompetitionAction}
        initial={EMPTY_COMPETITION_VALUES}
        submitLabel="Cadastrar prova"
        profileIsPublic={profile?.is_public ?? false}
        equipmentOptions={equipment}
      />
    </div>
  );
}
