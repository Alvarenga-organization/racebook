"use client";

import { Archive, LoaderCircle } from "lucide-react";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import type { EquipmentFormState } from "@/lib/actions/equipment";
import {
  EQUIPMENT_BRAND_MAX,
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_DESCRIPTION_MAX,
  EQUIPMENT_MODEL_MAX,
  EQUIPMENT_NAME_MAX,
} from "@/lib/constants/equipment";
import type { EquipmentFormValues } from "@/lib/validations/equipment";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { EquipmentPhotoField } from "./equipment-photo-field";

type Props = {
  action: (state: EquipmentFormState, formData: FormData) => Promise<EquipmentFormState>;
  initial: EquipmentFormValues;
  initialPhotoUrl: string | null;
  equipmentId?: string;
  submitLabel: string;
};

export function EquipmentForm({ action, initial, initialPhotoUrl, equipmentId, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState<EquipmentFormState, FormData>(action, {});
  const [uploading, setUploading] = useState(false);
  const values = state.values ?? initial;
  const errors = state.fieldErrors ?? {};

  // Envio manual: sem reinício automático do formulário após erro (mantém foto e campos).
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || uploading) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate aria-busy={pending}>
      {equipmentId ? <input type="hidden" name="id" value={equipmentId} /> : null}
      <div aria-live="polite">{state.error ? <Alert tone="error">{state.error}</Alert> : null}</div>

      <section className="grid gap-6 rounded-2xl border border-navy-100 bg-white p-5 sm:p-6 md:grid-cols-[16rem_minmax(0,1fr)]">
        <EquipmentPhotoField initialUrl={initialPhotoUrl} error={errors.photo} onBusyChange={setUploading} />

        <div className="space-y-5">
          <Input
            label="Nome"
            name="name"
            placeholder="Ex.: Bike de contrarrelógio"
            defaultValue={values.name}
            error={errors.name}
            maxLength={EQUIPMENT_NAME_MAX}
            required
          />
          <Select
            label="Categoria"
            name="category"
            placeholder="Selecione"
            options={EQUIPMENT_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
            defaultValue={values.category}
            error={errors.category}
            required
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Marca"
              name="brand"
              placeholder="Ex.: Specialized"
              defaultValue={values.brand}
              error={errors.brand}
              maxLength={EQUIPMENT_BRAND_MAX}
            />
            <Input
              label="Modelo"
              name="model"
              placeholder="Ex.: Shiv"
              defaultValue={values.model}
              error={errors.model}
              maxLength={EQUIPMENT_MODEL_MAX}
            />
          </div>
          <Textarea
            label="Descrição"
            name="description"
            rows={4}
            placeholder="Configuração, tamanho, por que escolheu…"
            defaultValue={values.description}
            error={errors.description}
            maxLength={EQUIPMENT_DESCRIPTION_MAX}
          />
          <Switch
            name="retired"
            defaultChecked={values.retired}
            label={
              <span className="inline-flex items-center gap-2">
                <Archive className="size-4 text-accent-500" aria-hidden="true" /> Aposentado
              </span>
            }
            description="Equipamentos que você não usa mais continuam no histórico das provas, mas aparecem depois dos que estão em uso."
          />
        </div>
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-3 border-t border-navy-100 bg-white/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:border-0 sm:bg-transparent sm:p-0">
        <ButtonLink href="/painel/equipamentos" variant="ghost" size="lg" className="w-full sm:w-auto">
          Cancelar
        </ButtonLink>
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending || uploading} aria-busy={pending}>
          {pending ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Salvando…
            </>
          ) : uploading ? (
            "Aguarde o envio da foto…"
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}
