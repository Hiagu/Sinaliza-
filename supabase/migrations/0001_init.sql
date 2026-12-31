-- =====================================================================
-- Sinaliza — schema inicial (Supabase: Postgres + PostGIS + Storage + RLS)
-- Execute no SQL Editor do Supabase ou via `supabase db push`.
-- Principios: sem PII do cidadao; anonimos so inserem; so gestor altera status.
-- =====================================================================

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Municipios atendidos (geofencing no servidor)
-- ---------------------------------------------------------------------
create table if not exists public.municipalities (
  id   text primary key,
  name text not null,
  uf   char(2) not null,
  geom geography(Polygon, 4326) not null
);

-- Poligonos simplificados (iguais a src/lib/municipalities.ts). Troque pelos limites do IBGE.
insert into public.municipalities (id, name, uf, geom) values
  ('teresina', 'Teresina', 'PI', st_geogfromtext('POLYGON((-42.88 -4.93,-42.68 -4.95,-42.64 -5.12,-42.70 -5.25,-42.86 -5.25,-42.84 -5.10,-42.90 -5.02,-42.88 -4.93))')),
  ('parnaiba', 'Parnaíba', 'PI', st_geogfromtext('POLYGON((-41.88 -2.82,-41.68 -2.82,-41.68 -3.02,-41.88 -3.02,-41.88 -2.82))')),
  ('picos',    'Picos',    'PI', st_geogfromtext('POLYGON((-41.55 -7.00,-41.40 -7.00,-41.40 -7.15,-41.55 -7.15,-41.55 -7.00))'))
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Gestores: usuarios do Supabase Auth autorizados a alterar status
-- (cadastre manualmente: insert into managers(user_id) values ('<uuid>');)
-- ---------------------------------------------------------------------
create table if not exists public.managers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.managers where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- Relatos
-- ---------------------------------------------------------------------
do $$ begin
  create type report_category as enum ('buraco','iluminacao','lixo','acessibilidade','dengue','outro');
exception when duplicate_object then null; end $$;

do $$ begin
  create type report_status as enum ('recebido','em_analise','resolvido');
exception when duplicate_object then null; end $$;

create table if not exists public.reports (
  id                   uuid primary key default gen_random_uuid(),
  protocol             text not null unique check (protocol ~ '^SNZ-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$'),
  category             report_category not null,
  status               report_status not null default 'recebido',
  lat                  double precision not null check (lat between -90 and 90),
  lng                  double precision not null check (lng between -180 and 180),
  geom                 geography(Point, 4326) generated always as (st_setsrid(st_makepoint(lng, lat), 4326)::geography) stored,
  municipality_id      text not null references public.municipalities(id),
  neighborhood         text check (char_length(neighborhood) <= 80),
  description          text not null default '' check (char_length(description) <= 500),
  photo_far_url        text,
  photo_near_url       text,
  resolved_photo_url   text,
  status_note          text check (char_length(status_note) <= 300),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  resolved_at          timestamptz,
  confirmations        integer not null default 0,
  last_confirmation_at timestamptz,
  validations_ok       integer not null default 0,
  validations_reopen   integer not null default 0,
  -- RF13: resolvido exige foto do local corrigido (garantido no banco)
  constraint resolved_requires_photo check (status <> 'resolvido' or resolved_photo_url is not null)
);

create index if not exists reports_geom_idx on public.reports using gist (geom);
create index if not exists reports_status_idx on public.reports (status, municipality_id, category);
create index if not exists reports_created_idx on public.reports (created_at desc);

create table if not exists public.status_events (
  id         bigint generated always as identity primary key,
  report_id  uuid not null references public.reports(id) on delete cascade,
  status     report_status not null,
  note       text,
  created_at timestamptz not null default now()
);
create index if not exists status_events_report_idx on public.status_events (report_id);

create table if not exists public.report_confirmations (
  id         bigint generated always as identity primary key,
  report_id  uuid not null references public.reports(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.report_validations (
  id         bigint generated always as identity primary key,
  report_id  uuid not null references public.reports(id) on delete cascade,
  ok         boolean not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Gatilhos
-- ---------------------------------------------------------------------

-- Insercao: valida geofencing, data e fotos; registra "Recebido"
create or replace function public.reports_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.municipalities m
    where m.id = new.municipality_id and st_covers(m.geom, st_setsrid(st_makepoint(new.lng, new.lat), 4326)::geography)
  ) then
    raise exception 'Localização fora dos municípios atendidos';
  end if;
  -- Data enviada pelo aparelho (fila offline) nao pode estar no futuro nem muito no passado
  if new.created_at > now() + interval '5 minutes' or new.created_at < now() - interval '30 days' then
    new.created_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function public.reports_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.status_events (report_id, status) values (new.id, 'recebido');
  return null;
end $$;

-- Atualizacao de status pelo gestor: registra linha do tempo
create or replace function public.reports_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.status is distinct from old.status then
    if new.status = 'resolvido' then
      new.resolved_at := now();
      new.validations_ok := 0;
      new.validations_reopen := 0;
    else
      new.resolved_at := null;
      new.resolved_photo_url := null;
    end if;
    insert into public.status_events (report_id, status, note) values (new.id, new.status, new.status_note);
  end if;
  return new;
end $$;

drop trigger if exists trg_reports_before_insert on public.reports;
create trigger trg_reports_before_insert before insert on public.reports
  for each row execute function public.reports_before_insert();
drop trigger if exists trg_reports_after_insert on public.reports;
create trigger trg_reports_after_insert after insert on public.reports
  for each row execute function public.reports_after_insert();
drop trigger if exists trg_reports_before_update on public.reports;
create trigger trg_reports_before_update before update on public.reports
  for each row execute function public.reports_before_update();

-- "Tambem vi isso": incrementa contador (security definer contorna a RLS de update)
create or replace function public.on_confirmation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.reports
     set confirmations = confirmations + 1, last_confirmation_at = now()
   where id = new.report_id and status <> 'resolvido';
  if not found then raise exception 'Relato inexistente ou já resolvido'; end if;
  return new;
end $$;
drop trigger if exists trg_on_confirmation on public.report_confirmations;
create trigger trg_on_confirmation before insert on public.report_confirmations
  for each row execute function public.on_confirmation();

-- Validacao comunitaria "Ficou bom" / "Voltou"
create or replace function public.on_validation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.reports
     set validations_ok = validations_ok + (case when new.ok then 1 else 0 end),
         validations_reopen = validations_reopen + (case when new.ok then 0 else 1 end)
   where id = new.report_id and status = 'resolvido';
  if not found then raise exception 'Relato ainda não foi resolvido'; end if;
  return new;
end $$;
drop trigger if exists trg_on_validation on public.report_validations;
create trigger trg_on_validation before insert on public.report_validations
  for each row execute function public.on_validation();

-- Deduplicacao (RF07): relatos abertos da mesma categoria num raio (padrao 30 m)
create or replace function public.nearby_open_reports(p_lat double precision, p_lng double precision, p_category report_category, p_radius_m integer default 30)
returns setof public.reports language sql stable as $$
  select * from public.reports
   where status <> 'resolvido' and category = p_category
     and st_dwithin(geom, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, least(p_radius_m, 100))
   order by geom <-> st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography
   limit 5;
$$;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.municipalities       enable row level security;
alter table public.managers             enable row level security;
alter table public.reports              enable row level security;
alter table public.status_events        enable row level security;
alter table public.report_confirmations enable row level security;
alter table public.report_validations   enable row level security;

drop policy if exists "municipios publicos" on public.municipalities;
create policy "municipios publicos" on public.municipalities for select using (true);

drop policy if exists "gestor ve a si mesmo" on public.managers;
create policy "gestor ve a si mesmo" on public.managers for select to authenticated using (user_id = auth.uid());

-- Leitura publica (nao ha PII nos relatos)
drop policy if exists "relatos publicos" on public.reports;
create policy "relatos publicos" on public.reports for select using (true);

-- Qualquer um insere relato VALIDO: campos de controle nao podem ser forjados
drop policy if exists "qualquer um relata" on public.reports;
create policy "qualquer um relata" on public.reports for insert to anon, authenticated with check (
  status = 'recebido'
  and confirmations = 0 and last_confirmation_at is null
  and validations_ok = 0 and validations_reopen = 0
  and resolved_photo_url is null and resolved_at is null and status_note is null
  and (photo_far_url is null or photo_far_url like '%/storage/v1/object/public/photos/reports/%')
  and (photo_near_url is null or photo_near_url like '%/storage/v1/object/public/photos/reports/%')
);

-- Somente gestor autenticado altera relatos (RF13)
drop policy if exists "gestor altera status" on public.reports;
create policy "gestor altera status" on public.reports for update to authenticated
  using (public.is_manager()) with check (public.is_manager());

drop policy if exists "linha do tempo publica" on public.status_events;
create policy "linha do tempo publica" on public.status_events for select using (true);

drop policy if exists "apoio anonimo" on public.report_confirmations;
create policy "apoio anonimo" on public.report_confirmations for insert to anon, authenticated with check (true);

drop policy if exists "validacao anonima" on public.report_validations;
create policy "validacao anonima" on public.report_validations for insert to anon, authenticated with check (true);

-- Gestor nao pode editar colunas sensiveis de contagem diretamente
revoke update on public.reports from anon, authenticated;
grant update (status, resolved_photo_url, status_note) on public.reports to authenticated;

-- ---------------------------------------------------------------------
-- Storage: bucket publico de fotos (somente imagens, max 2 MB)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 2097152, array['image/webp','image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "fotos publicas" on storage.objects;
create policy "fotos publicas" on storage.objects for select using (bucket_id = 'photos');

drop policy if exists "cidadao envia foto do relato" on storage.objects;
create policy "cidadao envia foto do relato" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = 'reports');

drop policy if exists "gestor envia foto de resolucao" on storage.objects;
create policy "gestor envia foto de resolucao" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = 'resolutions' and public.is_manager());
