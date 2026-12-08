import { Archive, Flag, Package } from "lucide-react";
import type { ReactNode } from "react";
import { equipmentCategoryLabel } from "@/lib/constants/equipment";
import type { EquipmentView } from "@/lib/equipment";
import { cn } from "@/lib/utils";

type Props = {
  equipment: EquipmentView;
  actions?: ReactNode;
  /** Mostra quantas provas (visíveis) usaram o equipamento. */
  showUsage?: boolean;
  compact?: boolean;
};

/** Cartão de equipamento: foto, categoria, nome, marca/modelo. */
export function EquipmentCard({ equipment: e, actions, showUsage = true, compact = false }: Props) {
  const brandModel = [e.brand, e.model].filter(Boolean).join(" ");
  return (
    <article
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white",
        e.retired && "opacity-75",
      )}
    >
      <div className={cn("relative flex items-center justify-center bg-navy-50", compact ? "aspect-[4/3]" : "aspect-[4/3]")}>
        {e.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.photoUrl} alt={e.name} className="size-full object-cover" loading="lazy" />
        ) : (
          <Package className="size-10 text-navy-200" aria-hidden="true" />
        )}
        {e.retired ? (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-navy-900/80 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
            <Archive className="size-3" aria-hidden="true" /> Aposentado
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-accent-600">{equipmentCategoryLabel(e.category)}</p>
        <h3 className="mt-1 font-display text-xl font-extrabold uppercase italic leading-tight text-navy-950">{e.name}</h3>
        {brandModel ? <p className="mt-0.5 text-sm font-semibold text-navy-600">{brandModel}</p> : null}
        {!compact && e.description ? (
          <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm text-navy-500">{e.description}</p>
        ) : null}
        {showUsage && e.usageCount > 0 ? (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-navy-400">
            <Flag className="size-3.5" aria-hidden="true" />
            Usado em {e.usageCount} {e.usageCount === 1 ? "prova" : "provas"}
          </p>
        ) : null}
        {actions ? <div className="mt-auto flex flex-wrap gap-2 pt-4">{actions}</div> : null}
      </div>
    </article>
  );
}
