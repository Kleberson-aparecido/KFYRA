# Teste RLS com 2 empresas (executar em ambiente de teste, nunca direto em produção)

Pré-requisitos: backup, inventário `pg_policies` guardado, papéis reais confirmados.

## Cenário
- Empresa A: admin A, colaborador A. Empresa B: admin B, colaborador B.

## Casos (todos devem passar)
1. Sem login (chave publishable): `companies`, `employees`, `company_memberships` retornam 0 linhas ou 403.
2. Admin A logado: vê só empresa A, colaboradores A, memberships próprios.
3. Admin A tenta ler/atualizar colaborador B por id direto → 0 linhas/negado.
4. Colaborador A: lê o próprio registro em `employees`; não lê salário/dados de colegas se a regra for essa (confirmar regra de negócio).
5. Colaborador A não escreve em `employees` de ninguém.
6. Login, cadastro, checkout e Meu Ponto continuam funcionando para A e B.
7. RPCs (`create_company`, `decide_employee_request`, marcação de ponto) seguem funcionando.

## Se algo falhar
Aplicar `20261216_rls_ROLLBACK.sql`, restaurar policies do inventário e registrar o caso que falhou antes de nova tentativa.
