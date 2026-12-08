// Formatação e leitura de tempos, distâncias e datas (pt-BR).
// Sem dependências: usado no servidor, no navegador e nos testes.

// -----------------------------------------------------------------------------
// Tempo
// -----------------------------------------------------------------------------

/**
 * Lê um tempo digitado pelo atleta e devolve segundos.
 * Aceita "h:mm:ss", "hh:mm:ss", "mm:ss" e horas com mais dígitos (ultras: "26:14:03").
 * Devolve null para texto vazio e NaN para formato inválido.
 */
export function parseDuration(input: string): number | null {
  const value = input.trim().replace(/\s+/g, "").replace(/[.,]/g, ":");
  if (value === "") return null;
  const match = /^(?:(\d{1,3}):)?(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return Number.NaN;
  const hours = match[1] ? Number(match[1]) : 0;
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  if (seconds > 59) return Number.NaN;
  // Com horas informadas, os minutos vão até 59. Sem horas, "75:10" é aceito (75 min).
  if (match[1] && minutes > 59) return Number.NaN;
  return hours * 3600 + minutes * 60 + seconds;
}

/** 4530 → "1:15:30"; 905 → "15:05". */
export function formatDuration(totalSeconds: number | null | undefined): string {
  if (totalSeconds == null || !Number.isFinite(totalSeconds) || totalSeconds <= 0) return "";
  const s = Math.round(totalSeconds);
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

// -----------------------------------------------------------------------------
// Números e distâncias
// -----------------------------------------------------------------------------

/**
 * Lê um número decimal no formato brasileiro ou internacional:
 * "21,1" → 21.1 · "42.195" → 42.195 · "1.500,5" → 1500.5.
 * Devolve null para vazio e NaN para inválido.
 */
export function parseDecimal(input: string): number | null {
  let value = input.trim().replace(/\s+/g, "");
  if (value === "") return null;
  if (value.includes(",")) {
    // Vírgula é o separador decimal; pontos são milhares.
    value = value.replace(/\./g, "").replace(",", ".");
  }
  if (!/^\d+(\.\d+)?$/.test(value)) return Number.NaN;
  return Number(value);
}

/** Inteiro positivo digitado ("12" → 12). Vazio → null; inválido → NaN. */
export function parsePositiveInt(input: string): number | null {
  const value = input.trim();
  if (value === "") return null;
  if (!/^\d{1,9}$/.test(value)) return Number.NaN;
  const n = Number(value);
  return n > 0 ? n : Number.NaN;
}

const numberFormat = (maxDecimals: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: maxDecimals, minimumFractionDigits: 0 });

/** 21.0975 → "21,1 km"; 0.75 → "750 m". */
export function formatDistanceKm(km: number | string | null | undefined): string {
  const value = km == null ? Number.NaN : Number(km);
  if (!Number.isFinite(value) || value <= 0) return "";
  if (value < 1) return `${numberFormat(0).format(value * 1000)} m`;
  return `${numberFormat(value < 100 ? 2 : 1).format(value)} km`;
}

/** Valor para preencher um campo de distância em km: 21.0975 → "21,0975". */
export function kmToInput(km: number | string | null | undefined): string {
  const value = km == null ? Number.NaN : Number(km);
  if (!Number.isFinite(value) || value <= 0) return "";
  return numberFormat(3).format(value).replace(/\./g, "");
}

/** Distância de um segmento: metros para natação/remo, km para os demais. */
export function formatSegmentDistance(meters: number | null | undefined, unit: "m" | "km" | null): string {
  if (!meters || meters <= 0) return "";
  if (unit === "m" || meters < 1000) return `${numberFormat(0).format(meters)} m`;
  return `${numberFormat(2).format(meters / 1000)} km`;
}

/** Valor do campo de distância de um segmento na unidade usada no formulário. */
export function segmentDistanceToInput(meters: number | null | undefined, unit: "m" | "km" | null): string {
  if (!meters || meters <= 0 || unit === null) return "";
  if (unit === "m") return String(meters);
  return numberFormat(3).format(meters / 1000).replace(/\./g, "");
}

// -----------------------------------------------------------------------------
// Ritmo
// -----------------------------------------------------------------------------

/** Ritmo/velocidade de acordo com a modalidade. Devolve "" quando não faz sentido. */
export function formatPace(
  kind: "per_km" | "speed" | "per_100m" | null,
  distanceKm: number | string | null | undefined,
  seconds: number | null | undefined,
): string {
  const km = distanceKm == null ? Number.NaN : Number(distanceKm);
  if (!kind || !seconds || !Number.isFinite(km) || km <= 0) return "";
  switch (kind) {
    case "per_km":
      return `${formatDuration(seconds / km)} /km`;
    case "per_100m":
      return `${formatDuration(seconds / (km * 10))} /100 m`;
    case "speed":
      return `${numberFormat(1).format(km / (seconds / 3600))} km/h`;
  }
}

// -----------------------------------------------------------------------------
// Datas (colunas "date" do banco, sem fuso: "2026-03-01")
// -----------------------------------------------------------------------------

/** Data de hoje no fuso de Brasília, no formato do banco (AAAA-MM-DD). */
export function todayInBrazil(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Confere se "AAAA-MM-DD" é uma data real (rejeita 2026-02-30). */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const toUtcDate = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`);

/** "2026-03-01" → "1 de mar. de 2026". */
export function formatEventDate(iso: string, style: "short" | "long" = "short"): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: style === "long" ? "long" : "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(toUtcDate(iso));
}

/** Partes para o "calendário" dos cartões de prova: { day: "01", month: "MAR" }. */
export function eventDateParts(iso: string): { day: string; month: string; year: string } {
  const date = toUtcDate(iso);
  const month = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" })
    .format(date)
    .replace(".", "")
    .toUpperCase();
  return { day: iso.slice(8, 10), month, year: iso.slice(0, 4) };
}

/** Posição: 1 → "1º". */
export const ordinal = (n: number) => `${n}º`;
