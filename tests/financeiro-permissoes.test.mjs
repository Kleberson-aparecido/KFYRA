// Financeiro inicial: permissões por perfil + totais puros do dashboard.
// Rodar: node tests/financeiro-permissoes.test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'dashboard.html'), 'utf8');
const ctx = { localStorage: { getItem: () => '[]', setItem: () => {} }, currentCompany: { id: 'a' }, currentUser: { id: 'u' } };
vm.createContext(ctx);
for (const [ini, fim] of [['// HIERARQUIA:INICIO', '// HIERARQUIA:FIM'], ['// FINANCEIRO:INICIO', '// FINANCEIRO:FIM']]) {
  const a = html.indexOf(ini), b = html.indexOf(fim);
  assert.ok(a >= 0 && b > a, ini);
  vm.runInContext(html.slice(a, b), ctx);
}
for (const p of ['admin', 'financeiro', 'contabilidade']) {
  assert.equal(ctx.permissionsForProfile(p).canViewFinance, true, p);
  assert.ok(ctx.permissionsForProfile(p).pages.includes('financeiro'), p);
}
for (const p of ['rh', 'supervisor', 'gerente', 'colaborador']) {
  assert.equal(ctx.permissionsForProfile(p).canViewFinance, false, p);
  assert.ok(!ctx.permissionsForProfile(p).pages.includes('financeiro'), p);
}
assert.deepEqual(
  JSON.parse(JSON.stringify(ctx.financeTotals([
    { type: 'receber', amount: 100 }, { type: 'pagar', amount: 30.5 }, { type: 'receber', amount: 'x' },
  ]))),
  { receber: 100, pagar: 30.5, saldo: 69.5 },
);
console.log('financeiro-permissoes: todos os testes passaram');
