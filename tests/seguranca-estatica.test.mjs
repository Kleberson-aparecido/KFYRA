// Trava estática: propostas marcadas como não aplicadas, nenhum segredo
// óbvio no repositório e IA sem chave no navegador.
// Rodar: node tests/seguranca-estatica.test.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skip = new Set(['.git', 'node_modules']);
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(html|js|mjs|ts|sql|md|json|txt)$/.test(name)) files.push(path);
  }
})(root);

const secretPatterns = [
  /sb_secret_[A-Za-z0-9_-]{10,}/,
  /service_role\s*[:=]\s*['"][^'"]{10,}['"]/i,
  /AI_PROVIDER_API_KEY\s*[:=]\s*['"][^'"]+['"]/,
  /ASAAS_API_KEY\s*[:=]\s*['"][^'"]+['"]/,
  /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
];
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const pattern of secretPatterns) {
    assert.doesNotMatch(text, pattern, `${relative(root, file)} contém segredo aparente`);
  }
}

// Toda proposta SQL precisa gritar que não é para aplicar direto em produção.
const proposals = files.filter((f) => f.includes('migrations-propostas') && f.endsWith('.sql'));
assert.ok(proposals.length >= 5, 'propostas SQL encontradas');
for (const file of proposals) {
  if (file.endsWith('ROLLBACK.sql')) continue;
  assert.match(readFileSync(file, 'utf8'), /NÃO APLICAR/, relative(root, file));
}

// Front-end nunca carrega chave de provedor de IA nem service_role.
for (const name of ['dashboard.html', 'login.html', 'checkout.html', 'ponto.html', 'admin.html', 'cadastro.html']) {
  const text = readFileSync(join(root, name), 'utf8');
  assert.doesNotMatch(text, /AI_PROVIDER_API_KEY|service_role/, name);
}

console.log('seguranca-estatica: todos os testes passaram');
