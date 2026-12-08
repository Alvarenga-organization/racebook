"use client";

import { Trash2, X } from "lucide-react";
import { useState } from "react";
import { deleteGalleryPhotoAction } from "@/lib/actions/gallery";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";

/** Exclusão da foto em dois passos; volta para a mesma lista. */
export function DeletePhotoButton({ id, back }: { id: string; back: string }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setConfirming(true)} aria-label="Excluir foto">
        <Trash2 className="size-4" aria-hidden="true" />
      </Button>
    );
  }
  return (
    <form action={deleteGalleryPhotoAction} className="flex gap-1" role="group" aria-label="Confirmar exclusão">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="back" value={back} />
      <SubmitButton size="sm" className="bg-red-600 px-2.5 shadow-none hover:bg-red-700" pendingLabel="…" autoFocus>
        Excluir
      </SubmitButton>
      <Button variant="ghost" size="sm" className="px-2" onClick={() => setConfirming(false)} aria-label="Cancelar">
        <X className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
