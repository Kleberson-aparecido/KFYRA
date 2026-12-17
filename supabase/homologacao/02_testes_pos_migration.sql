-- KFYRA — TESTES PÓS-MIGRATION. Rodar SOMENTE em ambiente de teste,
-- com empresas fictícias A e B e um usuário por perfil. Não rodar em
-- produção com dados reais. Este arquivo não cria usuários nem dados:
-- ele lista as verificações que precisam passar, na ordem, com o JWT de
-- cada perfil (SQL Editor como postgres ignora RLS e NÃO prova isolamento).

-- Matriz mínima (cada linha = login real de teste, via app ou REST com JWT):
-- [ ] Anônimo: companies/employees/company_memberships/platform_incidents
--     retornam 0 linhas ou 403; insert negado em tudo.
-- [ ] Admin A: vê empresa A toda; empresa B = 0 linhas em todas as tabelas.
-- [ ] RH A: ponto/faltas/atestados/solicitações de A; financeiro = 0.
-- [ ] Financeiro A: só setor financeiro + finance_entries de A;
--     attendance_records/employee_absences/employee_private_data = 0;
--     employee_requests sem medical_certificate/time_correction.
-- [ ] Contabilidade A: idem financeiro, sem documento médico por URL assinada.
-- [ ] Supervisor operacional A: employees só do departamento;
--     trocar department_id na query continua 0 de outro setor;
--     sem horário de marcação detalhado.
-- [ ] Gerente/coordenador A: só o departamento dele.
-- [ ] Colaborador A: só ele mesmo (employees/ponto/solicitações/histórico IA).
-- [ ] Sem departamento: nenhum dado de setor liberado; tela orienta vínculo.
-- [ ] Empresa B (qualquer perfil): nada da empresa A, inclusive chamado,
--     print, histórico de IA e lançamento financeiro, nem por id direto.
-- [ ] Suporte TI: A abre chamado com print; B não lê; empresa não muda
--     status/resolution; Central responde e A vê a resposta.
-- [ ] Histórico IA: dono lê; outro usuário da mesma empresa não lê;
--     perder vínculo bloqueia histórico antigo.
-- [ ] Acesso interno: concessão válida = true só na empresa dela;
--     expirada/revogada/sem vínculo = false; tabela ilegível ao cliente.
-- [ ] Checkout sandbox: assinatura/fatura/webhook idempotente/ativação/
--     inadimplência/cancelamento sem cobrança real; retorno do navegador
--     sozinho nunca ativa a empresa.
-- [ ] Pedro/Thalita/Camilly/conselheira: mesmo escopo do login que perguntou;
--     pedir dado de outro setor/empresa é negado no servidor, não só no texto.

-- Conferência rápida de objetos criados pelas propostas (somente leitura):
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'finance_entries','assistant_conversations','assistant_messages',
    'internal_access_grants'
  )
order by table_name;

select routine_name
from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'kfyra_current_profile','kfyra_current_department',
    'kfyra_current_employee','kfyra_has_internal_access'
  )
order by routine_name;
