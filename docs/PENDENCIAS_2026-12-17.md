# Pendências KFYRA — estado em 2026-12-17

## Entregue nesta etapa (seguro, sem produção)
- Módulo Financeiro inicial no painel (admin/financeiro/contabilidade): contas a pagar/receber, saldo previsto e centro de custo em rascunho local por empresa/usuário. Nada é enviado ao banco e nenhum valor é inventado.
- Proposta SQL do Financeiro com RLS (`supabase/migrations-propostas/20261217_financeiro_PROPOSTA.sql`) — **não aplicada**.
- Estrutura da IA no servidor (`supabase/functions/kfyra-assistant-chat/index.ts`) — **não implantada**, sem chave no navegador.
- Guia de checkout sandbox (`docs/CHECKOUT_SANDBOX.md`) — nenhuma cobrança gerada.
- Testes automatizados de hierarquia + financeiro (`tests/`).

## Continua pendente (exige validação antes de produção)
1. **RLS/isolamento definitivo**: inventariar policies atuais, backup, aplicar propostas em ambiente de teste, validar empresas A×B e perfis, só então produção. Fechar leitura anônima de `companies`, `employees`, `company_memberships`.
2. **Autorização interna do fundador** substituindo a exceção por e-mail no código, com validade e auditoria, sem fingir pagamento.
3. **IA conversacional real**: implantar Edge Function, segredo do provedor só no servidor, histórico no banco com RLS, ferramentas de consulta autorizadas.
4. **Financeiro no servidor**: aplicar tabela proposta após RLS validada; migrar rascunhos locais com confirmação do usuário.
5. **Checkout Asaas sandbox**: conta/ambiente de teste, webhook, idempotência, ativação/cancelamento/inadimplência testados antes de vender.
6. **Homologação por perfil** com contas reais de cada cargo e duas empresas.
