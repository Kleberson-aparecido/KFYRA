-- ROLLBACK da proposta RLS — usar só se a migration proposta tiver sido
-- aplicada e precisar reverter. Restaurar também as policies antigas a
-- partir do inventário guardado antes da aplicação (pg_policies).
begin;
drop policy if exists "kfyra_memberships_select_own" on public.company_memberships;
drop policy if exists "kfyra_companies_select_member" on public.companies;
drop policy if exists "kfyra_employees_select_company_or_self" on public.employees;
drop policy if exists "kfyra_employees_write_admin" on public.employees;
-- Grants anon NÃO são restaurados aqui de propósito: reabrir leitura
-- anônima é decisão de segurança do dono, não rollback automático.
commit;
