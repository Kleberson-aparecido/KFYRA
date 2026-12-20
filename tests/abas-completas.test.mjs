// Nenhuma aba vazia: Disciplinar, Configurações, Relatórios, Licenças e
// Serviços têm conteúdo e função reais, sem fingir sincronização.
// Rodar: node tests/abas-completas.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dash = readFileSync(join(root, 'dashboard.html'), 'utf8');
const admin = readFileSync(join(root, 'admin.html'), 'utf8');

for (const html of [dash, admin]) {
  assert.doesNotMatch(html, /em desenvolvimento|Integração pendente|Monitoramento pendente|A configurar/);
}
// Disciplinar: formulário, lista, termo, CSV e modo local honesto.
assert.match(dash, /id="disciplinaryForm"/);
assert.match(dash, /function renderDisciplinary/);
assert.match(dash, /function printDisciplinaryTerm/);
assert.match(dash, /exportDisciplinaryCsv/);
assert.match(dash, /rascunho local neste aparelho/);
assert.match(dash, /page==='disciplinar'\)renderDisciplinary\(\)/);
// Configurações da empresa: dados reais + preferências salvas.
assert.match(dash, /id="companySettingsForm"/);
assert.match(dash, /function renderCompanySettings/);
assert.match(dash, /Quem acessa o quê/);
assert.match(dash, /page==='configuracoes'\)renderCompanySettings\(\)/);
// Central: licenças/serviços/configurações com dados carregados.
assert.match(admin, /id="licensesRows"/);
assert.match(admin, /id="servicesGrid"/);
assert.match(admin, /id="adminSettingsForm"/);
assert.match(admin, /function renderAdminSections/);
assert.match(admin, /Camilly: somente colaboradores/);
// Fotos das IAs preservadas.
assert.match(dash, /assets\/pedro\.webp/);
assert.match(dash, /assets\/thalita\.jpeg/);
console.log('abas-completas: todos os testes passaram');
