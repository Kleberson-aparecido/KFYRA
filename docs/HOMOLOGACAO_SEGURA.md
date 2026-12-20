# Homologação segura KFYRA — ordem obrigatória

Nada aqui autoriza aplicar em produção direto. A ordem é:
preflight → backup → ambiente de teste → A×B/perfis → produção → conferir.

## 1. Preflight (somente leitura)
- Rodar `supabase/homologacao/01_preflight_readonly.sql` no projeto oficial
  `guiadodxikdvsfrhedls` e guardar a saída (sem dados pessoais/segredos).
- Rodar o preflight anônimo (status HTTP, sem ler linhas):
  `SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... node scripts/preflight-anonimo.mjs`
  Na conferência corrigida de 2026-12-17 as tabelas principais responderam
  401 para anônimo; repetir o preflight a cada homologação, porque policy
  nova pode reabrir leitura. Isso não homologa RLS autenticada.

## 2. Backup antes de qualquer migration
- Backup lógico do banco (Supabase: Database → Backups / `pg_dump` com
  conexão administrativa fora do repositório) e conferência de restauração
  em projeto descartável. Sem backup restaurável, não aplicar.
- Registrar data/hora, projeto e responsável. Nunca colar credencial no Git.

## 3. Ambiente de teste
- Projeto Supabase separado (ou branch de banco) com schema igual.
- Aplicar as propostas de `supabase/migrations-propostas/` nesta ordem:
  RLS base → hierarquia → suporte TI → financeiro → histórico IA →
  autorização interna. Remover policies permissivas antigas (OR anula).
- Criar empresas fictícias A e B e contas de cada cargo: administrador,
  RH, financeiro, contabilidade, supervisor operacional, gerente e
  colaborador — dados inventados só no ambiente de teste, nunca produção.

## 4. Matriz A×B e perfis (JWTs reais de teste)
- Rodar `supabase/homologacao/02_testes_pos_migration.sql` e a matriz
  manual: cada perfil só vê a própria empresa/departamento; financeiro e
  contabilidade sem ponto/atestado; supervisor sem horário de marcação;
  colaborador só os próprios dados; anônimo negado em tudo.
- Testar adulteração: trocar `company_id`/`department_id` na requisição,
  abrir conversa/chamado de outra empresa, chamar a Edge Function sem JWT.
- IA: implantar `kfyra-assistant-chat` só no teste, segredo do provedor
  apenas no servidor, `verify_jwt` ligado; no front, habilitar com
  `localStorage.setItem('kfyra-assistant-server','1')` e conferir o
  fallback local desligando a função. Matriz obrigatória de assistentes:
  Camilly somente o próprio colaborador no Meu Ponto (escopo self forçado) (financeiro, salário e dados
  bancários negados no servidor, antes de histórico/provedor);
  Pedro/Thalita somente perfis do painel da empresa; conselheira somente
  administrador. Contagens de solicitações/chamados no escopo do login.
- Financeiro: criar/baixar/exportar lançamento no servidor; rascunho local
  antigo só migra com confirmação do usuário.
- Checkout: Asaas **sandbox** de ponta a ponta (assinatura, fatura,
  webhook idempotente, ativação, inadimplência, cancelamento). Nenhuma
  cobrança real em teste. O front já envia `idempotency_key`, filtra
  planos de teste e só redireciona para domínio `*.asaas.com` em HTTPS —
  a Edge Function precisa honrar a idempotência no servidor.

## 5. Produção (só com tudo verde no teste)
- Janela combinada, backup novo, aplicar na mesma ordem, rodar o
  preflight anônimo de novo (tem que passar) e smoke test de login de
  cada cargo. Rollback: `20261216_rls_ROLLBACK.sql` e restauração do backup.
- Criar a concessão interna do fundador, validar login/checkout/painel e
  só então remover o e-mail fixo do código (front já consulta a RPC
  `kfyra_has_internal_access` com fallback durante a transição).
