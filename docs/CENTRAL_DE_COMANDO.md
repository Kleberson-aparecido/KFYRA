# KFYRA — Central de Comando do fundador

A Central (`admin.html`) é exclusiva do fundador e recebe os chamados que as
empresas abrem em **Suporte TI / Abrir chamado** no painel (`dashboard.html`).
Fluxo: empresa abre chamado (com print opcional) → grava em
`platform_incidents` com `source='company_dashboard'` → aparece na fila
**Incidentes e suporte** da Central → fundador responde e muda o status →
resposta e status voltam para a empresa na mesma aba Suporte TI.

## O que a Central opera
- **Fila de chamados:** resumo (abertos, vindos das empresas, SLA vencido,
  urgentes), filtros por busca/status/gravidade/origem, idade do chamado e
  destaque visual quando o SLA de primeira resposta vence.
- **Resposta:** conselheira sugere rascunho por categoria; fundador edita,
  salva resposta + status (aberto, em análise, aguardando cliente, resolvido,
  encerrado) e abre o print do erro por URL assinada.
- **Licenças e planos:** plano/situação reais por empresa; pagamento só quando
  o provedor confirmar (nada inventado).
- **Serviços e sistemas:** estado derivado da sessão real (banco, autenticação,
  chamados, auditoria, licenças, agentes) — sem fingir saúde.
- **Configurações:** identidade do fundador, escopos das IAs (Camilly só
  colaboradores, sem financeiro), permissões e SLA de primeira resposta.
- **Auditoria:** trilha append-only com busca e exportação CSV.

## Pendências que NÃO são código de tela (homologação)
1. RLS autenticada empresas A/B (chamado/print de A invisível para B),
   INSERT/UPDATE/DELETE, RPCs, Storage e Edge Functions — proposta em
   `supabase/migrations-propostas/20261216_suporte_ti_chamados_PROPOSTA.sql`,
   aplicar só com backup + ambiente de teste + validação.
2. IA no servidor com segredo fora do navegador + histórico com RLS.
3. Financeiro no servidor após `finance_entries` validada.
4. Asaas sandbox E2E (webhook, idempotência, ativação/cancelamento).
