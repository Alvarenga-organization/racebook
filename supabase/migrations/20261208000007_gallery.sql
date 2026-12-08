-- =============================================================================
-- RACEBOOK — Galeria de conquistas (Etapa 6)
--
-- 1. Fotos da galeria restritas a {id}/gallery/{uuid}.{jpg|png|webp} e
--    conferidas no Storage (existência, tipo e tamanho) ao gravar.
-- 2. Permissões de coluna: o caminho do arquivo e o dono não mudam depois
--    de gravados; o atleta edita só tipo, legenda, prova, visibilidade e ordem.
-- 3. Limite de 500 fotos por atleta.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Pasta e conferência do arquivo
-- -----------------------------------------------------------------------------
alter table public.competition_photos drop constraint if exists competition_photos_path_owner;
alter table public.competition_photos
  add constraint competition_photos_path_owner
    check (starts_with(storage_path, athlete_id::text || '/gallery/'));

-- Função genérica: confere um arquivo de imagem recém-enviado ao bucket "media".
-- SECURITY DEFINER para ler os metadados de storage.objects. Só valida (não expõe dados).
create or replace function public.assert_media_image(p_path text, p_folder_prefix text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_mime text;
  v_size bigint;
  v_ext  text;
begin
  if p_path is null or p_path !~ ('^' || p_folder_prefix ||
       '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$') then
    raise exception 'invalid_path' using errcode = '22023';
  end if;

  select o.metadata->>'mimetype', nullif(o.metadata->>'size', '')::bigint
    into v_mime, v_size
    from storage.objects o
   where o.bucket_id = 'media' and o.name = p_path;
  if not found then
    raise exception 'file_not_found' using errcode = 'P0002';
  end if;

  v_ext := substring(p_path from '\.([a-z]+)$');
  if v_mime is distinct from (case v_ext when 'jpg' then 'image/jpeg' when 'png' then 'image/png'
                                         when 'webp' then 'image/webp' end) then
    raise exception 'invalid_file_type' using errcode = '22023';
  end if;
  if v_size is null or v_size <= 0 or v_size > 5 * 1024 * 1024 then
    raise exception 'invalid_file_size' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.assert_media_image(text, text) from public, anon, authenticated;

create or replace function public.check_gallery_photo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    -- Limite por atleta (evita abuso do armazenamento).
    if (select count(*) from public.competition_photos where athlete_id = new.athlete_id) >= 500 then
      raise exception 'photo_limit' using errcode = '23514';
    end if;
    perform public.assert_media_image(new.storage_path, new.athlete_id::text || '/gallery');
  end if;
  return new;
end;
$$;

drop trigger if exists competition_photos_file_check on public.competition_photos;
create trigger competition_photos_file_check
  before insert on public.competition_photos
  for each row execute function public.check_gallery_photo();

revoke execute on function public.check_gallery_photo() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. Permissões de coluna
-- -----------------------------------------------------------------------------
revoke insert, update on public.competition_photos from anon, authenticated;
revoke delete on public.competition_photos from anon;

grant insert (athlete_id, competition_id, storage_path, kind, caption, is_public, sort_order)
  on public.competition_photos to authenticated;
grant update (competition_id, kind, caption, is_public, sort_order)
  on public.competition_photos to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Índice da galeria pública
-- -----------------------------------------------------------------------------
create index if not exists competition_photos_public_idx
  on public.competition_photos (athlete_id, created_at desc)
  where is_public;
