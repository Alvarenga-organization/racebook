import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EquipmentForm } from "@/components/equipment/equipment-form";
import { updateEquipmentAction } from "@/lib/actions/equipment";
import { requireUser } from "@/lib/auth";
import { getOwnEquipment } from "@/lib/equipment";
import { equipmentIdSchema } from "@/lib/validations/equipment";

export const metadata: Metadata = { title: "Editar equipamento" };

type Props = { params: Promise<{ id: string }> };

export default async function EditEquipmentPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/painel/equipamentos/${encodeURIComponent(id)}/editar`);
  if (!equipmentIdSchema.safeParse(id).success) notFound();

  const { equipment } = await getOwnEquipment(user.id);
  const item = equipment.find((e) => e.id === id);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="font-display text-sm font-bold uppercase tracking-[0.25em] text-accent-600">Editar equipamento</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950 sm:text-5xl">
          {item.name}
        </h1>
      </div>
      <EquipmentForm
        action={updateEquipmentAction}
        equipmentId={item.id}
        initial={{
          name: item.name,
          category: item.category,
          brand: item.brand ?? "",
          model: item.model ?? "",
          description: item.description ?? "",
          retired: item.retired,
          photoPath: "",
          removePhoto: false,
        }}
        initialPhotoUrl={item.photoUrl}
        submitLabel="Salvar alterações"
      />
    </div>
  );
}
