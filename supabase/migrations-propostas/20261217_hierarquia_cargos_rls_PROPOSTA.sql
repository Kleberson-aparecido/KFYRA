-- KFYRA — PROPOSTA RLS hierarquia de cargos/permissões por departamento
-- NÃO APLICAR sem: backup, inventário das policies atuais, confirmação do
-- projeto Supabase oficial (guiadodxikdvsfrhedls) e teste com 2 empresas e
-- todos os perfis (admin, RH, financeiro, contabilidade, supervisor,
-- gerente/coordenador, colaborador, sem departamento).
--
-- Objetivo: o isolamento valer no banco, não só na tela. Financeiro e
-- contabilidade não leem ponto, faltas nem atestados; supervisor/gerente só
-- o próprio departamento e sem documento médico; RH/admin empresa toda;
-- colaborador só ele mesmo. Trocar department_id/company_id na requisição
-- precisa continuar bloqueado.
--
-- Pré-requisitos a confirmar no banco real antes de aplicar:
--  * company_memberships(user_id, company_id, role)
--  * employees(id, company_id, user_id, email, job_title, department_id)
--  * departamentos(id, id_da_empresa, nome)
--  * employee_requests(employee_id, company_id, request_type, document_path)
--  * attendance_records / employee_absences / overtime_records
--    (employee_id, company_id)
-- Se algum nome divergir, ajustar esta proposta — não aplicar no escuro.

begin;

-- 1) Inventário obrigatório antes de qualquer alteração:
-- select schemaname, tablename, policyname, roles, cmd, qual, with_check
-- from pg_policies
-- where tablename in ('companies','employees','company_memberships',
--   'departamentos','employee_requests','attendance_records',
--   'employee_absences','overtime_records','employee_private_data');
-- Policies permissivas antigas combinam com OR: precisam ser removidas/
-- substituídas, senão esta proposta não fecha nada.

-- 2) Perfil efetivo de quem está logado numa empresa.
-- Espelha detectProfileFrom() do dashboard.html. SECURITY DEFINER com
-- search_path fixo para a função não ser sequestrada por schema do chamador.
create or replace function public.kfyra_current_profile(p_company_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when m.role in ('admin_empresa','admin','administrador','proprietario','dono')
      then 'admin'
    when m.role in ('rh','recursos_humanos','gestao_de_pessoas','departamento_pessoal')
      or e.job_title ~* '(^|[^a-z])rh([^a-z]|$)|recursos humanos|gestao de pessoas'
      then 'rh'
    when m.role in ('financeiro','financas','tesouraria')
      or e.job_title ~* 'financeir|tesouraria'
      or d.nome ~* 'financ|tesouraria'
      then 'financeiro'
    when m.role in ('contabilidade','contabil','fiscal')
      or e.job_title ~* 'contabil|contador|fiscal'
      or d.nome ~* 'contabil|fiscal'
      then 'contabilidade'
    when d.nome ~* '(^|[^a-z])rh([^a-z]|$)|recursos humanos|gestao de pessoas'
      and coalesce(m.role,'') not in ('colaborador','employee','funcionario')
      then 'rh'
    when m.role in ('supervisor','supervisor_operacional','lider')
      or e.job_title ~* 'supervisor|lider de'
      then 'supervisor'
    when m.role in ('gerente','coordenador','gestor')
      or e.job_title ~* 'gerente|coordenador|gestor'
      then 'gerente'
    else 'colaborador'
  end
  from public.company_memberships m
  left join public.employees e
    on e.company_id = m.company_id and e.user_id = m.user_id
  left join public.departamentos d
    on d.id = e.department_id and d.id_da_empresa = m.company_id
  where m.company_id = p_company_id and m.user_id = auth.uid()
  limit 1;
$$;

create or replace function public.kfyra_current_department(p_company_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select e.department_id
  from public.employees e
  where e.company_id = p_company_id and e.user_id = auth.uid()
  limit 1;
$$;

create or replace function public.kfyra_current_employee(p_company_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select e.id
  from public.employees e
  where e.company_id = p_company_id and e.user_id = auth.uid()
  limit 1;
$$;

-- 3) Employees: admin/RH empresa toda; perfis de setor só o departamento;
-- colaborador só ele mesmo. Escrita continua só admin/RH (policies próprias).
alter table public.employees enable row level security;
revoke all on public.employees from anon;
create policy "kfyra_employees_select_hierarchy"
  on public.employees for select to authenticated
  using (
    public.kfyra_current_profile(employees.company_id) in ('admin','rh')
    or (
      public.kfyra_current_profile(employees.company_id)
        in ('financeiro','contabilidade','supervisor','gerente')
      and employees.department_id = public.kfyra_current_department(employees.company_id)
    )
    or employees.id = public.kfyra_current_employee(employees.company_id)
  );

-- 4) Solicitações: financeiro/contabilidade sem atestado nem correção de
-- ponto; setor só o próprio departamento; colaborador só as próprias;
-- decisão (update) só admin/RH via RPC decide_employee_request auditada.
alter table public.employee_requests enable row level security;
revoke all on public.employee_requests from anon;
create policy "kfyra_requests_select_hierarchy"
  on public.employee_requests for select to authenticated
  using (
    public.kfyra_current_profile(employee_requests.company_id) in ('admin','rh')
    or employee_requests.employee_id = public.kfyra_current_employee(employee_requests.company_id)
    or (
      public.kfyra_current_profile(employee_requests.company_id) in ('supervisor','gerente')
      and exists (select 1 from public.employees e
                  where e.id = employee_requests.employee_id
                    and e.department_id = public.kfyra_current_department(employee_requests.company_id))
    )
    or (
      public.kfyra_current_profile(employee_requests.company_id) in ('financeiro','contabilidade')
      and employee_requests.request_type not in ('medical_certificate','time_correction')
      and exists (select 1 from public.employees e
                  where e.id = employee_requests.employee_id
                    and e.department_id = public.kfyra_current_department(employee_requests.company_id))
    )
  );

-- 5) Ponto, faltas/ausências e horas excedentes: detalhe só admin/RH e o
-- próprio colaborador. Supervisor/gerente NÃO leem marcação detalhada pelo
-- banco; a situação resumida do setor deve vir de função/RPC própria que
-- devolve só estado (presente/sem entrada/encerrada), sem horários.
-- Financeiro/contabilidade: nenhum acesso.
do $$
declare t text;
begin
  foreach t in array array['attendance_records','employee_absences','overtime_records']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format($pol$
      create policy "kfyra_%s_select_hierarchy"
        on public.%I for select to authenticated
        using (
          public.kfyra_current_profile(company_id) in ('admin','rh')
          or employee_id = public.kfyra_current_employee(company_id)
        )
    $pol$, t, t);
  end loop;
end $$;

-- 6) Departamentos: admin/RH todos; demais só o próprio departamento.
alter table public.departamentos enable row level security;
revoke all on public.departamentos from anon;
create policy "kfyra_departamentos_select_hierarchy"
  on public.departamentos for select to authenticated
  using (
    public.kfyra_current_profile(departamentos.id_da_empresa) in ('admin','rh')
    or departamentos.id = public.kfyra_current_department(departamentos.id_da_empresa)
  );

-- 7) Dados privados (CPF, salário, banco): só admin/RH. Financeiro NÃO lê
-- salário pelo painel; folha é processo próprio, fora desta proposta.
alter table public.employee_private_data enable row level security;
revoke all on public.employee_private_data from anon;
create policy "kfyra_private_select_admin_rh"
  on public.employee_private_data for select to authenticated
  using (public.kfyra_current_profile(employee_private_data.company_id) in ('admin','rh'));

-- 8) Storage de comprovantes/atestados: revisar bucket
-- employee-request-documents com a mesma regra — dono do documento ou
-- admin/RH; supervisor/gerente/financeiro/contabilidade sem URL assinada
-- de atestado. (Policy de storage depende do caminho real dos arquivos:
-- inventariar antes de escrever.)

commit;

-- Testes obrigatórios depois de aplicar (ambiente de teste primeiro):
-- 1) Financeiro: select em attendance_records/employee_absences = 0 linhas;
--    employee_requests sem medical_certificate/time_correction; só o setor.
-- 2) Contabilidade: idem, e sem documento médico por URL assinada.
-- 3) Supervisor operacional: employees só do departamento; trocar
--    department_id na query continua 0 linhas de outro setor.
-- 4) RH: empresa toda, ponto/faltas/atestados e decisão de solicitação.
-- 5) Admin: tudo da própria empresa, nada de outra empresa.
-- 6) Colaborador: só ele mesmo em employees/ponto/solicitações.
-- 7) Sem departamento: nenhum dado de setor liberado.
-- 8) Empresa A x B: nenhum cruzamento em nenhuma tabela acima.
-- 9) Anônimo: 0 linhas em tudo.
-- 10) Pedro/Thalita/Camilly: mesmo escopo do login que perguntou.
