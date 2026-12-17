# KFYRA — Império de Cristal (evolução visual)

Tema mantido por ordem do dono: **roxo Império de Cristal** — violeta real, lilás cristalino, magenta de prisma e dourado champagne só nos detalhes. Nada de verde.

## Entrega
- `index.html` — novo site oficial (landing) em demonstração, links reais para login, cadastro e Meu Ponto.
- `cristal.css` — sistema visual reutilizável (variáveis, vidro roxo, facetas de cristal, gema K, console KFYRA LIVE, cartões, botões).

## Como aplicar no PR #1 sem quebrar
1. Copiar `cristal.css` para `css/kfyra-cristal.css` na branch `melhoria/noite-2026-12-16`.
2. Importar **depois** do CSS atual, página a página: index → login/cadastro → ponto → dashboard.
3. Migrar só apresentação: cores, fundos, bordas, sombras, raios e tipografia via variáveis `--void/--royal/--violet/--lilac/--crystal/--gold`.
4. **Não** alterar IDs, classes usadas pelo JS, `data-*`, nomes de campos, chamadas Supabase, login, ponto ou cálculo de escalas.
5. Testar 390px e desktop, contraste, estados de erro/sucesso e fluxo login → painel e Meu Ponto antes do merge.

Aplicado no PR #1 em 2026-12-16 com aprovação do dono: `css/kfyra-cristal.css` como camada de apresentação da landing, mantendo links e fluxos reais.
