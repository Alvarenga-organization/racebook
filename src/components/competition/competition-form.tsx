"use client";

import { Check, Globe, LoaderCircle, Lock, Package, Plus, Sigma, Trash2, Zap } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useId, useMemo, useState, type FormEvent } from "react";
import type { CompetitionFormState } from "@/lib/actions/competition";
import { parseSegmentRows } from "@/lib/competition-form";
import {
  AWARD_MAX,
  AWARD_SUGGESTIONS,
  CATEGORY_NAME_MAX,
  COMPETITION_CITY_MAX,
  COMPETITION_NAME_MAX,
  DISTANCE_LABEL_MAX,
  DISTANCE_PRESETS,
  MIN_EVENT_DATE,
  MULTISPORT_SPORTS,
  NOTES_MAX,
  ORGANIZER_MAX,
  SEGMENTS_MAX,
  SEGMENT_DISCIPLINES,
  disciplineUnit,
  type DistancePreset,
} from "@/lib/constants/competition";
import { equipmentCategoryLabel } from "@/lib/constants/equipment";
import { BRAZIL_STATES, SPORTS, type SportValue } from "@/lib/constants/profile";
import { kmToInput, parseDecimal, segmentDistanceToInput, todayInBrazil } from "@/lib/format";
import type { CompetitionFormValues, SegmentFormRow } from "@/lib/validations/competition";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Equipamento oferecido para marcar no formulário. */
export type EquipmentOption = {
  id: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  retired: boolean;
  photoUrl: string | null;
};

type Props = {
  equipmentOptions: EquipmentOption[];
  action: (state: CompetitionFormState, formData: FormData) => Promise<CompetitionFormState>;
  initial: CompetitionFormValues;
  /** Presente na edição. */
  competitionId?: string;
  submitLabel: string;
  profileIsPublic: boolean;
};

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
      <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">{title}</h2>
      {description ? <p className="mt-1.5 text-sm text-navy-500">{description}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

const emptyRow = (discipline = ""): SegmentFormRow => ({ discipline, distance: "", time: "" });

/** Soma (em km) das distâncias dos segmentos, ou null se nenhum tiver distância. */
function sumSegmentsKm(rows: SegmentFormRow[]): number | null {
  let meters = 0;
  let any = false;
  for (const row of rows) {
    const unit = disciplineUnit(row.discipline);
    if (!row.discipline || unit === null || !row.distance.trim()) continue;
    const value = parseDecimal(row.distance);
    if (value == null || Number.isNaN(value) || value <= 0) continue;
    meters += unit === "m" ? value : value * 1000;
    any = true;
  }
  return any ? Math.round(meters) / 1000 : null;
}

export function CompetitionForm({
  action,
  initial,
  competitionId,
  submitLabel,
  profileIsPublic,
  equipmentOptions,
}: Props) {
  const [state, formAction, pending] = useActionState<CompetitionFormState, FormData>(action, {});
  const values = state.values ?? initial;
  const errors = state.fieldErrors ?? {};

  // Campos controlados: preenchidos pelos atalhos de distância.
  const [sport, setSport] = useState(initial.sport);
  const [distanceLabel, setDistanceLabel] = useState(initial.distanceLabel);
  const [distanceKm, setDistanceKm] = useState(initial.distanceKm);
  const [segments, setSegments] = useState<SegmentFormRow[]>(() => parseSegmentRows(initial.segments));
  const [showSegments, setShowSegments] = useState(
    () => parseSegmentRows(initial.segments).length > 0 || MULTISPORT_SPORTS.includes(initial.sport),
  );

  const presets: DistancePreset[] = DISTANCE_PRESETS[sport as SportValue] ?? [];
  const segmentsKm = useMemo(() => sumSegmentsKm(segments), [segments]);
  const today = todayInBrazil();
  const listId = useId();

  function changeSport(next: string) {
    setSport(next);
    if (MULTISPORT_SPORTS.includes(next)) {
      setShowSegments(true);
      if (segments.length === 0) {
        setSegments(
          next === "triathlon"
            ? [emptyRow("natacao"), emptyRow("ciclismo"), emptyRow("corrida")]
            : [emptyRow("corrida"), emptyRow("ciclismo"), emptyRow("corrida")],
        );
      }
    }
  }

  function applyPreset(preset: DistancePreset) {
    setDistanceLabel(preset.label);
    setDistanceKm(kmToInput(preset.km));
    if (preset.segments) {
      setShowSegments(true);
      // Mantém os tempos já digitados nas mesmas posições.
      setSegments(
        preset.segments.map((s, i) => ({
          discipline: s.discipline,
          distance: segmentDistanceToInput(s.distance_m, disciplineUnit(s.discipline)),
          time: segments[i]?.discipline === s.discipline ? segments[i].time : "",
        })),
      );
    }
  }

  const updateRow = (index: number, patch: Partial<SegmentFormRow>) =>
    setSegments((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const removeRow = (index: number) => setSegments((rows) => rows.filter((_, i) => i !== index));

  // Envio manual (sem a prop "action" no <form>): assim o React não reinicia o
  // formulário após um erro de validação, o que apagaria visualmente os selects
  // controlados (modalidade e segmentos) e o que o atleta digitou.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  const sumDiffers = segmentsKm != null && kmToInput(segmentsKm) !== distanceKm.trim();

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate aria-busy={pending}>
      {competitionId ? <input type="hidden" name="id" value={competitionId} /> : null}
      <input type="hidden" name="segments" value={JSON.stringify(showSegments ? segments : [])} />

      <div aria-live="polite">{state.error ? <Alert tone="error">{state.error}</Alert> : null}</div>

      <Section title="A prova">
        <Input
          label="Nome da prova"
          name="name"
          placeholder="Ex.: Maratona Internacional de São Paulo"
          defaultValue={values.name}
          error={errors.name}
          maxLength={COMPETITION_NAME_MAX}
          required
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label="Modalidade"
            name="sport"
            placeholder="Selecione"
            options={SPORTS}
            value={sport}
            onChange={(event) => changeSport(event.target.value)}
            error={errors.sport}
            required
          />
          <Input
            label="Data"
            name="eventDate"
            type="date"
            min={MIN_EVENT_DATE}
            max={today}
            defaultValue={values.eventDate}
            error={errors.eventDate}
            required
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-[1fr_14rem]">
          <Input
            label="Cidade"
            name="city"
            placeholder="Ex.: São Paulo"
            defaultValue={values.city}
            error={errors.city}
            maxLength={COMPETITION_CITY_MAX}
          />
          <Select
            label="Estado"
            name="state"
            placeholder="Selecione"
            options={BRAZIL_STATES.map((s) => ({ value: s.value, label: `${s.value} — ${s.label}` }))}
            defaultValue={values.state}
            error={errors.state}
          />
        </div>
        <Input
          label="Organizador"
          name="organizer"
          placeholder="Opcional"
          defaultValue={values.organizer}
          error={errors.organizer}
          maxLength={ORGANIZER_MAX}
        />
      </Section>

      <Section title="Distância" description="Escolha um atalho ou preencha do seu jeito.">
        {presets.length > 0 ? (
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy-900">
              <Zap className="size-4 text-accent-500" aria-hidden="true" /> Distâncias comuns
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
                    distanceLabel === preset.label
                      ? "border-accent-500 bg-accent-50 text-navy-950"
                      : "border-navy-100 bg-white text-navy-700 hover:border-navy-200",
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            label="Nome da distância"
            name="distanceLabel"
            placeholder="Ex.: 10 km, Sprint, Olímpico"
            value={distanceLabel}
            onChange={(event) => setDistanceLabel(event.target.value)}
            error={errors.distanceLabel}
            maxLength={DISTANCE_LABEL_MAX}
          />
          <Input
            label="Distância total (km)"
            name="distanceKm"
            inputMode="decimal"
            placeholder="Ex.: 21,1"
            value={distanceKm}
            onChange={(event) => setDistanceKm(event.target.value)}
            error={errors.distanceKm}
            hint="Usada para calcular o ritmo e as melhores marcas."
          />
        </div>

        {showSegments ? (
          <fieldset className="space-y-3 rounded-2xl border border-navy-100 bg-navy-50/40 p-4">
            <legend className="px-1 text-sm font-semibold text-navy-900">Segmentos</legend>
            <p className="-mt-1 text-sm text-navy-500">
              Para provas multiesporte. Natação em metros; ciclismo e corrida em km. Tempos são opcionais.
            </p>

            {segments.length === 0 ? <p className="text-sm text-navy-400">Nenhum segmento adicionado.</p> : null}

            <ol className="space-y-3">
              {segments.map((row, index) => {
                const unit = disciplineUnit(row.discipline);
                const base = `segment-${index}`;
                return (
                  <li
                    key={index}
                    className="grid grid-cols-[1fr_auto] gap-3 rounded-xl border border-navy-100 bg-white p-3 sm:grid-cols-[minmax(0,1fr)_9rem_9rem_auto] sm:items-end"
                  >
                    <div className="col-span-2 sm:col-span-1">
                      <Select
                        id={`${base}-discipline`}
                        name={`${base}-discipline`}
                        label={`Segmento ${index + 1}`}
                        placeholder="Modalidade"
                        options={SEGMENT_DISCIPLINES.map((d) => ({ value: d.value, label: d.label }))}
                        value={row.discipline}
                        onChange={(event) => updateRow(index, { discipline: event.target.value })}
                      />
                    </div>
                    <Input
                      id={`${base}-distance`}
                      name={`${base}-distance`}
                      label={unit === "m" ? "Distância (m)" : "Distância (km)"}
                      inputMode="decimal"
                      placeholder={unit === null ? "—" : unit === "m" ? "750" : "20"}
                      value={unit === null ? "" : row.distance}
                      disabled={unit === null}
                      onChange={(event) => updateRow(index, { distance: event.target.value })}
                    />
                    <Input
                      id={`${base}-time`}
                      name={`${base}-time`}
                      label="Tempo"
                      inputMode="numeric"
                      placeholder="mm:ss"
                      value={row.time}
                      onChange={(event) => updateRow(index, { time: event.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      className="col-start-2 row-start-1 inline-flex size-12 items-center justify-center self-end rounded-xl text-navy-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 sm:col-start-auto sm:row-start-auto"
                      aria-label={`Remover segmento ${index + 1}`}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSegments((rows) => [...rows, emptyRow()])}
                disabled={segments.length >= SEGMENTS_MAX}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-navy-200 bg-white px-3.5 text-sm font-semibold text-navy-900 transition-colors hover:bg-navy-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              >
                <Plus className="size-4" aria-hidden="true" /> Adicionar segmento
              </button>
              {sumDiffers ? (
                <button
                  type="button"
                  onClick={() => setDistanceKm(kmToInput(segmentsKm))}
                  className="inline-flex h-9 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-accent-600 transition-colors hover:bg-accent-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
                >
                  <Sigma className="size-4" aria-hidden="true" /> Usar a soma ({kmToInput(segmentsKm)} km) como total
                </button>
              ) : null}
            </div>
            {errors.segments ? (
              <p role="alert" className="text-sm font-medium text-red-600">
                {errors.segments[0]}
              </p>
            ) : null}
          </fieldset>
        ) : (
          <button
            type="button"
            onClick={() => {
              setShowSegments(true);
              if (segments.length === 0) setSegments([emptyRow()]);
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-600 hover:text-accent-700 hover:underline"
          >
            <Plus className="size-4" aria-hidden="true" /> Adicionar segmentos (provas multiesporte)
          </button>
        )}
      </Section>

      <Section title="Resultado" description="Preencha o que tiver: todos os campos são opcionais.">
        <Input
          label="Tempo final"
          name="finishTime"
          inputMode="numeric"
          placeholder="h:mm:ss — ex.: 1:45:30"
          defaultValue={values.finishTime}
          error={errors.finishTime}
          className="sm:max-w-56"
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            label="Colocação geral"
            name="overallPosition"
            inputMode="numeric"
            placeholder="Ex.: 12"
            defaultValue={values.overallPosition}
            error={errors.overallPosition}
          />
          <Input
            label="Total de participantes"
            name="overallTotal"
            inputMode="numeric"
            placeholder="Ex.: 850"
            defaultValue={values.overallTotal}
            error={errors.overallTotal}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Input
            label="Categoria"
            name="categoryName"
            placeholder="Ex.: M 35-39"
            defaultValue={values.categoryName}
            error={errors.categoryName}
            maxLength={CATEGORY_NAME_MAX}
          />
          <Input
            label="Colocação na categoria"
            name="categoryPosition"
            inputMode="numeric"
            placeholder="Ex.: 2"
            defaultValue={values.categoryPosition}
            error={errors.categoryPosition}
          />
          <Input
            label="Total da categoria"
            name="categoryTotal"
            inputMode="numeric"
            placeholder="Ex.: 40"
            defaultValue={values.categoryTotal}
            error={errors.categoryTotal}
          />
        </div>
        <Input
          label="Premiação"
          name="award"
          list={`${listId}-awards`}
          placeholder="Ex.: Troféu de pódio"
          defaultValue={values.award}
          error={errors.award}
          maxLength={AWARD_MAX}
        />
        <datalist id={`${listId}-awards`}>
          {AWARD_SUGGESTIONS.map((award) => (
            <option key={award} value={award} />
          ))}
        </datalist>
      </Section>

      <Section title="Equipamentos usados" description="Marque o que você usou nesta prova.">
        {equipmentOptions.length === 0 ? (
          <p className="text-sm text-navy-500">
            Você ainda não cadastrou equipamentos.{" "}
            <Link href="/painel/equipamentos/novo" className="font-semibold text-accent-600 hover:underline">
              Cadastrar equipamento
            </Link>{" "}
            (salve a prova antes para não perder o que preencheu).
          </p>
        ) : (
          <fieldset>
            <legend className="sr-only">Equipamentos usados</legend>
            <div className="grid gap-2 min-[480px]:grid-cols-2">
              {equipmentOptions.map((e) => {
                const detail = [equipmentCategoryLabel(e.category), [e.brand, e.model].filter(Boolean).join(" ")]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <label
                    key={e.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl border border-navy-100 bg-white p-2.5 pr-3.5 transition-colors",
                      "hover:border-navy-200 has-[:checked]:border-accent-500 has-[:checked]:bg-accent-50",
                      "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-500",
                    )}
                  >
                    <input
                      type="checkbox"
                      name="equipmentIds"
                      value={e.id}
                      defaultChecked={values.equipmentIds.includes(e.id)}
                      className="peer sr-only"
                    />
                    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-navy-50">
                      {e.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.photoUrl} alt="" className="size-full object-cover" loading="lazy" />
                      ) : (
                        <Package className="size-5 text-navy-300" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-navy-950">{e.name}</span>
                      <span className="block truncate text-xs text-navy-400">
                        {detail}
                        {e.retired ? " · aposentado" : ""}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex size-5 shrink-0 items-center justify-center rounded-md border border-navy-200 bg-white text-transparent transition-colors peer-checked:border-accent-500 peer-checked:bg-accent-500 peer-checked:text-white"
                    >
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.equipmentIds ? (
              <p role="alert" className="mt-2 text-sm font-medium text-red-600">
                {errors.equipmentIds[0]}
              </p>
            ) : null}
          </fieldset>
        )}
      </Section>

      <Section title="Observações e privacidade">
        <Textarea
          label="Como foi a prova"
          name="notes"
          rows={5}
          placeholder="Clima, percurso, estratégia, o que aprendeu…"
          defaultValue={values.notes}
          error={errors.notes}
          maxLength={NOTES_MAX}
        />
        <Switch
          name="isPublic"
          defaultChecked={values.isPublic}
          label={
            <span className="inline-flex items-center gap-2">
              <Globe className="size-4 text-accent-500" aria-hidden="true" /> Prova pública
            </span>
          }
          description={
            <>
              Ligado: aparece no seu perfil e conta nos indicadores públicos.{" "}
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Lock className="size-3.5" aria-hidden="true" /> Desligado:
              </span>{" "}
              só você vê.
              {!profileIsPublic ? " Seu perfil está privado, então por enquanto ninguém mais vê suas provas." : null}
            </>
          }
        />
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-3 border-t border-navy-100 bg-white/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:border-0 sm:bg-transparent sm:p-0">
        <ButtonLink href="/painel/provas" variant="ghost" size="lg" className="w-full sm:w-auto">
          Cancelar
        </ButtonLink>
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending} aria-busy={pending}>
          {pending ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Salvando…
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}
