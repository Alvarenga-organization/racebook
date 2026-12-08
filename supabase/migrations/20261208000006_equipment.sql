-- =============================================================================
-- RACEBOOK — Equipamentos (Etapa 5)
--
-- 1. Novos campos e limites em equipment (marca, modelo, "aposentado").
-- 2. Foto do equipamento restrita a {id}/equipment/{uuid}.{jpg|png|webp},
--    conferida no Storage (existência, tipo e tamanho) ao gravar.
-- 3. Permissões de coluna em equipment e competition_equipment.
-- 4. set_competition_equipment(): troca, numa transação, a lista de
--    equipamentos usados em uma prova.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Campos e limites
-- -----------------------------------------------------------------------------
alter table public.equipment
  add column if not exists retired boolean not null default false;

alter table public.equipment
  add constraint equipment_brand_len check (brand is null or char_length(brand) between 1 and 60),
  add constraint equipment_model_len check (model is null or char_length(model) between 1 and 80);

-- -----------------------------------------------------------------------------
-- 2. Foto: só na pasta {id}/equipment/ (substitui a regra genérica da 000003)
-- -----------------------------------------------------------------------------
alter table public.equipment drop constraint if exists equipment_photo_path_owner;
alter table public.equipment
  add constraint equipment_photo_path_owner
    check (photo_path is null or starts_with(photo_path, athlete_id::text || '/equipment/'));

-- Ao gravar uma foto nova, confere o arquivo no Storage.
-- SECURITY DEFINER para ler os metadados de storage.objects; o caminho já está
-- preso à pasta do dono pela restrição acima e a linha é do usuário pela RLS.
create or replace function public.check_equipment_photo()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_mime text;
  v_size bigint;
  v_ext  text;
begin
  if new.photo_path is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.photo_path is not distinct from old.photo_path then
    return new;
  end if;

  if new.photo_path !~ ('^' || new.athlete_id::text ||
       '/equipment/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$') then
    raise exception 'invalid_path' using errcode = '22023';
  end if;

  select o.metadata->>'mimetype', nullif(o.metadata->>'size', '')::bigint
    into v_mime, v_size
    from storage.objects o
   where o.bucket_id = 'media' and o.name = new.photo_path;
  if not found then
    raise exception 'file_not_found' using errcode = 'P0002';
  end if;

  v_ext := substring(new.photo_path from '\.([a-z]+)$');
  if v_mime is distinct from (case v_ext when 'jpg' then 'image/jpeg' when 'png' then 'image/png'
                                         when 'webp' then 'image/webp' end) then
    raise exception 'invalid_file_type' using errcode = '22023';
  end if;
  if v_size is null or v_size <= 0 or v_size > 5 * 1024 * 1024 then
    raise exception 'invalid_file_size' using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists equipment_photo_check on public.equipment;
create trigger equipment_photo_check
  before insert or update of photo_path on public.equipment
  for each row execute function public.check_equipment_photo();

revoke execute on function public.check_equipment_photo() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. Permissões de coluna
-- -----------------------------------------------------------------------------
revoke insert, update on public.equipment from anon, authenticated;
revoke delete on public.equipment from anon;

grant insert (athlete_id, name, category, brand, model, photo_path, description, retired)
  on public.equipment to authenticated;
grant update (name, category, brand, model, photo_path, description, retired)
  on public.equipment to authenticated;

-- Vínculos: só inserir e excluir (não há o que editar em um vínculo).
revoke insert, update, delete on public.competition_equipment from anon, authenticated;
grant insert (competition_id, equipment_id) on public.competition_equipment to authenticated;
grant delete on public.competition_equipment to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Lista de equipamentos de uma prova, trocada de uma vez
--    SECURITY INVOKER: a RLS garante que prova e equipamentos são do usuário.
-- -----------------------------------------------------------------------------
create or replace function public.set_competition_equipment(p_competition_id uuid, p_equipment_ids uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ids uuid[] := coalesce(p_equipment_ids, '{}');
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if cardinality(v_ids) > 30 then
    raise exception 'too_many_equipment' using errcode = '22023';
  end if;
  if not exists (select 1 from public.competitions where id = p_competition_id and athlete_id = v_uid) then
    raise exception 'competition_not_found' using errcode = 'P0002';
  end if;
  if exists (select 1 from unnest(v_ids) i
             where not exists (select 1 from public.equipment e where e.id = i and e.athlete_id = v_uid)) then
    raise exception 'equipment_not_found' using errcode = 'P0002';
  end if;

  delete from public.competition_equipment
   where competition_id = p_competition_id and not (equipment_id = any (v_ids));

  insert into public.competition_equipment (competition_id, equipment_id)
  select p_competition_id, i from (select distinct unnest(v_ids) as i) x
  on conflict do nothing;
end;
$$;

revoke execute on function public.set_competition_equipment(uuid, uuid[]) from public, anon;
grant  execute on function public.set_competition_equipment(uuid, uuid[]) to authenticated;
