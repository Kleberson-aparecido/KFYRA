-- PROPOSTA — NÃO APLICAR EM PRODUÇÃO sem backup, ambiente de teste,
-- inventário de policies e validação empresas A×B / perfis.
-- Histórico Pedro/Thalita/Camilly/conselheira: cada usuário só acessa as
-- próprias conversas na empresa em que tem vínculo. Histórico não concede
-- acesso a dados: a Edge Function revalida vínculo/perfil a cada mensagem.

begin;

create table if not exists public.assistant_conversations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  user_id uuid not null default auth.uid(),
  department_id uuid,
  assistant_key text not null check (assistant_key in ('pedro','thalita','camilly','conselheira')),
  title text check (char_length(coalesce(title,'')) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.assistant_conversations(id) on delete cascade,
  sender_type text not null check (sender_type in ('user','assistant','system')),
  content text not null check (char_length(content) between 1 and 8000),
  status text not null default 'sent' check (status in ('sent','error')),
  model_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists assistant_conversations_owner_idx
  on public.assistant_conversations (company_id, user_id, assistant_key, updated_at desc);
create index if not exists assistant_messages_conversation_idx
  on public.assistant_messages (conversation_id, created_at);

alter table public.assistant_conversations enable row level security;
alter table public.assistant_messages enable row level security;
revoke all on public.assistant_conversations from anon;
revoke all on public.assistant_messages from anon;
grant select, insert, update, delete on public.assistant_conversations to authenticated;
grant select, insert, delete on public.assistant_messages to authenticated;

-- Conversa: dono + vínculo com a empresa (trocar company_id não libera).
create policy "kfyra_assistant_conversations_own"
  on public.assistant_conversations for all to authenticated
  using (
    user_id = auth.uid()
    and exists (select 1 from public.company_memberships m
                where m.company_id = assistant_conversations.company_id
                  and m.user_id = auth.uid())
  )
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.company_memberships m
                where m.company_id = assistant_conversations.company_id
                  and m.user_id = auth.uid())
  );

-- Mensagem: só dentro de conversa própria.
create policy "kfyra_assistant_messages_own"
  on public.assistant_messages for all to authenticated
  using (exists (select 1 from public.assistant_conversations c
                 where c.id = assistant_messages.conversation_id
                   and c.user_id = auth.uid()))
  with check (exists (select 1 from public.assistant_conversations c
                      where c.id = assistant_messages.conversation_id
                        and c.user_id = auth.uid()));

commit;

-- Testes obrigatórios (ambiente de teste primeiro):
-- 1) Usuário A cria conversa/mensagem; usuário B (mesma empresa) não lê.
-- 2) Empresa B não lê conversa da empresa A, nem por id direto.
-- 3) Anônimo: 0 linhas e insert negado.
-- 4) Perder vínculo com a empresa bloqueia leitura do histórico antigo.
-- 5) assistant_key fora da lista e content > 8000 são rejeitados.
