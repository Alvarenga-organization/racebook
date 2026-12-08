import type { Metadata } from "next";
import { Eye, Flag, PenLine, Plus } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { CompetitionTimeline } from "@/components/competition/competition-timeline";
import { DeleteCompetitionButton } from "@/components/competition/delete-competition-button";
import { requireUser } from "@/lib/auth";
import { getOwnCompetitions } from "@/lib/competitions";
import { getOwnProfile } from "@/lib/profile";

export const metadata: Metadata = { title: "Minhas provas" };

type Props = { searchParams: Promise<{ salvo?: string; erro?: string; aviso?: string }> };

const SAVED_MESSAGES: Record<string, string> = {
  criada: "Prova cadastrada! Ela já aparece no seu perfil.",
  atualizada: "Prova atualizada.",
  excluida: "Prova excluída.",
};

export default async function CompetitionsPage({ searchParams }: Props) {
  const [{ salvo, erro, aviso }, user] = await Promise.all([searchParams, requireUser("/painel/provas")]);
  const [competitions, profile] = await Promise.all([getOwnCompetitions(user.id), getOwnProfile(user.id)]);
  const slug = profile?.slug;
  const privateCount = competitions.filter((c) => !c.is_public).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Provas e resultados</p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
            Minhas provas
          </h1>
          {competitions.length > 0 ? (
            <p className="mt-2 text-sm text-navy-500">
              {competitions.length} {competitions.length === 1 ? "prova cadastrada" : "provas cadastradas"}
              {privateCount > 0 ? ` · ${privateCount} ${privateCount === 1 ? "privada" : "privadas"}` : ""}
            </p>
          ) : null}
        </div>
        <ButtonLink href="/painel/provas/nova" className="shrink-0">
          <Plus className="size-4" aria-hidden="true" />
          Nova prova
        </ButtonLink>
      </div>

      <div aria-live="polite">
        {salvo && SAVED_MESSAGES[salvo] ? <Alert tone="success">{SAVED_MESSAGES[salvo]}</Alert> : null}
        {aviso === "equipamentos" ? (
          <Alert tone="error" className="mt-3">
            A prova foi salva, mas não conseguimos gravar os equipamentos. Abra a prova e marque-os novamente.
          </Alert>
        ) : null}
        {erro === "exclusao" ? (
          <Alert tone="error">Não foi possível excluir a prova. Atualize a página e tente novamente.</Alert>
        ) : null}
      </div>

      {competitions.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-navy-200 bg-white px-5 py-12 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent-50">
            <Flag className="size-7 text-accent-500" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-extrabold uppercase italic text-navy-950">
            Sua primeira prova
          </h2>
          <p className="mx-auto mt-2 max-w-md text-navy-500">
            Cadastre provas com tempo, colocação e premiação. Os indicadores e as melhores marcas do seu perfil são
            calculados automaticamente.
          </p>
          <ButtonLink href="/painel/provas/nova" className="mt-6">
            <Plus className="size-4" aria-hidden="true" />
            Cadastrar prova
          </ButtonLink>
        </section>
      ) : (
        <CompetitionTimeline
          competitions={competitions}
          showPrivacy
          hrefFor={(id) => `/painel/provas/${id}/editar`}
          renderActions={(c) => (
            <>
              <ButtonLink href={`/painel/provas/${c.id}/editar`} variant="outline" size="sm" aria-label={`Editar ${c.name}`}>
                <PenLine className="size-4" aria-hidden="true" />
                <span className="sm:sr-only">Editar</span>
              </ButtonLink>
              {slug ? (
                <ButtonLink
                  href={`/atleta/${slug}/provas/${c.id}`}
                  variant="ghost"
                  size="sm"
                  aria-label={`Ver ${c.name} no perfil`}
                >
                  <Eye className="size-4" aria-hidden="true" />
                  <span className="sm:sr-only">Ver</span>
                </ButtonLink>
              ) : null}
              <DeleteCompetitionButton id={c.id} name={c.name} />
            </>
          )}
        />
      )}
    </div>
  );
}
