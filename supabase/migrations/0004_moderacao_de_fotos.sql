-- =====================================================================
-- Sinaliza — moderacao de fotos
-- A foto do morador entra num bucket PRIVADO e so vira publica quando o gestor libera.
-- =====================================================================

alter table public.reports
  add column if not exists photo_status text check (photo_status in ('pendente', 'liberada', 'recusada')),
  add column if not exists photo_refusal_reason text check (char_length(photo_refusal_reason) <= 200),
  add column if not exists photo_reports integer not null default 0;

-- Fotos enviadas antes desta regra ja eram publicas
update public.reports set photo_status = 'liberada'
 where photo_status is null and (photo_far_path is not null or photo_near_path is not null);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
select 'photos-pending', 'photos-pending', false, file_size_limit, allowed_mime_types
  from storage.buckets where id = 'photos'
on conflict (id) do nothing;

create or replace function public.pending_photo_exists(p_path text)
returns boolean language sql stable security definer set search_path = public, storage as $$
  select p_path is null or exists (select 1 from storage.objects where bucket_id = 'photos-pending' and name = p_path);
$$;
revoke execute on function public.pending_photo_exists(text) from public, anon, authenticated;

create or replace function public.reports_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.municipalities m
    where m.id = new.municipality_id and st_covers(m.geom, st_setsrid(st_makepoint(new.lng, new.lat), 4326)::geography)
  ) then
    raise exception 'Localização fora dos municípios atendidos';
  end if;
  if not public.pending_photo_exists(new.photo_far_path) or not public.pending_photo_exists(new.photo_near_path) then
    raise exception 'Foto não encontrada no armazenamento';
  end if;
  -- Quem envia nao escolhe a situacao da foto
  new.photo_status := case when new.photo_far_path is null and new.photo_near_path is null then null else 'pendente' end;
  new.photo_refusal_reason := null;
  new.photo_reports := 0;
  if new.created_at > now() + interval '5 minutes' or new.created_at < now() - interval '30 days' then
    new.created_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Envio do morador passa a ir so para a area privada
drop policy if exists "cidadao envia foto do relato" on storage.objects;
create policy "cidadao envia foto do relato" on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'photos-pending'
    and name ~ '^reports/SNZ-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}/(longe|perto)\.(webp|jpg)$'
  );

drop policy if exists "gestor modera fotos" on storage.objects;
create policy "gestor modera fotos" on storage.objects for all to authenticated
  using (bucket_id in ('photos', 'photos-pending') and public.is_manager())
  with check (bucket_id in ('photos', 'photos-pending') and public.is_manager());

-- Denuncia de foto (anonima, com o mesmo limite dos apoios)
create table if not exists public.photo_flags (
  id         bigint generated always as identity primary key,
  report_id  uuid not null references public.reports(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.photo_flags enable row level security;
drop policy if exists "denuncia anonima" on public.photo_flags;
create policy "denuncia anonima" on public.photo_flags for insert to anon, authenticated with check (true);
revoke select, update, delete, truncate, references, trigger on public.photo_flags from anon, authenticated;

create or replace function public.on_photo_flag()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.photo_flags
       where report_id = new.report_id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Muitas denúncias em pouco tempo. Tente novamente mais tarde.';
  end if;
  update public.reports set photo_reports = photo_reports + 1
   where id = new.report_id and photo_status = 'liberada';
  new.created_at := now();
  return new;
end $$;
drop trigger if exists trg_on_photo_flag on public.photo_flags;
create trigger trg_on_photo_flag before insert on public.photo_flags
  for each row execute function public.on_photo_flag();

grant update (photo_status, photo_refusal_reason, photo_reports, photo_far_path, photo_near_path, description)
  on public.reports to authenticated;
