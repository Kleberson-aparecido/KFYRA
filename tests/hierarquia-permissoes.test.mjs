// Teste da matriz de hierarquia extraída do dashboard.html (funções puras).
// Rodar: node tests/hierarquia-permissoes.test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'dashboard.html'), 'utf8');
const start = html.indexOf('// HIERARQUIA:INICIO');
const end = html.indexOf('// HIERARQUIA:FIM');
assert.ok(start >= 0 && end > start, 'bloco HIERARQUIA não encontrado no dashboard.html');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(html.slice(start, end), ctx);
const { departmentKindFromName, detectProfileFrom, permissionsForProfile } = ctx;

// Departamento -> tipo
assert.equal(departmentKindFromName('Financeiro'), 'financeiro');
assert.equal(departmentKindFromName('Contabilidade'), 'contabilidade');
assert.equal(departmentKindFromName('Recursos Humanos'), 'rh');
assert.equal(departmentKindFromName('Operações'), 'operacoes');

// Perfil efetivo por papel, cargo ou departamento
assert.equal(detectProfileFrom('admin_empresa', '', 'geral'), 'admin');
assert.equal(detectProfileFrom('rh', '', 'geral'), 'rh');
assert.equal(detectProfileFrom('financeiro', '', 'geral'), 'financeiro');
assert.equal(detectProfileFrom('colaborador', 'Analista Financeiro', 'geral'), 'financeiro');
assert.equal(detectProfileFrom('colaborador', '', 'financeiro'), 'financeiro');
assert.equal(detectProfileFrom('colaborador', '', 'contabilidade'), 'contabilidade');
assert.equal(detectProfileFrom('supervisor', '', 'operacoes'), 'supervisor');
assert.equal(detectProfileFrom('gerente', '', 'comercial'), 'gerente');
assert.equal(detectProfileFrom('coordenador', '', 'geral'), 'gerente');
assert.equal(detectProfileFrom('gerente', '', 'rh'), 'rh');
assert.equal(detectProfileFrom('colaborador', 'Atendente', 'operacoes'), 'colaborador');

// Matriz: financeiro/contabilidade sem ponto, sem atestado, só o setor
for (const profile of ['financeiro', 'contabilidade']) {
  const p = permissionsForProfile(profile);
  assert.equal(p.scope, 'department', profile);
  assert.equal(p.home, 'departamento', profile);
  assert.equal(p.canControlPoint, false, profile);
  assert.equal(p.canViewAbsenceDetail, false, profile);
  assert.equal(p.canViewAbsenceSituation, false, profile);
  assert.ok(!p.pages.includes('ponto'), profile + ' não pode ter Controle de ponto');
  assert.ok(!p.pages.includes('live'), profile + ' não pode ter KFYRA LIVE');
  assert.ok(!p.pages.includes('fechamento'), profile + ' não pode ter Fechamento');
  assert.ok(p.pages.includes('departamento'), profile);
}

// RH e admin controlam ponto e veem a empresa toda
for (const profile of ['admin', 'rh']) {
  const p = permissionsForProfile(profile);
  assert.equal(p.scope, 'company', profile);
  assert.equal(p.canControlPoint, true, profile);
  assert.equal(p.canViewAbsenceDetail, true, profile);
  assert.equal(p.canDecideRequests, true, profile);
  assert.ok(p.pages.includes('ponto'), profile);
}
assert.equal(permissionsForProfile('admin').home, 'inicio');
assert.equal(permissionsForProfile('rh').home, 'departamento');
assert.ok(!permissionsForProfile('rh').pages.includes('configuracoes'));

// Supervisor/gerente: só o setor, situação sem documento, sem ponto detalhado
for (const profile of ['supervisor', 'gerente']) {
  const p = permissionsForProfile(profile);
  assert.equal(p.scope, 'department', profile);
  assert.equal(p.canControlPoint, false, profile);
  assert.equal(p.canViewAbsenceDetail, false, profile);
  assert.equal(p.canViewAbsenceSituation, true, profile);
  assert.ok(!p.pages.includes('ponto'), profile);
  assert.ok(p.pages.includes('departamento'), profile);
}

// Colaborador: só ele mesmo
const colab = permissionsForProfile('colaborador');
assert.equal(colab.scope, 'self');
assert.equal(colab.canViewTeam, false);
assert.ok(!colab.pages.includes('colaboradores'));
assert.ok(!colab.pages.includes('ponto'));

console.log('hierarquia-permissoes: todos os testes passaram');
