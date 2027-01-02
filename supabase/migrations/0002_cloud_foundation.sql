begin;

-- Retain identifiers and existing records from 0001; server-managed metadata is additive.
alter table public.projects
  add column created_at timestamptz not null default now(),
  add column updated_at timestamptz not null default now(),
  add column revision bigint not null default 0 check (revision >= 0),
  add column archived_at timestamptz,
  add constraint project_data_object check (jsonb_typeof(data) = 'object') not valid,
  add constraint project_catalog_metadata check (
    data - 'design' = '{}'::jsonb and (not (data ? 'design') or jsonb_typeof(data->'design') = 'string')
  ) not valid,
  add constraint project_title_length check (length(trim(title)) between 1 and 240) not valid;
create index projects_owner_updated_idx on public.projects (owner_id, updated_at desc, id);

alter table public.profiles
  add column created_at timestamptz not null default now(),
  add column updated_at timestamptz not null default now();

create function public.bump_project_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.id is distinct from old.id or new.owner_id is distinct from old.owner_id
     or new.created_at is distinct from old.created_at then
    raise exception 'immutable project identity' using errcode='42501';
  end if;
  new.updated_at := now();
  new.revision := old.revision + 1;
  return new;
end;
$$;
revoke all on function public.bump_project_revision() from public, anon, authenticated;
create trigger bump_project_revision before update on public.projects
  for each row execute function public.bump_project_revision();

create function public.touch_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.touch_profile() from public, anon, authenticated;
create trigger touch_profile before update on public.profiles
  for each row execute function public.touch_profile();

-- Unvalidated scientific and membership endpoints stay closed even when Auth is running.
do $$
declare t text;
begin
  foreach t in array array['profiles','projects','project_members','protocols','search_strategies',
    'references','screening_decisions','extraction_data','risk_assessments','meta_analyses',
    'documents','ai_interactions','audit_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated',t);
    if t not in ('profiles','projects') then
      execute format('drop policy if exists read_own on public.%I',t);
      execute format('drop policy if exists read_member on public.%I',t);
      execute format('drop policy if exists write_own on public.%I',t);
    end if;
  end loop;
end
$$;
drop policy manage on public.project_members;
drop policy self on public.project_members;
revoke all on function public.project_role(uuid) from public, anon, authenticated;
revoke all on function public.lock_scope() from public, anon, authenticated;

drop policy own on public.projects;
drop policy read_project on public.projects;
create policy project_owner_select on public.projects for select to authenticated
  using (owner_id = (select auth.uid()));
create policy project_owner_insert on public.projects for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy project_owner_update on public.projects for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy project_owner_delete on public.projects for delete to authenticated
  using (owner_id = (select auth.uid()));
grant select, delete on public.projects to authenticated;
grant insert(title, data) on public.projects to authenticated;
grant update(title, data, archived_at) on public.projects to authenticated;

drop policy personal on public.profiles;
create policy profile_owner_select on public.profiles for select to authenticated
 using (id = (select auth.uid()));
create policy profile_owner_insert on public.profiles for insert to authenticated
 with check (id = (select auth.uid()));
create policy profile_owner_update on public.profiles for update to authenticated
 using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profile_owner_delete on public.profiles for delete to authenticated
 using (id = (select auth.uid()));
grant select, delete on public.profiles to authenticated;
grant insert(id, data) on public.profiles to authenticated;
grant update(data) on public.profiles to authenticated;

commit;
