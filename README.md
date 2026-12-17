# KFYRA

Plataforma SaaS brasileira de gestão empresarial e de pessoas para empresas de qualquer segmento.

A KFYRA centraliza colaboradores, departamentos, controle de ponto, escalas, solicitações,
horas excedentes, banco de horas, espelhos de ponto e indicadores operacionais em um painel
multiempresa, com portal do colaborador (**Meu Ponto**) e contratação de planos online.

## Páginas

| Arquivo | Função |
| --- | --- |
| `index.html` | Página inicial / apresentação e planos |
| `cadastro.html` | Cadastro de empresa |
| `login.html` | Login da empresa |
| `checkout.html` | Contratação e pagamento (Asaas) |
| `dashboard.html` | Painel empresarial (RH/gestão) |
| `ponto.html` | Meu Ponto — portal do colaborador |
| `admin.html` | Central de comando do fundador |

## Stack

- HTML, CSS e JavaScript puro (sem build)
- [Supabase](https://supabase.com) — Postgres, Auth, Storage, Edge Functions e Row Level Security
- Asaas — assinaturas e cobranças (via Edge Functions)
- Hospedagem estática: GitHub Pages ou Vercel (ver `docs/DEPLOY.md`)

## Rodando localmente

Não há etapa de build. Sirva a pasta com qualquer servidor estático:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

> Abrir os arquivos direto pelo `file://` pode quebrar login e redirects. Use um servidor local.

## Configuração e segredos

A URL do projeto Supabase e a chave **publishable** (pública, protegida por RLS) ficam no
front-end. Nunca coloque no repositório nem no navegador: `service_role`/secret key do
Supabase, chave do Asaas, chave da OpenAI ou qualquer outro segredo. Segredos vivem somente
nas Edge Functions / variáveis de ambiente do servidor. Veja `.env.example` e
`docs/SECURITY_RLS_CHECKLIST.md`.

## Documentação

- `docs/DEPLOY.md` — como publicar e deixar o link público funcionando
- `docs/SECURITY_RLS_CHECKLIST.md` — checklist de segurança e RLS antes de vender
- `docs/AUDITORIA_2026-12-16.md` — inventário e auditoria somente leitura

## Estado do produto

Em desenvolvimento ativo. Antes de revender para empresas, concluir o checklist de
segurança/RLS, testar o fluxo completo (cadastro → confirmação de e-mail → checkout →
ativação → login → painel → Meu Ponto) em ambiente controlado e validar o isolamento
multiempresa com duas empresas de teste.
