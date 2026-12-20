// Camilly é somente a assistente dos colaboradores no Meu Ponto:
// sem financeiro da empresa e sem dados sensíveis, na tela e no servidor.
// Rodar: node tests/camilly-colaboradores.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ponto = readFileSync(join(root, 'ponto.html'), 'utf8');
const edge = readFileSync(join(root, 'supabase/functions/kfyra-assistant-chat/index.ts'), 'utf8');
const dash = readFileSync(join(root, 'dashboard.html'), 'utf8');

// Tela da Camilly: guarda explícita antes de qualquer consulta/servidor.
assert.match(ponto, /assistente dos colaboradores no Meu Ponto/);
assert.match(ponto, /Salário e financeiro da empresa não passam por mim/);
assert.match(ponto, /contas a pagar\|contas a receber\|fluxo de caixa/);
// Meu Ponto não carrega o módulo financeiro do painel da empresa.
assert.doesNotMatch(ponto, /finance_entries|FINANCEIRO:INICIO|page-financeiro/);
// Servidor: público por assistente e escopo das contagens são regra dele.
assert.match(edge, /assistantAllowedForProfile\(input\.assistant, derivedProfile\)/);
assert.match(edge, /assistant_profile_denied/);
assert.match(edge, /topic_not_allowed/);
assert.match(edge, /input\.assistant === "camilly" \? "colaborador"/);
assert.match(edge, /Boolean\(employee\)/);
assert.match(edge, /reported_by=eq\.\$\{user\.id\}/);
assert.match(edge, /medical_certificate,time_correction/);
// Financeiro continua existindo só no painel da empresa, por perfil.
assert.match(dash, /canViewFinance:true/);
assert.match(dash, /pages:\['departamento','colaboradores','solicitacoes','suporte','relatorios','financeiro'/);

console.log('camilly-colaboradores: todos os testes passaram');
