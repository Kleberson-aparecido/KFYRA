# Pendências KFYRA — estado em 2026-12-17

## Auditoria ao vivo (somente leitura, 2026-12-17)
Consulta anônima com a chave publishable ao projeto oficial
`guiadodxikdvsfrhedls`, sem ler nem registrar valores de linhas:
- `companies`, `employees`, `company_memberships`: **200** — leitura anônima
  ainda aberta. É o risco nº 1 antes de vender.
- `platform_incidents`: **200** — também precisa fechar para anônimo.
- `departamentos`, `employee_requests`, `attendance_records`,
  `employee_absences`, `overtime_records`, `employee_private_data`: **403**.
- `finance_entries`, `assistant_conversations`: **404** — ainda não existem
  no banco (propostas não aplicadas, como esperado).

## Entregue (seguro, sem tocar produção)
- Financeiro no painel (admin/financeiro/contabilidade): contas a
  pagar/receber, saldo previsto e centro de custo. Agora com adaptador:
  usa `finance_entries` no servidor quando a tabela existir com RLS
  validada; até lá, rascunho local exibindo o modo atual, sem fingir sync.
- Propostas SQL completas e **não aplicadas**: RLS base, hierarquia,
  suporte TI, financeiro (policies CRUD por perfil), histórico da IA
  (conversas/mensagens por dono+empresa) e autorização interna do fundador
  (concessão com validade/auditoria + RPC booleana), em
  `supabase/migrations-propostas/`.
- IA no servidor: núcleo puro testável
  (`supabase/functions/_shared/assistant-core.ts`) e Edge Function
  `kfyra-assistant-chat` com validação de sessão/vínculo, perfil/escopo,
  contexto só com contagens autorizadas, histórico opcional e provedor
  OpenAI-compatível por segredo do servidor — **não implantada**, sem chave
  no navegador e 501 honesto sem configuração.
- Homologação preparada: preflight somente leitura e matriz pós-migration
  em `supabase/homologacao/`; simulação A×B/perfis em `tests/` (simulação
  prova a matriz, não prova RLS real).
- Checkout: resumo não mostra mais código interno do plano como limite de
  colaboradores; guia sandbox em `docs/CHECKOUT_SANDBOX.md`, nenhuma
  cobrança gerada.
- Testes: hierarquia, financeiro, núcleo da IA, simulação A×B e trava
  estática contra segredos/propostas sem aviso.

## Continua pendente (exige validação antes de produção)
1. **RLS/isolamento definitivo**: rodar o preflight no projeto oficial,
   backup, aplicar propostas em ambiente de teste, validar empresas A×B e
   todos os perfis com JWTs reais, só então produção. Fechar leitura
   anônima de `companies`, `employees`, `company_memberships` e
   `platform_incidents`, removendo policies permissivas antigas (OR).
2. **Autorização interna do fundador**: aplicar a proposta, criar a
   concessão, ligar o front na RPC e só então remover o e-mail fixo.
3. **IA conversacional real**: implantar a Edge Function com `verify_jwt`,
   segredo do provedor só no servidor, aplicar histórico com RLS e ligar
   Pedro/Thalita/Camilly/conselheira com fallback local.
4. **Financeiro no servidor**: aplicar a tabela após RLS validada; migrar
   rascunhos locais somente com confirmação do usuário.
5. **Checkout Asaas sandbox**: conta/ambiente de teste, webhook
   idempotente, ativação/cancelamento/inadimplência testados antes de vender.
6. **Homologação por perfil** com contas reais de cada cargo e duas empresas.
