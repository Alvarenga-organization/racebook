"use client";

import { Globe, LoaderCircle, Lock } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import type { TrainingFormState } from "@/lib/actions/training";
import { MIN_EVENT_DATE } from "@/lib/constants/competition";
import {
  EFFORT_LEVELS,
  TRAINING_NOTES_MAX,
  TRAINING_SPORTS,
  TRAINING_TITLE_MAX,
} from "@/lib/constants/training";
import { todayInBrazil } from "@/lib/format";
import type { TrainingFormValues } from "@/lib/validations/training";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  action: (state: TrainingFormState, formData: FormData) => Promise<TrainingFormState>;
  initial: TrainingFormValues;
  trainingId?: string;
  submitLabel: string;
};

export function TrainingForm({ action, initial, trainingId, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState<TrainingFormState, FormData>(action, {});
  const values = state.values ?? initial;
  const errors = state.fieldErrors ?? {};

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate aria-busy={pending}>
      {trainingId ? <input type="hidden" name="id" value={trainingId} /> : null}
      <div aria-live="polite">{state.error ? <Alert tone="error">{state.error}</Alert> : null}</div>

      <section className="space-y-5 rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label="Modalidade"
            name="sport"
            placeholder="Selecione"
            options={TRAINING_SPORTS}
            defaultValue={values.sport}
            error={errors.sport}
            required
          />
          <Input
            label="Data"
            name="trainingDate"
            type="date"
            min={MIN_EVENT_DATE}
            max={todayInBrazil()}
            defaultValue={values.trainingDate}
            error={errors.trainingDate}
            required
          />
        </div>
        <Input
          label="Título"
          name="title"
          placeholder="Ex.: Longão de domingo, Intervalado 10x400"
          defaultValue={values.title}
          error={errors.title}
          maxLength={TRAINING_TITLE_MAX}
        />
        <div className="grid gap-5 sm:grid-cols-3">
          <Input
            label="Distância (km)"
            name="distanceKm"
            inputMode="decimal"
            placeholder="Ex.: 12,5"
            defaultValue={values.distanceKm}
            error={errors.distanceKm}
          />
          <Input
            label="Duração"
            name="duration"
            inputMode="numeric"
            placeholder="h:mm:ss"
            defaultValue={values.duration}
            error={errors.duration}
          />
          <Select
            label="Esforço percebido"
            name="effort"
            placeholder="Opcional"
            options={EFFORT_LEVELS}
            defaultValue={values.effort}
            error={errors.effort}
          />
        </div>
        <Textarea
          label="Anotações"
          name="notes"
          rows={4}
          placeholder="Como se sentiu, treino planejado, clima…"
          defaultValue={values.notes}
          error={errors.notes}
          maxLength={TRAINING_NOTES_MAX}
        />
        <Switch
          name="isPublic"
          defaultChecked={values.isPublic}
          label={
            <span className="inline-flex items-center gap-2">
              <Globe className="size-4 text-accent-500" aria-hidden="true" /> Treino público
            </span>
          }
          description={
            <>
              Ligado: aparece no seu perfil.{" "}
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Lock className="size-3.5" aria-hidden="true" /> Desligado (padrão):
              </span>{" "}
              só você vê.
            </>
          }
        />
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-3 border-t border-navy-100 bg-white/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:border-0 sm:bg-transparent sm:p-0">
        <ButtonLink href="/painel/treinos" variant="ghost" size="lg" className="w-full sm:w-auto">
          Cancelar
        </ButtonLink>
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending} aria-busy={pending}>
          {pending ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Salvando…
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}
