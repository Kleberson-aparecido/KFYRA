# Deploy da KFYRA — link público funcionando

O front-end é estático (HTML/CSS/JS, sem build). Qualquer hospedagem estática serve.
**Não foi feito deploy novo nesta auditoria** — os passos abaixo são o caminho, para
aprovação do dono antes de publicar qualquer mudança em produção.

## Opção A — GitHub Pages (grátis, repo já público)

1. No GitHub: repositório `Kleberson-aparecido/KFYRA` → **Settings → Pages**.
2. Source: **Deploy from a branch** → branch `main`, pasta `/ (root)` → Save.
3. O link fica no formato `https://kleberson-aparecido.github.io/KFYRA/`
   (confirmar na tela do Pages; não divulgar antes de abrir e testar).
4. No Supabase: **Authentication → URL Configuration**
   - Site URL: o link público acima
   - Redirect URLs: adicionar o link público + `login.html` e `ponto.html`
     (ex.: `https://kleberson-aparecido.github.io/KFYRA/login.html`).

## Opção B — Vercel (grátis no plano hobby, melhor para domínio próprio)

1. Importar o repositório na Vercel, framework **Other**, sem build command,
   output na raiz. O `vercel.json` deste repo já traz headers de segurança e cache.
2. O link fica no formato `https://kfyra-*.vercel.app` (confirmar no painel).
3. Repetir a configuração de Site URL / Redirect URLs no Supabase com esse domínio.
4. Domínio próprio (ex.: `app.kfyra.com.br`) depois, quando houver domínio comprado:
   apontar DNS na Vercel e atualizar as URLs no Supabase de novo.

## Por que os redirects foram corrigidos

`cadastro.html` e `login.html` montavam o retorno de e-mail como
`origem + "/KFYRA/login.html"`, o que só funciona no GitHub Pages com esse caminho.
Agora usam URL relativa à página atual, funcionando em Pages, Vercel, domínio
próprio e localhost.

## Checklist pós-deploy (testar antes de divulgar/vender)

- [ ] Abrir `index.html`, `login.html`, `cadastro.html`, `ponto.html` no link público
- [ ] Cadastro de empresa de teste → e-mail de confirmação → link volta para o login
- [ ] Login → dashboard carrega dados da empresa certa
- [ ] Checkout em modo controlado (atenção: checkout atual é produção/Asaas real)
- [ ] Meu Ponto: primeiro acesso, marcação, espelho
- [ ] Testar no celular (layout e login)
- [ ] Só então divulgar o link para empresas
