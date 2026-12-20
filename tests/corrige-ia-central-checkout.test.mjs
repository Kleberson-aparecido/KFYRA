import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = f => readFileSync(new URL('../'+f, import.meta.url), 'utf8');
const dash = read('dashboard.html'), admin = read('admin.html'), checkout = read('checkout.html');
const core = read('supabase/functions/_shared/assistant-core.ts');

// Pedro/Thalita: pergunta aberta -> servidor; consulta de dado real -> local.
const a = dash.indexOf('// ASSISTANT-ROTA:INICIO'), b = dash.indexOf('// ASSISTANT-ROTA:FIM');
assert.ok(a >= 0 && b > a);
const ctx = {}; vm.createContext(ctx); vm.runInContext(dash.slice(a,b), ctx);
assert.equal(ctx.assistantIsOpenQuestion('Como melhorar a retenção da equipe?'), true);
assert.equal(ctx.assistantIsOpenQuestion('Monte um plano para reduzir conflitos no turno'), true);
assert.equal(ctx.assistantIsOpenQuestion('O ponto dele está ok?'), false);
assert.equal(ctx.assistantIsOpenQuestion('Relatório dos funcionários'), false);
assert.equal(ctx.assistantIsOpenQuestion('Quais são as pendências?'), false);
assert.match(dash, /if\(!assistantIsOpenQuestion\(text\)\)return null/);
assert.match(dash, /company_id:currentCompany\?\.id,companyId:currentCompany\?\.id/);
assert.match(core, /body\.company_id \|\| body\.companyId/);

// Central: fundador pelo e-mail exato ou claim administrativa.
assert.match(admin, /FOUNDER_EMAIL='souzakleber876@gmail\.com'/);
assert.match(admin, /email===FOUNDER_EMAIL\|\|\['owner','platform_admin'\]\.includes\(meta\.platform_role\)/);
assert.match(admin, /isPlatformOwner\(claims,session\.user\?\.email\)/);

// Checkout: empresa vinculada, plano dela e valor.
const ca = checkout.indexOf('// CHECKOUT-SEGURO:INICIO'), cb = checkout.indexOf('// CHECKOUT-SEGURO:FIM');
const cctx = { company:{id:'empresa-1'}, cycle:'monthly', sessionStorage:{getItem:()=>null,setItem:()=>{}} };
vm.createContext(cctx); vm.runInContext(checkout.slice(ca,cb), cctx);
const catalog = [
 {plan_code:'10',name:'Inicial',max_employees:10,monthly_price:89.9,annual_price:916.98},
 {plan_code:'50',name:'Profissional',max_employees:50,monthly_price:299.9,annual_price:null},
];
assert.equal(cctx.isCheckoutAdminRole('admin_empresa'), true);
assert.equal(cctx.isCheckoutAdminRole('admin'), true);
assert.equal(cctx.isCheckoutAdminRole('colaborador'), false);
assert.equal(cctx.linkedPlanForCompany({plan_code:'50'}, catalog).name, 'Profissional');
assert.equal(cctx.linkedPlanForCompany({plan_code:10}, catalog).name, 'Inicial');
assert.equal(cctx.planPrice(catalog[1], 'monthly'), 299.9);
assert.equal(Math.round(cctx.planPrice(catalog[1], 'annual')*100), Math.round(299.9*12*0.85*100));
assert.match(checkout, /id="companySelect"/);
assert.match(checkout, /Empresa vinculada · assinatura/);
assert.match(checkout, /company\.name\+" · plano "\+p\.name/);
assert.doesNotMatch(checkout, /administra mais de uma empresa/);
console.log('corrige-ia-central-checkout ok');
