-- PROPOSTA — NÃO APLICAR EM PRODUÇÃO sem backup, ambiente de teste,
-- inventário das policies atuais e validação empresas A×B / perfis.
-- Financeiro KFYRA: lançamentos isolados por empresa; acesso apenas
-- administrador, financeiro e contabilidade da própria empresa.

create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  created_by uuid not null default auth.uid(),
  entry_type text not null check (entry_type in ('receber','pagar')),
  description text not null check (char_length(description) between 1 and 120),
  amount numeric(14,2) not null check (amount > 0),
  due_date date not null,
  cost_center text check (char_length(coalesce(cost_center,'')) <= 60),
  status text not null default 'aberto' check (status in ('aberto','pago','cancelado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.finance_entries enable row level security;

-- TODO validar nomes reais de company_memberships/role e função de perfil
-- antes de aplicar. Exemplo de intenção (ajustar ao schema real):
-- create policy finance_select_own_company on public.finance_entries
--   for select to authenticated using (
--     exists (select 1 from public.company_memberships m
--       where m.company_id = finance_entries.company_id
--         and m.user_id = auth.uid()
--         and m.role in ('admin_empresa','financeiro','contabilidade')));
-- Repetir para insert/update/delete com with check equivalente.
-- Anônimo: nenhuma policy (sem leitura/escrita).
