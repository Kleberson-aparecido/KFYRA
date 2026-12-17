// Continuação segura: financeiro (baixa/vencidos/fluxo), checkout seguro e
// ligação da IA do servidor com fallback — sem tocar produção.
// Rodar: node tests/continue-kfyra.test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dash = readFileSync(join(root, 'dashboard.html'), 'utf8');
const checkout = readFileSync(join(root, 'checkout.html'), 'utf8');

const ctx = { localStorage: { getItem: () => '[]', setItem: () => {} },
  currentCompany: { id: 'a' }, currentUser: { id: 'u' } };
vm.createContext(ctx);
const a = dash.indexOf('// FINANCEIRO:INICIO'), b = dash.indexOf('// FINANCEIRO:FIM');
assert.ok(a >= 0 && b > a);
vm.runInContext(dash.slice(a, b), ctx);
const sum = ctx.financeSummaryData([
  { type: 'receber', amount: 100, due: '2026-12-10', status: 'aberto' },
  { type: 'pagar', amount: 40, due: '2026-12-20', status: 'aberto' },
  { type: 'receber', amount: 50, due: '2026-12-01', status: 'recebido' },
  { type: 'pagar', amount: 10, due: '2026-12-02', status: 'pago' },
], '2026-12-17');
assert.equal(sum.openReceber, 100);
assert.equal(sum.openPagar, 40);
assert.equal(sum.openSaldo, 60);
assert.equal(sum.overdueCount, 1);
assert.equal(sum.overdueAmount, 100);
assert.equal(sum.settledReceber, 50);
assert.equal(sum.settledPagar, 10);

// IA do servidor: gated, com fallback local e sem chave no navegador.
assert.match(dash, /kfyra-assistant-server/);
assert.match(dash, /tryServerAssistantChat\(key,text\)\)\|\|await assistantChatReply/);
assert.doesNotMatch(dash, /AI_PROVIDER_API_KEY/);
// Autorização interna: front consulta a RPC com fallback de transição.
assert.match(dash, /kfyra_has_internal_access/);
assert.match(checkout, /kfyra_has_internal_access/);
// Financeiro no chat respeita permissão e abre a aba certa.
assert.match(dash, /financeiro:'Financeiro'/);
assert.match(dash, /canViewFinance/);

// Checkout: idempotência, filtro de plano de teste e URL segura do Asaas.
const cctx = { URL, company: { id: 'c1' }, cycle: 'monthly',
  sessionStorage: { _v: {}, getItem(k) { return this._v[k] || null; },
    setItem(k, v) { this._v[k] = v; } },
  window: { crypto: null }, crypto: { randomUUID: () => 'uuid-teste' } };
vm.createContext(cctx);
const ca = checkout.indexOf('// CHECKOUT-SEGURO:INICIO');
const cb = checkout.indexOf('// CHECKOUT-SEGURO:FIM');
assert.ok(ca >= 0 && cb > ca);
vm.runInContext(checkout.slice(ca, cb), cctx);
assert.equal(cctx.isSafeInvoiceUrl('https://www.asaas.com/i/123'), true);
assert.equal(cctx.isSafeInvoiceUrl('https://sandbox.asaas.com/i/123'), true);
assert.equal(cctx.isSafeInvoiceUrl('http://www.asaas.com/i/123'), false);
assert.equal(cctx.isSafeInvoiceUrl('https://asaas.com.evil.example/i/1'), false);
assert.equal(cctx.isCustomerPlan({ plan_code: 'TEST_1_CENT', name: 'Teste' }), false);
assert.equal(cctx.isCustomerPlan({ plan_code: '700', name: 'Essencial' }), true);
const k1 = cctx.checkoutIdempotencyKey('700', 'choose');
const k2 = cctx.checkoutIdempotencyKey('700', 'choose');
assert.equal(k1, k2, 'mesma tentativa reusa a chave de idempotência');

console.log('continue-kfyra: todos os testes passaram');
