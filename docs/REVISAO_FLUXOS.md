# KFYRA — revisão de fluxos (noite 2026-12-16)

Revisão estática, somente leitura do código. Nenhum deploy, banco ou produção foi alterado.

## Fluxos mapeados
1. **Landing (`index.html`)** → planos → `cadastro.html?plano=...&ciclo=...`; Entrar → `login.html`; Meu Ponto → `ponto.html`.
2. **Cadastro (`cadastro.html`)** → Supabase Auth com `emailRedirectTo` relativo para `login.html` → `checkout.html`.
3. **Login (`login.html`)** → consulta `company_memberships` do próprio usuário; admin com assinatura não ativa → `checkout.html`; demais → `dashboard.html`. Recuperação de senha com redirect relativo.
4. **Checkout (`checkout.html`)** → exige sessão (senão `login.html?next=checkout`), exige membership `admin_empresa`, lê `companies`, redireciona para fatura Asaas. **Atenção: Asaas em produção = cobrança real. Nunca testar com dados reais sem decisão do dono.**
5. **Dashboard (`dashboard.html`)** → exige sessão e membership; sem assinatura ativa → checkout. Colaboradores, departamentos, escalas, solicitações (RPC `decide_employee_request`), espelhos/PDFs (Edge Function + RPCs de assinatura/liberação).
6. **Meu Ponto (`ponto.html`)** → colaborador ativo vinculado por `employees.user_id`; relógio do servidor (RPC), marcação (RPC), comprovantes 48h, espelho e assinatura.
7. **Admin (`admin.html`)** → central da plataforma; logout recarrega a página.

## Achados e correções propostas (patch anexo, não aplicado)
- `cadastro.html`: link WhatsApp `target="_blank"` sem `rel="noopener"` → adicionar.
- `ponto.html`: link de comprovante criado via JS com `target="_blank"` sem `rel` → adicionar `link.rel="noopener"`.
- Todas as páginas têm `lang="pt-BR"`, viewport, título e meta description — mobile básico OK.
- IDs repetidos encontrados são entre páginas diferentes (ex.: `email`/`senha` em login/cadastro/ponto), não dentro da mesma página — sem ação. Conferir `totalEmployees`/`companyName` se aparecerem 2x na mesma página do dashboard em revisão visual.
- Landing identifica números fictícios como demonstração — manter assim até ter cliente real/autorização.
- Sem referências a Nexora, localhost (só no README como instrução) ou TODO/FIXME.

## Riscos antes de vender
1. **RLS**: `companies`, `employees`, `company_memberships` retornaram linhas sem login na auditoria anterior. Correção proposta em `supabase-proposta/` — **não aplicar sem backup, revisão das policies atuais e teste com 2 empresas**.
2. Tabelas com conceito duplicado (`departments`/`departamentos`, `time_entries`/`attendance_records`) — mapear qual é a oficial antes de qualquer limpeza. Não apagar.
3. Checkout Asaas produção: separar ambiente de teste antes de demonstração para cliente.
4. Repo público: só chave publishable no código (OK com RLS fechado); nunca service_role/secret.

## Teste ponta a ponta (roteiro, executar após deploy de teste)
Ver `docs/DEPLOY_E_TESTE.md`, seção checklist E2E com empresa fictícia A e B.
