-- KFYRA — PROPOSTA de correção RLS (companies, employees, company_memberships)
-- NÃO APLICAR sem: backup, leitura das policies atuais, revisão dos nomes de
-- colunas/papéis reais e teste com 2 empresas em ambiente de teste.
-- Problema (auditoria 2026-12-16): as 3 tabelas retornaram linhas sem login
-- usando a chave publishable. Objetivo: anon sem acesso; authenticated só
-- enxerga a própria empresa via company_memberships.
-- Colunas assumidas a partir do código: company_memberships(user_id,
-- company_id, role), employees(company_id, user_id), companies(id).
-- Papéis vistos no código: 'admin_empresa'. Ajustar lista de papéis de
-- gestão conforme o banco real (ex.: rh/gerente) antes de aplicar.

begin;

-- 1) Inventário obrigatório antes de qualquer alteração (rodar e guardar):
-- select schemaname, tablename, policyname, roles, cmd, qual, with_check
-- from pg_policies
-- where tablename in ('companies','employees','company_memberships')
-- order by tablename, policyname;

-- 2) Garantir RLS ligado
alter table public.companies enable row level security;
alter table public.employees enable row level security;
alter table public.company_memberships enable row level security;

-- 3) Remover acesso anônimo direto (ajustar se houver grant diferente)
revoke all on public.companies from anon;
revoke all on public.employees from anon;
revoke all on public.company_memberships from anon;

-- 4) Policies propostas (nomes novos; apagar policies permissivas antigas
--    somente após o inventário do passo 1 confirmar quais são)
create policy "kfyra_memberships_select_own"
  on public.company_memberships for select to authenticated
  using (user_id = auth.uid());

create policy "kfyra_companies_select_member"
  on public.companies for select to authenticated
  using (exists (
    select 1 from public.company_memberships m
    where m.company_id = companies.id and m.user_id = auth.uid()
  ));

create policy "kfyra_employees_select_company_or_self"
  on public.employees for select to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.company_memberships m
      where m.company_id = employees.company_id and m.user_id = auth.uid()
    )
  );

-- Escrita em employees/companies: restringir a papéis de gestão.
-- Confirmar papéis reais antes; exemplo só com admin_empresa:
create policy "kfyra_employees_write_admin"
  on public.employees for all to authenticated
  using (exists (
    select 1 from public.company_memberships m
    where m.company_id = employees.company_id
      and m.user_id = auth.uid() and m.role = 'admin_empresa'
  ))
  with check (exists (
    select 1 from public.company_memberships m
    where m.company_id = employees.company_id
      and m.user_id = auth.uid() and m.role = 'admin_empresa'
  ));

-- INSERT/UPDATE/DELETE em companies e company_memberships: preferir RPCs
-- existentes (ex.: create_company) com security definer revisado, em vez de
-- policy aberta. Não criar policy de escrita aqui sem mapear o fluxo.

commit;
