# Auditoria KFYRA — 2026-12-16 (somente leitura)

## Repositório

- 18 arquivos, ~1,4 MB, 8.204 linhas. Sem build, sem `package.json`, sem migrations no repo.
- Páginas: `index.html` (982 linhas), `dashboard.html` (2.412), `ponto.html` (2.347),
  `login.html` (670), `cadastro.html` (429), `admin.html` (298), `checkout.html` (164).
- CSS: `styles.css`, `prisma-vivo.css`, `imperio-cristal.css`. JS compartilhado mínimo
  (`js/app.js`, 21 linhas); a lógica vive inline nas páginas (dashboard/ponto grandes).
- Assets: 3 imagens de assistentes (~720 KB) + avatar em base64.
- Sem referências a "Nexora". Links internos conferidos; redirects de e-mail eram
  fixos em `/KFYRA/login.html` (corrigidos nesta branch para URL relativa).
- Dados demonstrativos só na landing (`index.html`), identificados como fictícios.
- Segredos: nenhum encontrado (ver `SECURITY_RLS_CHECKLIST.md`).
- `.gitignore` é o template genérico de Python; cobre `.env`, mas não é específico do projeto.
- Deploy: repo sem homepage configurada; publicação pública não confirmada nesta auditoria.
  Todas as páginas respondem 200 servidas localmente.

## Supabase (projeto KFYRA, leitura via REST com chave publishable)

- 31 tabelas expostas na API + 18 RPCs, incluindo `companies`, `employees`,
  `departamentos`, `attendance_records`, `employee_requests`, `employee_private_data`,
  `subscription_plans`, `subscription_payments`, `timesheet_statements` e auditoria.
- Edge Functions chamadas pelo front: `create-asaas-subscription`, `invite-employee`,
  `founder-ai`, `admin-overview`, `admin-operations`, `generate-timesheet-statement`,
  `finalize-timesheet-statement-pdf`.
- Leitura anônima negada nas tabelas sensíveis de ponto/solicitações/perfis.
- **Atenção:** `companies`, `employees` e `company_memberships` retornaram linhas sem
  login. Revisar policies antes de vender (detalhe no checklist de segurança).
- Nenhuma alteração feita no banco, RLS, Auth ou produção.

## Melhorias aplicadas nesta branch

1. Redirects de confirmação/recuperação relativos (funcionam em qualquer domínio).
2. README profissional, `.env.example` sem valores, `robots.txt`, `404.html`,
   favicon e meta descriptions nas páginas.
3. `vercel.json` com headers de segurança e cache de assets.
4. Docs de deploy, segurança/RLS e esta auditoria.

## Próximos passos sugeridos

1. Aprovar e publicar esta branch (PR), depois ativar Pages ou Vercel (`docs/DEPLOY.md`).
2. Configurar Site URL/Redirect URLs no Supabase e testar o fluxo completo com empresa teste.
3. Fechar/revisar leitura anônima de `companies`/`employees`/`company_memberships`.
4. Auditoria RLS completa + teste de isolamento multiempresa.
5. Módulo financeiro só depois disso.
