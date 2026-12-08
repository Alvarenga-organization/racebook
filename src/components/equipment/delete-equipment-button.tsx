"use client";

import { Trash2, X } from "lucide-react";
import { useState } from "react";
import { deleteEquipmentAction } from "@/lib/actions/equipment";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";

/** Exclusão em dois passos. */
export function DeleteEquipmentButton({ id, name, usageCount }: { id: string; name: string; usageCount: number }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setConfirming(true)} aria-label={`Excluir ${name}`}>
        <Trash2 className="size-4" aria-hidden="true" />
        Excluir
      </Button>
    );
  }

  return (
    <form action={deleteEquipmentAction} className="w-full space-y-2" role="group" aria-label="Confirmar exclusão">
      <input type="hidden" name="id" value={id} />
      {usageCount > 0 ? (
        <p className="text-xs text-navy-500">
          Ele será removido das {usageCount} {usageCount === 1 ? "prova vinculada" : "provas vinculadas"}. Se só parou de
          usar, prefira marcar como aposentado.
        </p>
      ) : null}
      <div className="flex gap-2">
        <SubmitButton size="sm" className="bg-red-600 shadow-none hover:bg-red-700" pendingLabel="Excluindo…" autoFocus>
          <Trash2 className="size-4" aria-hidden="true" />
          Confirmar exclusão
        </SubmitButton>
        <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} aria-label="Cancelar exclusão">
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
