# KFYRA — Hierarquia de cargos e permissões por departamento

Ordem do fundador (2026-12-16): cada login cai direto no seu departamento,
com acesso separado por cargo. Financeiro não vê controle de ponto — quem
controla ponto, faltas e atestados é o administrador da empresa ou o RH.

## Como o perfil efetivo é descoberto

Cargo, departamento e nível de autorização são separados. O painel combina:

1. `company_memberships.role` (papel do vínculo);
2. `employees.job_title` (cargo);
3. departamento vinculado (`employees.department_id` → `departamentos.nome`).

Exemplos: papel `financeiro`, cargo "Analista Financeiro" ou departamento
"Financeiro" → perfil **Financeiro**. Departamento "Contabilidade" → perfil
**Contabilidade** (separado do Financeiro). Papel `rh`, cargo de RH ou
trabalhar no departamento de RH → perfil **RH**. `admin_empresa` →
**Administrador**. `supervisor` → **Supervisor operacional**.
`gerente`/`coordenador` → **Gerente/Coordenador**. Restante → **Colaborador**.

## Matriz

| Perfil | Cai direto em | Escopo | Ponto | Faltas/atestados | Solicitações | Menu |
|---|---|---|---|---|---|---|
| Administrador | Visão geral | Empresa toda | Controla | Detalhe + documento | Todas, decide | Tudo |
| RH | Central de RH | Empresa toda | Controla | Detalhe + documento | Todas, decide | Tudo, exceto Configurações |
| Financeiro | Departamento Financeiro | Só o setor | **Não vê** | **Não vê** | Só do setor, sem atestado/correção de ponto | Departamento, Equipe do setor, Solicitações, Relatórios, Suporte TI, Pedro, Thalita |
| Contabilidade | Departamento Contabilidade | Só o setor | **Não vê** | **Não vê** documento médico | Só do setor, sem atestado/correção de ponto | Igual ao Financeiro |
| Supervisor operacional | Departamento operacional | Só o setor | Situação da equipe, sem horários | Situação/período, sem documento | Só do setor, sem decidir | Departamento, LIVE, Equipe, Escalas, Solicitações, Relatórios, Suporte TI, Pedro, Thalita |
| Gerente/Coordenador | Seu departamento | Só o setor | Situação da equipe, sem horários | Situação/período, sem documento | Só do setor, sem decidir | Igual ao supervisor |
| Colaborador | Meu Ponto (Camilly) / sua área | Só ele mesmo | Só o próprio, no Meu Ponto | Só os próprios | Só as próprias | Departamento (área pessoal), Solicitações, Suporte TI, Pedro, Thalita |

## Regras aplicadas no painel

- Menu filtrado por cargo; página fora do cargo não abre (volta para a área
  do perfil), inclusive por link direto `#pagina` ou pedindo ao Pedro/Thalita.
- Consultas já nascem no escopo: colaboradores, departamentos, atribuições
  de escala, solicitações, avisos do Pedro/Thalita, KFYRA LIVE e chamados de
  suporte (empresa toda só para admin/RH; demais veem os próprios chamados).
- Página do setor mostra colaboradores do setor, solicitações pendentes e —
  para quem pode — faltas/ausências em análise, atestados aguardando o RH e
  situação de hoje. "Sem entrada" é alerta, nunca falta confirmada.
- Pedro e Thalita respondem no mesmo escopo de quem logou: financeiro não
  recebe ponto nem atestado pelo chat; supervisor recebe situação sem
  horários; RH/admin consultam detalhe. Camilly, no Meu Ponto, só consulta
  os dados do próprio colaborador.
- E-mail de colaborador só aparece para admin/RH na lista da equipe.
- Comprovante/documento de solicitação só abre para admin/RH ou o próprio
  colaborador. Descrição de atestado é mascarada para supervisor/gerente.

## Limite honesto (backend)

A interface não é a barreira de segurança. O isolamento definitivo exige RLS
no Supabase por empresa + departamento + perfil, para que trocar
`department_id`/`company_id` na requisição não libere outro setor. A proposta
está em `supabase/migrations-propostas/20261217_hierarquia_cargos_rls_PROPOSTA.sql`
e **não foi aplicada em produção**: aplicar só com backup, inventário das
policies atuais e teste com duas empresas e todos os perfis.
