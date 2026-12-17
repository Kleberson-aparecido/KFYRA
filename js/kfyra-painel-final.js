(function(){
function num(id){var e=document.getElementById(id);if(!e)return 0;var v=parseFloat(String(e.textContent).replace(/[^\d,.-]/g,'').replace(',','.'));return isNaN(v)?0:v}
function render(){
 var host=document.querySelector('.exec-pulse');if(!host)return;
 var total=num('totalEmployees'),active=num('activeEmployees'),dept=num('totalDepartments'),pending=num('execValPending');
 var pct=total>0?Math.round(active/total*100):0;
 var C=2*Math.PI*104,off=C-(C*pct/100);
 var el=document.getElementById('kfExecChart');
 if(!el){el=document.createElement('div');el.id='kfExecChart';var bars=host.querySelector('.exec-bars');if(bars)bars.replaceWith(el);else host.appendChild(el)}
 el.innerHTML='<div class="kf-chart"><div class="kf-donut"><svg width="250" height="250" viewBox="0 0 250 250"><defs><linearGradient id="kfg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset=".55" stop-color="#e879f9"/><stop offset="1" stop-color="#d7b875"/></linearGradient></defs><circle cx="125" cy="125" r="104" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="22"/><circle cx="125" cy="125" r="104" fill="none" stroke="url(#kfg)" stroke-width="22" stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+off+'"/></svg><div class="kf-donut-center"><strong>'+pct+'%</strong><span>EQUIPE ATIVA</span></div></div>'
 +'<div class="kf-legend">'
 +row('#a78bfa','Colaboradores ativos','De '+total+' cadastrados',active,total)
 +row('#d7b875','Departamentos','Estrutura organizacional',dept,Math.max(dept,total,1))
 +row('#f59e0b','Pendências no seu escopo','Somente departamento autorizado',pending,Math.max(pending,total,1))
 +'</div></div>';
 function row(color,label,note,val,max){var w=max>0?Math.min(100,Math.round(val/max*100)):0;return '<div class="kf-legend-row"><span class="kf-dot" style="background:'+color+'"></span><div>'+label+'<small>'+note+'</small></div><strong>'+val+'</strong><div class="kf-meter"><i style="width:'+w+'%"></i></div></div>'}
}
document.addEventListener('DOMContentLoaded',function(){render();var obs=new MutationObserver(function(){render()});['totalEmployees','activeEmployees','totalDepartments','execValPending'].forEach(function(id){var e=document.getElementById(id);if(e)obs.observe(e,{childList:true,characterData:true,subtree:true})})});
})();
