-- PROPOSTA — NÃO APLICAR EM PRODUÇÃO sem backup, ambiente de teste e
-- validação. Objetivo: substituir a exceção por e-mail no front-end por
-- autorização interna vinculada a usuário+empresa, com validade e auditoria,
-- sem fingir pagamento e sem liberar outras empresas.

begin;

create table if not exists public.internal_access_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  company_id uuid not null references public.companies(id),
  scope text not null default 'founder_test'
    check (scope in ('founder_test','internal_demo','support')),
  reason text not null check (char_length(reason) between 3 and 240),
  valid_from timestamptz not null default now(),
  valid_until timestamptz not null,
  created_by uuid,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (valid_until > valid_from)
);

create index if not exists internal_access_grants_lookup_idx
  on public.internal_access_grants (user_id, company_id, valid_until)
  where revoked_at is null;

alter table public.internal_access_grants enable row level security;
revoke all on public.internal_access_grants from anon, authenticated;
-- Sem policy para authenticated: concessão só por processo administrativo
-- no servidor (service_role fora do navegador), com registro de quem criou.

-- O front pergunta apenas "tenho acesso interno válido nesta empresa?".
-- SECURITY DEFINER com search_path fixo; devolve boolean, nunca a concessão.
create or replace function public.kfyra_has_internal_access(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.internal_access_grants g
    join public.company_memberships m
      on m.company_id = g.company_id and m.user_id = g.user_id
    where g.user_id = auth.uid()
      and g.company_id = p_company_id
      and g.revoked_at is null
      and now() >= g.valid_from
      and now() < g.valid_until
  );
$$;
revoke all on function public.kfyra_has_internal_access(uuid) from public, anon;
grant execute on function public.kfyra_has_internal_access(uuid) to authenticated;

commit;

-- Migração segura da exceção atual:
-- 1) Aplicar em teste; criar concessão para a conta do fundador/empresa.
-- 2) Front passa a consultar kfyra_has_internal_access(company_id) e mantém
--    a exceção por e-mail só durante a transição homologada.
-- 3) Validar login/checkout/dashboard; então remover o e-mail fixo do código.
-- 4) Revogar/expirar a concessão precisa voltar a bloquear o painel.
-- Testes: outra empresa = false; expirada/revogada = false; sem vínculo =
-- false; anônimo não executa a função; authenticated não lê a tabela.
