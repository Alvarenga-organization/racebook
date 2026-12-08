import type { Metadata } from "next";
import { Package, PenLine, Plus } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { DeleteEquipmentButton } from "@/components/equipment/delete-equipment-button";
import { EquipmentCard } from "@/components/equipment/equipment-card";
import { requireUser } from "@/lib/auth";
import { getOwnEquipment } from "@/lib/equipment";

export const metadata: Metadata = { title: "Meus equipamentos" };

type Props = { searchParams: Promise<{ salvo?: string; erro?: string }> };

const SAVED: Record<string, string> = {
  criado: "Equipamento cadastrado! Agora você pode vinculá-lo às suas provas.",
  atualizado: "Equipamento atualizado.",
  excluido: "Equipamento excluído.",
};

export default async function EquipmentPage({ searchParams }: Props) {
  const [{ salvo, erro }, user] = await Promise.all([searchParams, requireUser("/painel/equipamentos")]);
  const { equipment } = await getOwnEquipment(user.id);
  const active = equipment.filter((e) => !e.retired).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Equipamentos</p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
            Meus equipamentos
          </h1>
          {equipment.length > 0 ? (
            <p className="mt-2 text-sm text-navy-500">
              {active} em uso
              {equipment.length > active ? ` · ${equipment.length - active} aposentado(s)` : ""}
            </p>
          ) : null}
        </div>
        <ButtonLink href="/painel/equipamentos/novo" className="shrink-0">
          <Plus className="size-4" aria-hidden="true" />
          Novo equipamento
        </ButtonLink>
      </div>

      <div aria-live="polite">
        {salvo && SAVED[salvo] ? <Alert tone="success">{SAVED[salvo]}</Alert> : null}
        {erro === "exclusao" ? (
          <Alert tone="error">Não foi possível excluir o equipamento. Atualize a página e tente novamente.</Alert>
        ) : null}
      </div>

      {equipment.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-navy-200 bg-white px-5 py-12 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent-50">
            <Package className="size-7 text-accent-500" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-extrabold uppercase italic text-navy-950">Monte seu arsenal</h2>
          <p className="mx-auto mt-2 max-w-md text-navy-500">
            Bicicletas, tênis, relógio, roupa de borracha… Cadastre seus equipamentos e marque quais usou em cada prova.
          </p>
          <ButtonLink href="/painel/equipamentos/novo" className="mt-6">
            <Plus className="size-4" aria-hidden="true" />
            Cadastrar equipamento
          </ButtonLink>
        </section>
      ) : (
        <ul className="grid gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
          {equipment.map((e) => (
            <li key={e.id}>
              <EquipmentCard
                equipment={e}
                actions={
                  <>
                    <ButtonLink href={`/painel/equipamentos/${e.id}/editar`} variant="outline" size="sm">
                      <PenLine className="size-4" aria-hidden="true" />
                      Editar
                    </ButtonLink>
                    <DeleteEquipmentButton id={e.id} name={e.name} usageCount={e.usageCount} />
                  </>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
