# KFYRA — deploy e teste ponta a ponta (roteiro, nada executado)

## Opção A — GitHub Pages (grátis, mais rápido)
1. Mergear o PR #1 (decisão do dono).
2. Repo → Settings → Pages → Source: branch `main`, pasta `/ (root)`.
3. Aguardar publicar e abrir a URL gerada no celular.
4. Supabase → Authentication → URL Configuration: Site URL = URL pública; Redirect URLs += `.../login.html` e `.../ponto.html` da URL pública.
5. Testar cadastro com e-mail de teste, confirmação, login, recuperação de senha.

## Opção B — Vercel
1. Importar o repo na Vercel (o `vercel.json` do PR já traz headers de segurança/cache).
2. Deploy de preview primeiro; só promover para produção após E2E.
3. Repetir passo 4 do Supabase com o domínio da Vercel.
4. Domínio próprio depois, com HTTPS automático.

## Antes de divulgar o link
- [ ] RLS de companies/employees/company_memberships fechado e testado (ver proposta SQL).
- [ ] Checkout Asaas: confirmar se é produção; demonstração só com ambiente de teste ou sem concluir pagamento.
- [ ] Link aberto no celular (Android e iPhone), landing → cadastro → login → dashboard → ponto.
- [ ] E-mails de confirmação/recuperação chegando e voltando para a URL certa.

## Checklist E2E com 2 empresas fictícias (A e B)
1. Criar empresa A (admin A) e empresa B (admin B), colaborador em cada uma.
2. Admin A não vê colaboradores/departamentos/ponto da B (e vice-versa) — na tela e via API sem login.
3. Colaborador A marca ponto, pede correção/folga; RH A aprova; espelho gerado e assinado.
4. Colaborador B não acessa dados do A pelo Meu Ponto.
5. Assinatura inativa → checkout; ativa → dashboard. Recuperação de senha funciona.
6. Registrar resultado de cada item com print/data antes de vender.
