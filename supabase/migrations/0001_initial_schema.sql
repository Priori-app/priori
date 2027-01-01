begin;
create table public.profiles(id uuid primary key references auth.users, data jsonb not null default '{}');
create table public.projects(id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users, title text not null check(length(trim(title))>0), data jsonb not null default '{}');
create table public.project_members(project_id uuid references public.projects on delete cascade,user_id uuid references auth.users,role text not null check(role in ('admin','reviewer','reader')),primary key(project_id,user_id));
create function public.project_role(pid uuid) returns text language sql stable security definer set search_path='' as $$
 select case when exists(select from public.projects where id=pid and owner_id=auth.uid()) then 'owner' else (select role from public.project_members where project_id=pid and user_id=auth.uid()) end
$$;
revoke all on function public.project_role(uuid) from public;
grant execute on function public.project_role(uuid) to authenticated;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
create policy personal on public.profiles for all to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy own on public.projects for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy read_project on public.projects for select to authenticated using(public.project_role(id) is not null);
create policy manage on public.project_members for all to authenticated using(public.project_role(project_id)='owner') with check(public.project_role(project_id)='owner');
create policy self on public.project_members for select to authenticated using(user_id=auth.uid());
create function public.lock_scope() returns trigger language plpgsql set search_path='' as $$
begin
 if new.project_id<>old.project_id or new.author_id<>old.author_id or new.id<>old.id then raise exception 'immutable scope'; end if;
 return new;
end $$;
do $$
declare t text;
begin
 foreach t in array array['protocols','search_strategies','references','screening_decisions','extraction_data','risk_assessments','meta_analyses','documents','ai_interactions','audit_logs'] loop
 execute format('create table public.%I(id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects on delete cascade, author_id uuid not null default auth.uid() references auth.users, created_at timestamptz not null default now(), data jsonb not null)',t);
 execute format('create index on public.%I(project_id,created_at,id)',t);
 execute format('alter table public.%I enable row level security',t);
 execute format('create trigger lock_scope before update on public.%I for each row execute function public.lock_scope()',t);
 if t in ('screening_decisions','ai_interactions') then
 execute format('create policy read_own on public.%I for select to authenticated using(author_id=auth.uid() and public.project_role(project_id) is not null)',t);
 else
 execute format('create policy read_member on public.%I for select to authenticated using(public.project_role(project_id) is not null)',t);
 end if;
 if t <> 'audit_logs' then
 execute format('create policy write_own on public.%I for all to authenticated using(author_id=auth.uid() and public.project_role(project_id) in (''owner'',''admin'',''reviewer'')) with check(author_id=auth.uid() and public.project_role(project_id) in (''owner'',''admin'',''reviewer''))',t);
 end if;
 end loop;
end $$;
commit;
