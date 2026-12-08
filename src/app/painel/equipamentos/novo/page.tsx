import type { Metadata } from "next";
import { EquipmentForm } from "@/components/equipment/equipment-form";
import { createEquipmentAction } from "@/lib/actions/equipment";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Novo equipamento" };

export default async function NewEquipmentPage() {
  await requireUser("/painel/equipamentos/novo");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Equipamentos</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
          Novo equipamento
        </h1>
      </div>
      <EquipmentForm
        action={createEquipmentAction}
        initial={{ name: "", category: "", brand: "", model: "", description: "", retired: false, photoPath: "", removePhoto: false }}
        initialPhotoUrl={null}
        submitLabel="Cadastrar equipamento"
      />
    </div>
  );
}
