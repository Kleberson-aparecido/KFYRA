// Continuação homologação: preflight sem falso positivo, Camilly IA servidor
// com fallback, financeiro filtros/grupos/edição e checkout anti-duplo-envio.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dash = readFileSync(join(root, 'dashboard.html'), 'utf8');
const ponto = readFileSync(join(root, 'ponto.html'), 'utf8');
const checkout = readFileSync(join(root, 'checkout.html'), 'utf8');
const preflight = readFileSync(join(root, 'scripts/preflight-anonimo.mjs'), 'utf8');

assert.match(preflight, /select=\*&limit=0/);
assert.doesNotMatch(preflight, /select=id&limit=0/);
assert.match(ponto, /tentarCamillyServidor/);
assert.match(ponto, /assistant:"camilly"/);
assert.match(ponto, /kfyra-assistant-server/);
assert.doesNotMatch(ponto, /AI_PROVIDER_API_KEY/);

const ctx = { localStorage: { getItem: () => '[]', setItem: () => {} },
  currentCompany: { id: 'a' }, currentUser: { id: 'u' } };
vm.createContext(ctx);
const a = dash.indexOf('// FINANCEIRO:INICIO'), b = dash.indexOf('// FINANCEIRO:FIM');
assert.ok(a >= 0 && b > a);
vm.runInContext(dash.slice(a, b), ctx);
const entries = [
  { type: 'receber', description: 'Cliente A', amount: 100, due: '2026-12-10', costCenter: 'Operação', status: 'aberto' },
  { type: 'pagar', description: 'Fornecedor B', amount: 40, due: '2026-12-20', costCenter: 'Operação', status: 'aberto' },
  { type: 'pagar', description: 'Aluguel', amount: 30, due: '2027-01-05', costCenter: 'Administrativo', status: 'pago' },
];
assert.equal(ctx.financeFilterEntries(entries, { status: 'vencido' }, '2026-12-17').length, 1);
assert.equal(ctx.financeFilterEntries(entries, { search: 'cliente' }, '2026-12-17').length, 1);
assert.equal(ctx.financeFilterEntries(entries, { month: '2027-01' }, '2026-12-17').length, 1);
assert.equal(ctx.financeFilterEntries(entries, { type: 'pagar', status: 'baixado' }, '2026-12-17').length, 1);
const groups = ctx.financeGroupSummary(entries);
assert.deepEqual(JSON.parse(JSON.stringify(groups.byCostCenter[0])), ['Operação', 60]);
assert.match(dash, /editFinanceEntry/);
assert.match(dash, /financeFilterStatus/);

const cctx = { URL, company: { id: 'c1' }, cycle: 'monthly',
  sessionStorage: { getItem: () => null, setItem: () => {} },
  window: { crypto: null }, crypto: { randomUUID: () => 'uuid' } };
vm.createContext(cctx);
const ca = checkout.indexOf('// CHECKOUT-SEGURO:INICIO');
const cb = checkout.indexOf('// CHECKOUT-SEGURO:FIM');
vm.runInContext(checkout.slice(ca, cb), cctx);
assert.equal(cctx.escapeCheckoutHtml('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
assert.match(checkout, /checkoutSubmitting/);
assert.match(checkout, /Number\.isFinite\(amount\)/);
console.log('continue-homologacao: todos os testes passaram');
