// KFYRA — preflight SOMENTE LEITURA do acesso anônimo.
// Não lê valores de linhas: limit=0 e só o status HTTP de cada tabela.
// select=* evita falso positivo quando a tabela não tem coluna id.
// Uso: SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... node scripts/preflight-anonimo.mjs
// A chave publishable é pública (vai no navegador); nunca use service_role aqui.
const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const key = process.env.SUPABASE_PUBLISHABLE_KEY || '';
if (!base || !key) {
  console.error('Defina SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY (chave publishable pública).');
  process.exit(2);
}
if (/service_role|sb_secret_/.test(key)) {
  console.error('Recusado: esta ferramenta nunca usa chave secreta.');
  process.exit(2);
}
const tables = [
  'companies', 'employees', 'company_memberships', 'platform_incidents',
  'departamentos', 'employee_requests', 'attendance_records',
  'employee_absences', 'overtime_records', 'employee_private_data',
  'finance_entries', 'assistant_conversations', 'internal_access_grants',
];
// Tabelas que DEVEM negar anônimo depois da RLS definitiva.
const mustDeny = new Set(tables);
let failures = 0;
for (const table of tables) {
  let status = 'erro';
  try {
    const res = await fetch(`${base}/rest/v1/${table}?select=*&limit=0`, {
      headers: { apikey: key, authorization: `Bearer ${key}` },
    });
    status = res.status;
    // Descarta o corpo sem registrar valores.
    await res.text().catch(() => '');
  } catch { status = 'sem-conexao'; }
  const denied = status === 401 || status === 403 || status === 404;
  if (mustDeny.has(table) && !denied) failures++;
  console.log(`${table}: HTTP ${status} ${denied ? '(anônimo negado/inexistente)' : '⚠️ anônimo NÃO negado'}`);
}
console.log(failures
  ? `\nResultado: ${failures} tabela(s) ainda acessíveis ao anônimo. Não vender antes de fechar a RLS.`
  : '\nResultado: anônimo negado em todas as tabelas verificadas.');
process.exit(failures ? 1 : 0);
