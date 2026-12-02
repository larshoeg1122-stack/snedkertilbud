-- Snedkertilbud: grundskema
-- Hver bruger (værksted) har ét workspace med katalog og satser,
-- og en række projekter. Al adgang er begrænset til ejeren via RLS.

create extension if not exists pgcrypto;

-- Katalog: materialer, frontmodeller, prisliste og satser gemmes som jsonb,
-- så de kan udvides uden migrationer.
create table public.workspaces (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null unique references auth.users(id) on delete cascade default auth.uid(),
  materials    jsonb not null default '[]'::jsonb,
  front_models jsonb not null default '[]'::jsonb,
  prices       jsonb not null default '[]'::jsonb,
  settings     jsonb not null default '{}'::jsonb,
  inbox_token  text  not null unique default encode(gen_random_bytes(18), 'hex'),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Et projekt = én kundehenvendelse med kunde, status og linjer.
create table public.projects (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users(id) on delete cascade default auth.uid(),
  status     smallint not null default 0,
  customer   jsonb not null default '{}'::jsonb,
  lines      jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_owner_idx on public.projects(owner_id, updated_at desc);

-- Mails til henvendelses-indbakken. Indsættes af edge-funktionen inbound-email.
create table public.inbox_mails (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  from_name   text,
  from_email  text,
  subject     text,
  body        text,
  received_at timestamptz not null default now(),
  project_id  uuid references public.projects(id) on delete set null
);
create index inbox_mails_owner_idx on public.inbox_mails(owner_id, received_at desc);

-- updated_at
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger workspaces_touch before update on public.workspaces
  for each row execute function public.touch_updated_at();
create trigger projects_touch before update on public.projects
  for each row execute function public.touch_updated_at();

-- Row Level Security: kun ejeren ser og ændrer sine data
alter table public.workspaces  enable row level security;
alter table public.projects    enable row level security;
alter table public.inbox_mails enable row level security;

create policy "own workspace" on public.workspaces
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "own projects" on public.projects
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "read own mails" on public.inbox_mails
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "update own mails" on public.inbox_mails
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "delete own mails" on public.inbox_mails
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Nye mails vises live i appen
alter publication supabase_realtime add table public.inbox_mails;
