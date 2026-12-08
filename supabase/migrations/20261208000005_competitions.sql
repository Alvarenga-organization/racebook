-- =============================================================================
-- RACEBOOK — Provas e resultados (Etapa 4)
--
-- 1. Limites de tamanho e de faixa nos campos de provas.
-- 2. Validação estrutural dos segmentos (multiesporte) no próprio banco.
-- 3. Permissões de coluna: o atleta só grava os campos editáveis
--    (id, athlete_id na edição, created_at e updated_at ficam bloqueados).
-- 4. Índice para a listagem pública (somente provas públicas).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Limites dos campos
-- -----------------------------------------------------------------------------
alter table public.competitions
  add constraint competitions_city_len
    check (city is null or char_length(city) between 2 and 80),
  add constraint competitions_organizer_len
    check (organizer is null or char_length(organizer) between 2 and 120),
  add constraint competitions_distance_label_len
    check (distance_label is null or char_length(distance_label) between 1 and 40),
  add constraint competitions_category_name_len
    check (category_name is null or char_length(category_name) between 1 and 40),
  add constraint competitions_award_len
    check (award is null or char_length(award) between 2 and 150),
  -- Datas plausíveis (a regra "não pode ser no futuro" fica no app,
  -- pois depende do fuso horário de quem cadastra).
  add constraint competitions_event_date_range
    check (event_date between date '1950-01-01' and date '2100-12-31'),
  -- Até 10.000 km e até 30 dias de prova (ultras e provas de etapas).
  add constraint competitions_distance_max
    check (distance_km is null or distance_km <= 10000),
  add constraint competitions_time_max
    check (finish_time_seconds is null or finish_time_seconds <= 2592000),
  add constraint competitions_overall_total_pos
    check (overall_total is null or overall_total > 0),
  add constraint competitions_category_total_pos
    check (category_total is null or category_total > 0),
  -- Colocação na categoria exige o nome da categoria.
  add constraint competitions_category_requires_name
    check ((category_position is null and category_total is null) or category_name is not null);

-- -----------------------------------------------------------------------------
-- 2. Segmentos de provas multiesporte
--    Formato: [{ "discipline": "natacao", "distance_m": 750, "time_seconds": 900 }, ...]
--    - até 10 itens
--    - discipline obrigatória e dentro da lista
--    - distance_m e time_seconds opcionais, inteiros positivos
--    - nenhuma outra chave
-- -----------------------------------------------------------------------------
create or replace function public.valid_segment_disciplines()
returns text[] language sql immutable set search_path = '' as $$
  select array['natacao','ciclismo','corrida','transicao','remo','canoagem','outros']::text[]
$$;

create or replace function public.is_valid_segments(p_segments jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  v_item jsonb;
begin
  if p_segments is null or jsonb_typeof(p_segments) <> 'array' then
    return false;
  end if;
  if jsonb_array_length(p_segments) > 10 then
    return false;
  end if;

  for v_item in select value from jsonb_array_elements(p_segments) loop
    if jsonb_typeof(v_item) <> 'object' then
      return false;
    end if;
    -- Só chaves conhecidas.
    if exists (select 1 from jsonb_object_keys(v_item) k
               where k not in ('discipline','distance_m','time_seconds')) then
      return false;
    end if;
    if jsonb_typeof(v_item->'discipline') is distinct from 'string'
       or not ((v_item->>'discipline') = any (public.valid_segment_disciplines())) then
      return false;
    end if;
    if v_item ? 'distance_m' and not (
         jsonb_typeof(v_item->'distance_m') = 'number'
         and (v_item->>'distance_m') ~ '^[0-9]+$'
         and (v_item->>'distance_m')::numeric between 1 and 10000000) then
      return false;
    end if;
    if v_item ? 'time_seconds' and not (
         jsonb_typeof(v_item->'time_seconds') = 'number'
         and (v_item->>'time_seconds') ~ '^[0-9]+$'
         and (v_item->>'time_seconds')::numeric between 1 and 2592000) then
      return false;
    end if;
  end loop;

  return true;
end;
$$;

alter table public.competitions
  add constraint competitions_segments_valid check (public.is_valid_segments(segments));

-- -----------------------------------------------------------------------------
-- 3. Permissões de coluna
--    A RLS decide QUAIS LINHAS; os GRANTs decidem QUAIS COLUNAS.
--    INSERT: athlete_id é obrigatório (a RLS exige que seja o próprio usuário).
--    UPDATE: athlete_id não pode mudar (a prova não troca de dono).
-- -----------------------------------------------------------------------------
revoke insert, update on public.competitions from anon, authenticated;

grant insert (
  athlete_id, name, sport, event_date, city, state, organizer,
  distance_label, distance_km, segments, finish_time_seconds,
  overall_position, overall_total, category_name, category_position, category_total,
  award, notes, is_public
) on public.competitions to authenticated;

grant update (
  name, sport, event_date, city, state, organizer,
  distance_label, distance_km, segments, finish_time_seconds,
  overall_position, overall_total, category_name, category_position, category_total,
  award, notes, is_public
) on public.competitions to authenticated;

-- Visitantes nunca escrevem; leitura continua liberada pela RLS.
revoke delete on public.competitions from anon;

-- -----------------------------------------------------------------------------
-- 4. Índice da listagem pública: provas públicas de um atleta, mais recentes primeiro
-- -----------------------------------------------------------------------------
create index if not exists competitions_public_athlete_date_idx
  on public.competitions (athlete_id, event_date desc)
  where is_public;
