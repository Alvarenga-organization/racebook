-- =============================================================================
-- RACEBOOK — Treinos (Etapa 7)
--
-- 1. Novos campos: título e esforço percebido (1 a 10).
-- 2. Limites de data, distância e duração.
-- 3. Fotos de treino restritas a {id}/training/, conferidas no Storage,
--    até 6 por treino.
-- 4. Permissões de coluna em trainings e training_photos.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1–2. Campos e limites
-- -----------------------------------------------------------------------------
alter table public.trainings
  add column if not exists title text,
  add column if not exists perceived_effort smallint;

alter table public.trainings
  add constraint trainings_title_len check (title is null or char_length(title) between 2 and 100),
  add constraint trainings_effort_range check (perceived_effort is null or perceived_effort between 1 and 10),
  add constraint trainings_date_range check (training_date between date '1950-01-01' and date '2100-12-31'),
  add constraint trainings_distance_max check (distance_km is null or distance_km <= 1000),
  -- até 48 horas
  add constraint trainings_duration_max check (duration_seconds is null or duration_seconds <= 172800);

-- -----------------------------------------------------------------------------
-- 3. Fotos de treino
-- -----------------------------------------------------------------------------
alter table public.training_photos drop constraint if exists training_photos_path_owner;
alter table public.training_photos
  add constraint training_photos_path_owner
    check (starts_with(storage_path, athlete_id::text || '/training/'));

create or replace function public.check_training_photo_file()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.training_photos where training_id = new.training_id) >= 6 then
    raise exception 'photo_limit' using errcode = '23514';
  end if;
  perform public.assert_media_image(new.storage_path, new.athlete_id::text || '/training');
  return new;
end;
$$;

drop trigger if exists training_photos_file_check on public.training_photos;
create trigger training_photos_file_check
  before insert on public.training_photos
  for each row execute function public.check_training_photo_file();

revoke execute on function public.check_training_photo_file() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. Permissões de coluna
-- -----------------------------------------------------------------------------
revoke insert, update on public.trainings from anon, authenticated;
revoke delete on public.trainings from anon;
grant insert (athlete_id, sport, training_date, title, distance_km, duration_seconds, perceived_effort, notes, is_public)
  on public.trainings to authenticated;
grant update (sport, training_date, title, distance_km, duration_seconds, perceived_effort, notes, is_public)
  on public.trainings to authenticated;

revoke insert, update on public.training_photos from anon, authenticated;
revoke delete on public.training_photos from anon;
grant insert (athlete_id, training_id, storage_path, caption) on public.training_photos to authenticated;
grant update (caption) on public.training_photos to authenticated;

-- Listagem pública de treinos (somente públicos), mais recentes primeiro.
create index if not exists trainings_public_athlete_date_idx
  on public.trainings (athlete_id, training_date desc)
  where is_public;
