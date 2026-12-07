-- Flere snedkerier pr. bruger: hvert workspace er ét snedkeri med egen prisliste, egne projekter og egen indbakke.
-- Eksisterende projekter og mails knyttes til brugerens nuværende (eneste) workspace.

alter table public.workspaces drop constraint if exists workspaces_owner_id_key;
create index if not exists workspaces_owner_idx on public.workspaces(owner_id, created_at);

alter table public.projects add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.inbox_mails add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;

update public.projects p set workspace_id = w.id
  from public.workspaces w where p.workspace_id is null and w.owner_id = p.owner_id;
update public.inbox_mails m set workspace_id = w.id
  from public.workspaces w where m.workspace_id is null and w.owner_id = m.owner_id;

create index if not exists projects_ws_idx on public.projects(workspace_id, updated_at desc);
create index if not exists inbox_mails_ws_idx on public.inbox_mails(workspace_id, received_at desc);

-- Et projekt må kun lægges i et snedkeri, man selv ejer.
drop policy if exists "own projects" on public.projects;
create policy "own projects" on public.projects
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (workspace_id is null or exists (
      select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = (select auth.uid())
    ))
  );
