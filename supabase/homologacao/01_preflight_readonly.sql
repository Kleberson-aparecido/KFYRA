-- KFYRA — PREFLIGHT SOMENTE LEITURA. Rodar no SQL Editor do projeto oficial
-- (guiadodxikdvsfrhedls) e guardar a saída antes de qualquer migration.
-- Não altera nada. Não cole segredos nem dados pessoais no relatório.

-- 1) RLS ligado por tabela?
select c.relname as tabela, c.relrowsecurity as rls_ligado, c.relforcerowsecurity as rls_forcado
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'companies','employees','company_memberships','departamentos',
    'employee_requests','attendance_records','employee_absences',
    'overtime_records','employee_private_data','platform_incidents',
    'finance_entries','assistant_conversations','assistant_messages',
    'internal_access_grants','subscription_plans','asaas_webhook_events'
  )
order by c.relname;

-- 2) Policies atuais (permissivas antigas combinam com OR e anulam propostas).
select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname in ('public','storage')
order by schemaname, tablename, policyname;

-- 3) Grants para anon/authenticated nas tabelas críticas.
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon','authenticated')
  and table_name in (
    'companies','employees','company_memberships','departamentos',
    'employee_requests','attendance_records','employee_absences',
    'overtime_records','employee_private_data','platform_incidents'
  )
order by table_name, grantee, privilege_type;

-- 4) Colunas reais usadas pelas propostas (conferir nomes/tipos).
select table_name, column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'companies','employees','company_memberships','departamentos',
    'employee_requests','attendance_records','employee_absences',
    'overtime_records','employee_private_data','platform_incidents'
  )
order by table_name, ordinal_position;

-- 5) Funções SECURITY DEFINER expostas (revisar search_path e grants).
select p.proname as funcao,
       pg_get_function_identity_arguments(p.oid) as argumentos,
       p.prosecdef as security_definer,
       p.proconfig as config
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

-- 6) Buckets de storage (print de chamado e documentos não podem ser públicos).
select id, name, public from storage.buckets order by id;
