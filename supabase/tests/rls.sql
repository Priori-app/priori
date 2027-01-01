begin;
do $$
begin
 if (select count(*) from pg_class where relnamespace='public'::regnamespace and relrowsecurity and relname in ('profiles','projects','project_members','protocols','search_strategies','references','screening_decisions','extraction_data','risk_assessments','meta_analyses','documents','ai_interactions','audit_logs'))<>13 then raise exception 'RLS incompleta';end if;
end $$;
set local role anon;
do $$ begin
 if exists(select from public.projects) then raise exception 'projetos públicos';end if;
end $$;
rollback;
