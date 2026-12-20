import assert from 'node:assert';import fs from 'node:fs';
const admin=fs.readFileSync('admin.html','utf8'),dash=fs.readFileSync('dashboard.html','utf8');
for(const t of ['incidentsSummary','incidentSearch','incidentStatusFilter','incidentSeverityFilter','incidentSourceFilter','SLA vencido','adminSettingsSlaHours','auditSearch','auditCsvButton','exportAuditCsv','overviewHealth','renderCentralOps','company_dashboard'])assert(admin.includes(t),'admin: '+t);
assert(dash.includes("from('platform_incidents')")&&dash.includes('Suporte TI'),'dashboard abre chamado');
assert(fs.existsSync('docs/CENTRAL_DE_COMANDO.md'));
console.log('central-comando ok');
