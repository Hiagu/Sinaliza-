-- =====================================================================
-- Sinaliza — endurecimento de seguranca (auditoria #21)
-- 1. Fotos: guarda apenas o CAMINHO no Storage (nunca URL livre), validado no banco
-- 2. Storage: nomes de arquivo restritos por padrao
-- 3. Limite de apoios/validacoes por relato por minuto
-- 4. Revoga privilegios padrao desnecessarios
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Caminhos de foto em vez de URLs
-- ---------------------------------------------------------------------
alter table public.reports rename column photo_far_url to photo_far_path;
alter table public.reports rename column photo_near_url to photo_near_path;
alter table public.reports rename column resolved_photo_url to resolved_photo_path;

-- Converte dados antigos (se houver) de URL para caminho
update public.reports set
  photo_far_path = substring(photo_far_path from '/photos/(.+)$'),
  photo_near_path = substring(photo_near_path from '/photos/(.+)$'),
  resolved_photo_path = substring(resolved_photo_path from '/photos/(.+)$')
where photo_far_path like 'http%' or photo_near_path like 'http%' or resolved_photo_path like 'http%';

alter table public.reports
  add constraint photo_far_path_format check (photo_far_path is null or photo_far_path ~ ('^reports/' || protocol || '/longe\.(webp|jpg)$')),
  add constraint photo_near_path_format check (photo_near_path is null or photo_near_path ~ ('^reports/' || protocol || '/perto\.(webp|jpg)$')),
  add constraint resolved_photo_path_format check (resolved_photo_path is null or resolved_photo_path ~ ('^resolutions/' || id::text || '/[0-9]{1,16}\.(webp|jpg)$'));

create or replace function public.photo_exists(p_path text)
returns boolean language sql stable security definer set search_path = public, storage as $$
  select p_path is null or exists (select 1 from storage.objects where bucket_id = 'photos' and name = p_path);
$$;
revoke execute on function public.photo_exists(text) from public, anon, authenticated;

create or replace function public.reports_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.municipalities m
    where m.id = new.municipality_id and st_covers(m.geom, st_setsrid(st_makepoint(new.lng, new.lat), 4326)::geography)
  ) then
    raise exception 'Localização fora dos municípios atendidos';
  end if;
  if not public.photo_exists(new.photo_far_path) or not public.photo_exists(new.photo_near_path) then
    raise exception 'Foto não encontrada no armazenamento';
  end if;
  if new.created_at > now() + interval '5 minutes' or new.created_at < now() - interval '30 days' then
    new.created_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function public.reports_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.status is distinct from old.status then
    if new.status = 'resolvido' then
      if not public.photo_exists(new.resolved_photo_path) then
        raise exception 'Foto de resolução não encontrada no armazenamento';
      end if;
      new.resolved_at := now();
      new.validations_ok := 0;
      new.validations_reopen := 0;
    else
      new.resolved_at := null;
      new.resolved_photo_path := null;
    end if;
    insert into public.status_events (report_id, status, note) values (new.id, new.status, new.status_note);
  end if;
  return new;
end $$;

drop policy if exists "qualquer um relata" on public.reports;
create policy "qualquer um relata" on public.reports for insert to anon, authenticated with check (
  status = 'recebido'
  and confirmations = 0 and last_confirmation_at is null
  and validations_ok = 0 and validations_reopen = 0
  and resolved_photo_path is null and resolved_at is null and status_note is null
);

-- ---------------------------------------------------------------------
-- 2. Storage: nomes restritos
-- ---------------------------------------------------------------------
drop policy if exists "cidadao envia foto do relato" on storage.objects;
create policy "cidadao envia foto do relato" on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'photos'
    and name ~ '^reports/SNZ-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}/(longe|perto)\.(webp|jpg)$'
  );

drop policy if exists "gestor envia foto de resolucao" on storage.objects;
create policy "gestor envia foto de resolucao" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and name ~ '^resolutions/[0-9a-f-]{36}/[0-9]{1,16}\.(webp|jpg)$'
    and public.is_manager()
  );

-- ---------------------------------------------------------------------
-- 3. Limite de apoios e validacoes (evita inflar a prioridade em massa)
-- ---------------------------------------------------------------------
create index if not exists report_confirmations_recent_idx on public.report_confirmations (report_id, created_at desc);
create index if not exists report_validations_recent_idx on public.report_validations (report_id, created_at desc);

create or replace function public.on_confirmation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.report_confirmations
       where report_id = new.report_id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Muitos apoios em pouco tempo. Tente novamente mais tarde.';
  end if;
  update public.reports
     set confirmations = confirmations + 1, last_confirmation_at = now()
   where id = new.report_id and status <> 'resolvido';
  if not found then raise exception 'Relato inexistente ou já resolvido'; end if;
  new.created_at := now();
  return new;
end $$;

create or replace function public.on_validation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.report_validations
       where report_id = new.report_id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Muitas respostas em pouco tempo. Tente novamente mais tarde.';
  end if;
  update public.reports
     set validations_ok = validations_ok + (case when new.ok then 1 else 0 end),
         validations_reopen = validations_reopen + (case when new.ok then 0 else 1 end)
   where id = new.report_id and status = 'resolvido';
  if not found then raise exception 'Relato ainda não foi resolvido'; end if;
  new.created_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 4. Privilegios minimos
-- ---------------------------------------------------------------------
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke delete on public.reports from anon, authenticated;
revoke update, delete on public.status_events, public.report_confirmations, public.report_validations,
  public.municipalities, public.managers from anon, authenticated;
revoke insert on public.status_events, public.municipalities, public.managers from anon, authenticated;
grant update (status, resolved_photo_path, status_note) on public.reports to authenticated;
