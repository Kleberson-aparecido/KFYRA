# Checklist de segurança e RLS — antes de revender a KFYRA

Auditoria somente leitura de 2026-12-16. Nada aqui foi alterado no banco.
Itens marcados são observações verificadas; os demais são tarefas pendentes.

## Achados verificados

- [x] Nenhum segredo no repo: sem `service_role`, sem `sb_secret_`, sem JWT, sem
      chave Asaas/OpenAI em código. Só a chave **publishable** (pública) nas páginas.
- [x] Sem referências ao nome antigo Nexora no código.
- [x] Tabelas sensíveis negam leitura anônima: `attendance_records`, `time_entries`,
      `employee_requests`, `profiles`, `departments`, `departamentos` e
      `employee_private_data` retornam 403 para a chave publishable sem login.
- [!] **Revisar:** `companies`, `employees` e `company_memberships` retornaram linhas
      para leitura anônima (publishable, sem login) na auditoria — 1, 1 e 2 linhas
      visíveis respectivamente. Confirmar se é intencional (ex.: vitrine) ou fechar
      a policy para exigir autenticação e isolamento por `company_id` antes de vender.
      `subscription_plans` anônimo (27 linhas) parece intencional para a página de planos.
- [!] Existem tabelas duplicadas em conceito: `departments` e `departamentos`;
      `employee_schedules` e `employee_work_schedules`; `time_entries` e
      `attendance_records`. Não apagar sem mapear qual o código usa de verdade.

## Antes de vender para empresas

- [ ] Auditar RLS de **todas** as tabelas (SELECT/INSERT/UPDATE/DELETE), sempre com
      isolamento por `company_id`, incluindo Storage, views e RPCs.
- [ ] Testar isolamento com 2 empresas e usuários de perfis diferentes
      (admin, RH, gerente, supervisor, colaborador): ninguém vê dado da outra empresa.
- [ ] Salário e dados privados (`employee_private_data`) só para perfis autorizados.
- [ ] Revisar RPCs `SECURITY DEFINER` e Edge Functions (`create-asaas-subscription`,
      `invite-employee`, `founder-ai`, `admin-overview`, `admin-operations`,
      geração/assinatura de espelho): autenticação, autorização e validação de entrada.
- [ ] Webhook do Asaas: validar assinatura/origem e idempotência antes de ativar empresa.
- [ ] Repositório público: considerar torná-lo privado antes de vender; nunca commitar
      `.env`, dumps ou backups com dados de clientes.
- [ ] Backups do Supabase e plano de restauração testado; limites do plano gratuito.
- [ ] LGPD: termo de uso, privacidade, retenção/exclusão de dados de colaboradores,
      registro de consentimento e canal do titular.
- [ ] Fechamento mensal definitivo e trilha de auditoria imutável de marcações.
