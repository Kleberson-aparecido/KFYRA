import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const dash=readFileSync(new URL('../dashboard.html',import.meta.url),'utf8');
const ponto=readFileSync(new URL('../ponto.html',import.meta.url),'utf8');
const edge=readFileSync(new URL('../supabase/functions/kfyra-assistant-chat/index.ts',import.meta.url),'utf8');
for(const s of [dash,ponto]){
 assert.match(s,/kfyra-assistant-server.*===.0/); // ligado por padrão
 assert.doesNotMatch(s,/kfyra-assistant-server-off/); // falha não desliga sessão
 assert.match(s,/functions\.invoke\(.kfyra-assistant-chat/);
 assert.doesNotMatch(s,/GROQ_API_KEY|AI_PROVIDER_API_KEY|service_role/i);
}
assert.match(dash,/tryServerAssistantChat\(key,text\)\)\|\|await assistantChatReply/); // fallback
assert.match(ponto,/tentarCamillyServidor/);
assert.match(edge,/GROQ_API_KEY/);assert.match(edge,/api\.groq\.com\/openai\/v1/);assert.match(edge,/llama-3\.3-70b-versatile/);
console.log('ia-servidor-padrao ok');
