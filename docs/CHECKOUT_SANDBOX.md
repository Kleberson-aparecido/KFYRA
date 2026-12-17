# Checkout Asaas — separar sandbox antes de vender

Estado atual: `checkout.html` avisa ambiente de produção e cobrança real.
Não gerar cobrança de teste em produção.

## Passo a passo seguro
1. Criar/usar conta Asaas **sandbox** separada; guardar chaves só nos segredos do servidor (Edge Function), nunca no navegador/repositório.
2. Variável de ambiente no servidor: `ASAAS_ENV=sandbox|production` e base URL correspondente; produção só com decisão explícita do fundador.
3. Testar em sandbox: criar assinatura, fatura Pix/boleto/cartão de teste, webhook de pagamento confirmado, ativação da empresa, inadimplência, cancelamento e reativação.
4. Webhook: validar assinatura/token, idempotência por evento, registrar em `asaas_webhook_events`, nunca ativar por retorno do navegador.
5. Conferir planos/preços definitivos e texto sem códigos internos (ex.: `TEST_1_CENT` não pode aparecer para cliente).
6. Só depois: trocar para produção, compra real controlada do fundador e conferência de liquidação.
