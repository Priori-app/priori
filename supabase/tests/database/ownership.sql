begin;
select '1..1' as tap;

insert into auth.users(id) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into public.projects(id,owner_id,title)
values ('bbbbbbbb-0000-4000-8000-bbbbbbbbbbbb','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','B');

do $$
declare
  names text[] := array['profiles','projects','project_members','protocols','search_strategies','references',
     'screening_decisions','extraction_data','risk_assessments','meta_analyses','documents','ai_interactions','audit_logs'];
begin
  if (select count(*) from pg_class where relnamespace='public'::regnamespace
      and relrowsecurity and relname=any(names)) <> 13 then
    raise exception 'expected RLS on all thirteen tables';
  end if;
  if exists(select 1 from unnest(names) n where has_table_privilege('anon',format('public.%I',n),'SELECT,INSERT,UPDATE,DELETE')) then
    raise exception 'unexpected anonymous table privileges';
  end if;
  if exists(select 1 from unnest(names) n where n not in ('projects','profiles')
     and (has_table_privilege('authenticated',format('public.%I',n),'SELECT,INSERT,UPDATE,DELETE')
       or has_any_column_privilege('authenticated',format('public.%I',n),'SELECT,INSERT,UPDATE'))) then
    raise exception 'unexpected scientific or membership privileges';
  end if;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform id from public.projects where id='bbbbbbbb-0000-4000-8000-bbbbbbbbbbbb';
    raise exception 'anonymous selected a private endpoint';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
do $$
declare
  mine uuid;
  item public.projects;
  foreign_project uuid := 'bbbbbbbb-0000-4000-8000-bbbbbbbbbbbb';
  other_user uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
begin
  insert into public.projects(title,data) values ('A','{"design":"Revisão sistemática"}') returning id into mine;
  select * into item from public.projects where id=mine;
  if not found or item.owner_id is distinct from auth.uid() or item.revision<>0 then raise exception 'own create/read failed'; end if;
  update public.projects set title='A editado',archived_at=now() where id=mine returning * into item;
  if not found or item.revision<>1 or item.archived_at is null then raise exception 'own update failed'; end if;

  if exists(select 1 from public.projects where id=foreign_project) then raise exception 'cross-account read'; end if;
  update public.projects set title='invalid' where id=foreign_project;
  if found then raise exception 'cross-account update'; end if;
  delete from public.projects where id=foreign_project;
  if found then raise exception 'cross-account delete'; end if;
  begin
    update public.projects set owner_id=other_user where id=mine;
    raise exception 'owner must be immutable';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.projects(owner_id,title) values(other_user,'invalid');
    raise exception 'foreign owner insert';
  exception when insufficient_privilege then null; end;
  begin
    update public.projects set revision=0 where id=mine;
    raise exception 'revision must be server-managed';
  exception when insufficient_privilege then null; end;
  begin
    update public.projects set data='{"document":"unexpected"}' where id=mine;
    raise exception 'the metadata endpoint accepted unrelated fields';
  exception when check_violation then null; end;
  begin
    insert into public.project_members(project_id,user_id,role) values(foreign_project,auth.uid(),'admin');
    raise exception 'unexpected membership grant';
  exception when insufficient_privilege then null; end;

  insert into public.profiles(id,data) values (auth.uid(),'{"private":true}');
  begin
    insert into public.profiles(id,data) values (other_user,'{}');
    raise exception 'cross-account profile insert';
  exception when insufficient_privilege then null; end;
  update public.profiles set data='{"private":false}' where id=auth.uid();
  if not found then raise exception 'own profile update failed'; end if;
  delete from public.projects where id=mine;
  if not found then raise exception 'own delete failed'; end if;
  insert into public.projects(title) values ('A local test');
end;
$$;

set local request.jwt.claim.sub = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
do $$
begin
  if (select count(*) from public.projects)<>1 then raise exception 'incorrect account scope'; end if;
  update public.projects set title='B editado' where id='bbbbbbbb-0000-4000-8000-bbbbbbbbbbbb';
  if not found then raise exception 'B cannot update own project'; end if;
  if exists(select 1 from public.profiles) then raise exception 'other profile exposed'; end if;
end;
$$;
reset role;
select 'ok 1 - cloud ownership and permissions' as tap;
rollback;
