"use client";

import { Globe, LoaderCircle } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import { updateGalleryPhotoAction, type PhotoFormState } from "@/lib/actions/gallery";
import { CAPTION_MAX, PHOTO_KINDS } from "@/lib/constants/gallery";
import type { PhotoMetaValues } from "@/lib/validations/gallery";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  id: string;
  initial: PhotoMetaValues;
  competitions: Array<{ id: string; label: string }>;
};

export function PhotoEditForm({ id, initial, competitions }: Props) {
  const [state, formAction, pending] = useActionState<PhotoFormState, FormData>(updateGalleryPhotoAction, {});
  const values = state.values ?? initial;
  const errors = state.fieldErrors ?? {};

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <input type="hidden" name="id" value={id} />
      <div aria-live="polite">{state.error ? <Alert tone="error">{state.error}</Alert> : null}</div>
      <Select label="Tipo" name="kind" options={PHOTO_KINDS} defaultValue={values.kind} error={errors.kind} />
      <Select
        label="Prova"
        name="competitionId"
        placeholder="Sem prova vinculada"
        options={competitions.map((c) => ({ value: c.id, label: c.label }))}
        defaultValue={values.competitionId}
        error={errors.competitionId}
      />
      <Textarea
        label="Legenda"
        name="caption"
        rows={3}
        placeholder="Ex.: Chegada emocionante depois de 3 horas de prova"
        defaultValue={values.caption}
        error={errors.caption}
        maxLength={CAPTION_MAX}
      />
      <Switch
        name="isPublic"
        defaultChecked={values.isPublic}
        label={
          <span className="inline-flex items-center gap-2">
            <Globe className="size-4 text-accent-500" aria-hidden="true" /> Foto pública
          </span>
        }
        description="Aparece no seu perfil quando o perfil e a prova vinculada (se houver) também são públicos."
      />
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <ButtonLink href="/painel/galeria" variant="ghost" size="lg">
          Cancelar
        </ButtonLink>
        <Button type="submit" size="lg" disabled={pending} aria-busy={pending}>
          {pending ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Salvando…
            </>
          ) : (
            "Salvar foto"
          )}
        </Button>
      </div>
    </form>
  );
}
