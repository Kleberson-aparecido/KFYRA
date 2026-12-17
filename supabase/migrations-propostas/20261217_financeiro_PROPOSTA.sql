-- PROPOSTA — NÃO APLICAR EM PRODUÇÃO sem backup, ambiente de teste,
-- inventário das policies atuais e validação empresas A×B / perfis.
-- Pré-requisito: aplicar antes a proposta de hierarquia que cria
-- public.kfyra_current_profile(company_id). Financeiro KFYRA: lançamentos
-- isolados por empresa; acesso apenas administrador, financeiro e
-- contabilidade da própria empresa. RH/supervisor/gerente/colaborador: nada.

begin;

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

create index if not exists finance_entries_company_due_idx
  on public.finance_entries (company_id, due_date, status);

create or replace function public.kfyra_touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists finance_entries_touch_updated_at on public.finance_entries;
create trigger finance_entries_touch_updated_at
  before update on public.finance_entries
  for each row execute function public.kfyra_touch_updated_at();

alter table public.finance_entries enable row level security;
revoke all on public.finance_entries from anon;
grant select, insert, update, delete on public.finance_entries to authenticated;

create policy "kfyra_finance_select"
  on public.finance_entries for select to authenticated
  using (public.kfyra_current_profile(finance_entries.company_id)
         in ('admin','financeiro','contabilidade'));

create policy "kfyra_finance_insert"
  on public.finance_entries for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.kfyra_current_profile(finance_entries.company_id)
        in ('admin','financeiro','contabilidade')
  );

create policy "kfyra_finance_update"
  on public.finance_entries for update to authenticated
  using (public.kfyra_current_profile(finance_entries.company_id)
         in ('admin','financeiro','contabilidade'))
  with check (public.kfyra_current_profile(finance_entries.company_id)
              in ('admin','financeiro','contabilidade'));

create policy "kfyra_finance_delete"
  on public.finance_entries for delete to authenticated
  using (public.kfyra_current_profile(finance_entries.company_id)
         in ('admin','financeiro','contabilidade'));

commit;

-- Testes obrigatórios (ambiente de teste primeiro):
-- 1) Admin/financeiro/contabilidade da empresa A: CRUD só em A.
-- 2) Mesmos perfis tentando company_id da empresa B: select 0, escrita negada.
-- 3) RH, supervisor, gerente e colaborador: select 0 e escrita negada.
-- 4) Anônimo: 0 linhas e escrita negada.
-- 5) amount <= 0, entry_type inválido e description vazia: rejeitados.
-- 6) Rascunhos locais só migram com confirmação explícita do usuário.
