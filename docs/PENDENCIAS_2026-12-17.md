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

## Continuação (mesmo dia, sem tocar produção)
- Chat Pedro/Thalita ligado à Edge Function `kfyra-assistant-chat` atrás de
  flag de homologação (`kfyra-assistant-server=1`), com fallback automático
  para as respostas locais com dados autorizados e trava para pedidos de
  senha/CPF/salário/dados bancários (nem vão ao servidor).
- Financeiro: baixa (pago/recebido) e reabertura, vencidos destacados,
  fluxo dos próximos 30 dias, exportação CSV e leitura real pelo chat
  (só admin/financeiro/contabilidade). Servidor continua dependendo da
  tabela `finance_entries` com RLS validada.
- Checkout: chave de idempotência por tentativa, planos de teste fora da
  vitrine do cliente e redirecionamento só para HTTPS em `*.asaas.com`.
  A Edge Function ainda precisa honrar a idempotência e o sandbox Asaas.
- Autorização interna: dashboard/checkout já consultam a RPC proposta
  `kfyra_has_internal_access` com fallback para a exceção atual durante a
  transição; remover o e-mail fixo só após concessão criada e validada.
- Homologação: `scripts/preflight-anonimo.mjs` (somente status HTTP, sem
  ler linhas, recusa chave secreta) e roteiro completo em
  `docs/HOMOLOGACAO_SEGURA.md` (preflight → backup → teste → A×B/perfis →
  produção → conferir).

## Continuação — preflight refeito (somente leitura, 2026-12-17)
- O script de preflight foi corrigido (`select=*&limit=0`, sem ler linhas):
  `select=id` gerava falso positivo em tabela sem coluna `id`.
- Resultado ao vivo com a chave publishable: `companies`, `employees`,
  `company_memberships`, `platform_incidents`, `departamentos`,
  `employee_requests`, `attendance_records`, `employee_absences`,
  `overtime_records` e `employee_private_data` responderam **401**
  (anônimo negado); `finance_entries`, `assistant_conversations` e
  `internal_access_grants` responderam **404** (ainda não existem);
  `subscription_plans` respondeu 200 (catálogo público de planos, esperado).
- Isso fecha a leitura anônima nessas tabelas, mas **não** homologa RLS:
  isolamento autenticado empresa A×B, perfis/departamentos, INSERT/UPDATE/
  DELETE, RPCs, Storage e Edge Functions continuam exigindo backup,
  ambiente de teste e JWTs reais de cada cargo antes de vender.
- Camilly (Meu Ponto) ligada à mesma IA do servidor atrás da flag de
  homologação, só para perguntas abertas que a resposta local não resolve;
  ponto/escala continuam consultados localmente com dados do colaborador.
- Financeiro: edição de lançamento, busca/filtros (tipo, situação, mês) e
  saldo por centro de custo/mês — servidor continua dependendo da tabela
  `finance_entries` com RLS validada.
- Checkout: escape de nome/código do plano, validação de valor e trava
  anti-duplo-envio durante a criação da cobrança. Nenhuma cobrança gerada.

## Continuação — público dos assistentes (mesmo dia, sem tocar produção)
- Servidor da IA agora amarra assistente × perfil: **Camilly somente
  o próprio colaborador no Meu Ponto, sem financeiro** (tema financeiro/sensível é
  negado antes de histórico e provedor); Pedro/Thalita somente painel da
  empresa; conselheira somente administrador.
- Contagens do contexto da IA nascem no escopo: colaborador só as próprias
  solicitações/chamados, setor só o departamento (financeiro/contabilidade
  sem atestado/correção de ponto), empresa toda só administrador/RH.
- Camilly na tela responde o limite com clareza e orienta RH/financeiro
  pelos canais oficiais; Meu Ponto não carrega o módulo financeiro.
- Continua pendente: implantar a função só em homologação com segredo do
  servidor, backup + ambiente de teste + A×B/perfis com JWTs reais,
  financeiro no servidor após RLS validada e Asaas sandbox ponta a ponta.
