-- KFYRA — PROPOSTA Suporte TI / chamados das empresas para a Central de Comandos
-- NÃO APLICAR sem: backup, inventário das policies atuais de
-- platform_incidents e storage, e teste com 2 empresas (A não vê chamado de B).
--
-- Contexto (2026-12-16): a aba "Suporte TI / Abrir chamado" do painel da
-- empresa grava em public.platform_incidents com source='company_dashboard',
-- reported_by=auth.uid(), category/severity/status e metadata.attachment
-- {bucket,path,name,type,size}. A Central de Comandos (admin.html) lê a mesma
-- fila e grava resolution + status, que voltam para a empresa na mesma aba.
-- Colunas confirmadas no schema exposto: id, company_id, title, description,
-- category, severity, status, source, reported_by, assigned_to, resolution,
-- metadata, created_at, updated_at, resolved_at.
--
-- Se o INSERT/SELECT da empresa for negado hoje, é esta policy que falta.
-- Não liberar anon, não liberar leitura entre empresas, não usar service_role
-- no navegador.

begin;

-- 1) Inventário obrigatório antes de qualquer alteração:
-- select schemaname, tablename, policyname, roles, cmd, qual, with_check
-- from pg_policies where tablename = 'platform_incidents';
-- select id, name, public from storage.buckets;

alter table public.platform_incidents enable row level security;
revoke all on public.platform_incidents from anon;

-- 2) Empresa abre chamado só da própria empresa e em nome de si mesma.
create policy "kfyra_support_insert_own_company"
  on public.platform_incidents for insert to authenticated
  with check (
    reported_by = auth.uid()
    and source = 'company_dashboard'
    and status = 'open'
    and exists (
      select 1 from public.company_memberships m
      where m.company_id = platform_incidents.company_id
        and m.user_id = auth.uid()
    )
  );

-- 3) Empresa lê só os chamados da própria empresa (status + resposta).
create policy "kfyra_support_select_own_company"
  on public.platform_incidents for select to authenticated
  using (exists (
    select 1 from public.company_memberships m
    where m.company_id = platform_incidents.company_id
      and m.user_id = auth.uid()
  ));

-- 4) Empresa NÃO atualiza nem apaga chamado (quem responde é a Central).
--    Sem policy de update/delete para authenticated comum, de propósito.

-- 5) Dono da plataforma (claim já usado no admin.html) lê e responde tudo.
--    Ajustar o nome da claim se o banco real usar outro.
create policy "kfyra_support_owner_all"
  on public.platform_incidents for all to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'platform_role','')
         in ('owner','platform_admin'))
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'platform_role','')
         in ('owner','platform_admin'));

-- 6) Print do erro: bucket privado próprio (o front tenta este bucket e,
--    se não existir, o bucket de documentos já usado pela plataforma).
insert into storage.buckets (id, name, public)
values ('support-attachments','support-attachments',false)
on conflict (id) do nothing;

-- Caminho gravado pelo front: <company_id>/support/<user_id>/<arquivo>
create policy "kfyra_support_attachment_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'support-attachments'
    and (storage.foldername(name))[1] in (
      select m.company_id::text from public.company_memberships m
      where m.user_id = auth.uid()
    )
    and (storage.foldername(name))[3] = auth.uid()::text
  );

create policy "kfyra_support_attachment_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'support-attachments'
    and (
      (storage.foldername(name))[1] in (
        select m.company_id::text from public.company_memberships m
        where m.user_id = auth.uid()
      )
      or coalesce(auth.jwt() -> 'app_metadata' ->> 'platform_role','')
         in ('owner','platform_admin')
    )
  );

commit;

-- Testes obrigatórios depois de aplicar (ambiente de teste primeiro):
-- 1) Empresa A abre chamado com print; aparece na Central e na aba dela.
-- 2) Empresa B não lê chamado nem print de A (select direto e URL assinada).
-- 3) Anônimo não lê nem insere em platform_incidents.
-- 4) Empresa não consegue mudar status/resolution do próprio chamado.
-- 5) Dono responde na Central; empresa A vê resolution + novo status.
-- 6) Solicitações de RH (employee_requests) intactas e separadas.
