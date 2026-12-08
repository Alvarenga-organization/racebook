"use client";

import { Trash2, X } from "lucide-react";
import { useState } from "react";
import { deleteCompetitionAction } from "@/lib/actions/competition";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";

/** Exclusão em dois passos (sem caixa de diálogo do navegador). */
export function DeleteCompetitionButton({ id, name }: { id: string; name: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setConfirming(true)} aria-label={`Excluir a prova ${name}`}>
        <Trash2 className="size-4" aria-hidden="true" />
        <span className="sm:sr-only">Excluir</span>
      </Button>
    );
  }

  return (
    <form action={deleteCompetitionAction} className="flex items-center gap-2" role="group" aria-label="Confirmar exclusão">
      <input type="hidden" name="id" value={id} />
      <SubmitButton
        size="sm"
        className="bg-red-600 shadow-none hover:bg-red-700"
        pendingLabel="Excluindo…"
        autoFocus
      >
        <Trash2 className="size-4" aria-hidden="true" />
        Confirmar
      </SubmitButton>
      <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} aria-label="Cancelar exclusão">
        <X className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
