// Núcleo puro da IA no servidor. Rodar: node tests/assistant-core.test.mjs
import assert from 'node:assert/strict';
import {
  assistantAllowedForProfile,
  buildSystemPrompt,
  containsFinanceRequest,
  containsSensitiveRequest,
  canSeeFinance,
  canSeePointDetail,
  profileFrom,
  scopeForProfile,
  validateAssistantRequest,
} from '../supabase/functions/_shared/assistant-core.ts';

const company = '11111111-1111-4111-8111-111111111111';
assert.equal(validateAssistantRequest({ assistant: 'thalita', company_id: company, message: 'oi' }).ok, true);
assert.equal(validateAssistantRequest({ assistant: 'x', company_id: company, message: 'oi' }).ok, false);
assert.equal(validateAssistantRequest({ assistant: 'pedro', company_id: 'a', message: 'oi' }).ok, false);
assert.equal(validateAssistantRequest({ assistant: 'pedro', company_id: company, message: ' ' }).ok, false);
assert.equal(validateAssistantRequest({ assistant: 'pedro', company_id: company, message: 'x'.repeat(2001) }).ok, false);
assert.equal(
  validateAssistantRequest({ assistant: 'camilly', company_id: company, conversation_id: 'nope', message: 'oi' }).ok,
  false,
);

assert.equal(profileFrom('admin_empresa', '', ''), 'admin');
assert.equal(profileFrom('colaborador', 'Analista Financeiro', ''), 'financeiro');
assert.equal(profileFrom('colaborador', '', 'Contabilidade'), 'contabilidade');
assert.equal(profileFrom('supervisor', '', 'Operações'), 'supervisor');
assert.equal(profileFrom('colaborador', 'Atendente', 'Operações'), 'colaborador');
assert.equal(scopeForProfile('rh'), 'company');
assert.equal(scopeForProfile('financeiro'), 'department');
assert.equal(scopeForProfile('colaborador'), 'self');
assert.equal(canSeePointDetail('financeiro'), false);
assert.equal(canSeePointDetail('rh'), true);
assert.equal(canSeeFinance('rh'), false);
assert.equal(canSeeFinance('contabilidade'), true);

// Público de cada assistente: Camilly só colaborador no Meu Ponto, sem
// financeiro; Pedro/Thalita só painel da empresa; conselheira só admin.
assert.equal(assistantAllowedForProfile('camilly', 'colaborador'), true);
for (const profile of ['admin', 'rh', 'financeiro', 'contabilidade', 'supervisor', 'gerente']) {
  assert.equal(assistantAllowedForProfile('camilly', profile), false, profile);
}
assert.equal(assistantAllowedForProfile('pedro', 'financeiro'), true);
assert.equal(assistantAllowedForProfile('thalita', 'rh'), true);
assert.equal(assistantAllowedForProfile('pedro', 'colaborador'), false);
assert.equal(assistantAllowedForProfile('thalita', 'colaborador'), false);
assert.equal(assistantAllowedForProfile('conselheira', 'admin'), true);
assert.equal(assistantAllowedForProfile('conselheira', 'rh'), false);
assert.equal(containsFinanceRequest('quais contas a pagar vencem hoje?'), true);
assert.equal(containsFinanceRequest('meu ponto de hoje está ok?'), false);
assert.equal(containsSensitiveRequest('meu salário caiu?'), true);
assert.equal(containsSensitiveRequest('qual minha próxima folga?'), false);
const camillyPrompt = buildSystemPrompt('camilly', {
  profile: 'colaborador', departmentId: null, employeesInScope: 1,
  pendingRequestsInScope: 0, openSupportTickets: 0,
});
assert.match(camillyPrompt, /somente o colaborador no Meu Ponto/);
assert.match(camillyPrompt, /Não trate de financeiro/);

const prompt = buildSystemPrompt('conselheira', {
  profile: 'financeiro',
  departmentId: null,
  employeesInScope: 3,
  pendingRequestsInScope: null,
  openSupportTickets: 1,
});
assert.match(prompt, /confiante, afiada, elegante, dominante e absolutamente leal/);
assert.match(prompt, /não copia falas, identidade ou cenas/);
assert.doesNotMatch(prompt, /Madison|Fiona|Marie Laveau/);
assert.match(prompt, /sem inventar dados/);
assert.match(prompt, /colaboradores_no_escopo=3/);
assert.match(prompt, /solicitacoes_pendentes=indisponivel/);
assert.doesNotMatch(prompt, /service_role|AI_PROVIDER_API_KEY|senha/i);

console.log('assistant-core: todos os testes passaram');
