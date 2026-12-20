// Conselheira autônoma KFYRA: resolve o operacional seguro, escalona o sensível.
(function(root){
const SENSITIVE=[/jur[ií]dic|processo judicial|advogad|trabalhista|advert[eê]ncia|suspens[aã]o|demiss/i,/reembolso|estorno|cobran[çc]a indevida|chargeback|desconto|pre[çc]o|contrato|renova[çc][aã]o|pagamento.*(falhou|recusado|duplicado)/i,/rls|permiss[aã]o|vazamento|invas[aã]o|seguran[çc]a|senha de outro|acesso de outro|dados pessoais|lgpd/i,/excluir|apagar|remover.*(marca|documento|registro)|alterar.*(marca|jornada|banco de horas)|corrigir.*ponto/i];
const FAQ=[{re:/como.*(cadastr|adicion).*(colaborador|funcion)/i,ans:'No painel da empresa, abra Colaboradores e toque em novo cadastro; preencha nome, e-mail e departamento. O colaborador recebe o acesso pelo e-mail informado.'},{re:/onde.*(escala|turno)|como.*(criar|montar).*escala/i,ans:'No painel, abra Escalas, escolha o departamento e monte os turnos da semana; salve para valer para a equipe.'},{re:/como.*(abrir|criar).*chamado|suporte/i,ans:'No painel da empresa, aba Suporte TI: título, descrição e print do erro. A resposta da Central volta na mesma aba.'},{re:/esqueci.*senha|recuperar.*senha/i,ans:'Na tela de login, toque em esqueci minha senha e use o link enviado ao e-mail da conta (confira o spam). Nunca envie sua senha por chamado.'}];
function classify(x){
 const text=((x.title||'')+' '+(x.description||'')).toLowerCase();
 if(x.category==='billing'||x.category==='security'||x.severity==='critical')return{action:'escalate',reason:'categoria/gravidade sensível'};
 for(const re of SENSITIVE)if(re.test(text))return{action:'escalate',reason:'tema jurídico/financeiro/segurança/registro protegido'};
 for(const f of FAQ)if(f.re.test(text))return{action:'resolve',answer:f.ans,reason:'dúvida operacional conhecida'};
 return{action:'respond',reason:'operacional seguro: primeira resposta e coleta de detalhes'};
}
function decide(x,company,guidance){
 if(!['open','investigating'].includes(x.status))return null;
 if((x.resolution||'').includes('[Conselheira autônoma]'))return null;
 const c=classify(x);
 if(c.action==='resolve')return{status:'resolved',resolution:'[Conselheira autônoma] Olá, equipe de '+company+'. '+c.answer+' Se não resolver, respondam neste chamado que reabrimos na hora.',kind:'resolvido'};
 if(c.action==='escalate')return{status:'investigating',resolution:'[Conselheira autônoma] Olá, equipe de '+company+'. Recebemos e já colocamos em análise prioritária. Este tema exige validação do fundador (jurídico/financeiro/segurança), então não vamos improvisar: ele foi escalonado e a resposta definitiva volta aqui. Não enviem senhas nem dados bancários completos.',kind:'escalonado ao fundador'};
 return{status:'waiting_customer',resolution:'[Conselheira autônoma] '+guidance,kind:'respondido, aguardando empresa'};
}
root.KfyraConselheira={classify,decide};
if(typeof module!=='undefined')module.exports={classify,decide};
})(typeof window!=='undefined'?window:globalThis);
