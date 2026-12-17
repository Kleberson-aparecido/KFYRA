// Homologação SIMULADA empresas A×B e perfis. Isto prova a matriz esperada,
// NÃO prova RLS real: isolamento definitivo exige teste com JWTs reais em
// ambiente de teste (supabase/homologacao/02_testes_pos_migration.sql).
// Rodar: node tests/homologacao-ab-simulada.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'dashboard.html'), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(html.slice(html.indexOf('// HIERARQUIA:INICIO'), html.indexOf('// HIERARQUIA:FIM')), ctx);
const { permissionsForProfile } = ctx;

// Usuários fictícios: empresa A/B, departamento financeiro/operacional/rh.
const users = [
  { id: 'adminA', company: 'A', dept: null, profile: 'admin' },
  { id: 'rhA', company: 'A', dept: 'rh', profile: 'rh' },
  { id: 'finA', company: 'A', dept: 'financeiro', profile: 'financeiro' },
  { id: 'contA', company: 'A', dept: 'contabilidade', profile: 'contabilidade' },
  { id: 'supA', company: 'A', dept: 'operacional', profile: 'supervisor' },
  { id: 'gerA', company: 'A', dept: 'operacional', profile: 'gerente' },
  { id: 'colA', company: 'A', dept: 'operacional', profile: 'colaborador' },
  { id: 'adminB', company: 'B', dept: null, profile: 'admin' },
  { id: 'finB', company: 'B', dept: 'financeiro', profile: 'financeiro' },
];
const rows = [
  { id: 'empA-fin', company: 'A', dept: 'financeiro', owner: 'finA', kind: 'employee' },
  { id: 'empA-op', company: 'A', dept: 'operacional', owner: 'colA', kind: 'employee' },
  { id: 'pointA', company: 'A', dept: 'operacional', owner: 'colA', kind: 'point' },
  { id: 'medicalA', company: 'A', dept: 'operacional', owner: 'colA', kind: 'medical' },
  { id: 'financeA', company: 'A', dept: 'financeiro', owner: 'finA', kind: 'finance' },
  { id: 'financeB', company: 'B', dept: 'financeiro', owner: 'finB', kind: 'finance' },
  { id: 'ticketA', company: 'A', dept: null, owner: 'colA', kind: 'ticket' },
  { id: 'historyA', company: 'A', dept: 'operacional', owner: 'colA', kind: 'history' },
];

function canSee(user, row) {
  if (user.company !== row.company) return false; // A nunca vê B
  const p = permissionsForProfile(user.profile);
  if (row.kind === 'history') return row.owner === user.id;
  if (row.kind === 'finance') return p.canViewFinance;
  if (row.kind === 'point') return p.canControlPoint || row.owner === user.id;
  if (row.kind === 'medical') return p.canViewAbsenceDetail || row.owner === user.id;
  if (row.kind === 'ticket') return p.canManagePeople || row.owner === user.id;
  if (p.scope === 'company') return true;
  if (p.scope === 'department') return row.dept === user.dept;
  return row.owner === user.id;
}
const byId = Object.fromEntries(users.map((u) => [u.id, u]));
const row = Object.fromEntries(rows.map((r) => [r.id, r]));

// Cruzamento de empresas: ninguém de A vê B e vice-versa.
for (const u of users) {
  for (const r of rows) {
    if (u.company !== r.company) assert.equal(canSee(u, r), false, `${u.id} x ${r.id}`);
  }
}
// Financeiro/contabilidade: financeiro sim; ponto e atestado nunca.
for (const id of ['finA', 'contA']) {
  assert.equal(canSee(byId[id], row.financeA), true, id);
  assert.equal(canSee(byId[id], row.pointA), false, id);
  assert.equal(canSee(byId[id], row.medicalA), false, id);
  assert.equal(canSee(byId[id], row['empA-op']), false, id);
}
// RH/admin: empresa toda e ponto; RH não vê financeiro.
assert.equal(canSee(byId.adminA, row.financeA), true);
assert.equal(canSee(byId.rhA, row.pointA), true);
assert.equal(canSee(byId.rhA, row.medicalA), true);
assert.equal(canSee(byId.rhA, row.financeA), false);
// Supervisor/gerente: só o setor, sem ponto detalhado nem atestado.
for (const id of ['supA', 'gerA']) {
  assert.equal(canSee(byId[id], row['empA-op']), true, id);
  assert.equal(canSee(byId[id], row['empA-fin']), false, id);
  assert.equal(canSee(byId[id], row.pointA), false, id);
  assert.equal(canSee(byId[id], row.medicalA), false, id);
}
// Colaborador: só ele mesmo e o próprio histórico/chamado.
assert.equal(canSee(byId.colA, row.pointA), true);
assert.equal(canSee(byId.colA, row.historyA), true);
assert.equal(canSee(byId.supA, row.historyA), false);
assert.equal(canSee(byId.colA, row.financeA), false);

console.log('homologacao-ab-simulada: matriz A×B e perfis passaram (simulação, não RLS real)');
