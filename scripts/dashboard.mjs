import { readFileSync, writeFileSync } from 'node:fs';
import { buildDashboards, DASHBOARDS } from './dashboard-model.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const dashboards = buildDashboards(read('../analysis/sprint2/analysis.json'), read('../analysis/sprint3/analysis.json'));
for (const [name, definition] of Object.entries(dashboards)) {
  writeFileSync(new URL('../dashboards/' + DASHBOARDS[name].file, import.meta.url), JSON.stringify(definition, null, 2) + '\n');
}
// Keep the published traceability table in sync with panel descriptions and query sources.
const evidence = {
  E1: 'apps/lab/probe.ts · fluxo autenticado', E2: 'R-01 a R-05 · avaliação residual',
  E3: 'S3-VAL · CT-01 a CT-10', E4: 'AC-01 a AC-10 · completion_evidence',
  E5: 'apps/lab/probe.ts e monitoring/prometheus.yml', E6: 'INC-01 · E04 e E05',
  E7: 'CT-01 a CT-10 · contagem por dimensão', E8: 'Ações P1 pendentes · risk e owner',
  I1: 'monitoring/rules.yml · lab:clinical_available', I2: 'apps/api/app.ts · histograma no onResponse',
  I3: 'apps/api/app.ts · contador por status e rota', I4: 'infra/compose.yaml · limites e cAdvisor',
  I5: 'infra/compose.yaml · limites, cAdvisor e node-exporter', I6: 'monitoring/prometheus.yml · job node',
  I7: 'monitoring/rules.yml · inventário de jobs', I8: 'B02/B03 e E02/E03 · amostras por métrica',
  S1: 'monitoring/rules.yml · FalhasDeLoginRepetidas', S2: 'apps/api/app.ts · onResponse da rota de login',
  S3: 'monitoring/rules.yml · grupos continuity e security', S4: 'INC-01 a INC-04 · technical_evidence',
  S5: 'E03/E05 e S3-E1-TIM/S3-E2-TIM', S6: 'logging/config.alloy · eventos da API e status',
  S7: 'E03/E05 e S3-E1-TIM/S3-E2-TIM', S8: 'Prometheus · up e lab:target_up',
  R1: 'R-01 a R-05 · residual', R2: 'R-01 a R-05 · residual', R3: 'R-01 a R-05 · residual',
  R4: 'Vulnerabilidades S2 · technical_evidence', R5: 'Vulnerabilidades S2 · ativo e technical_evidence',
  R6: 'R-01 a R-05 · inherent', R7: 'R-01 a R-05 · residual', R8: 'R-01 a R-05 · technical_evidence', R9: 'R-01 a R-05 · tratamento e comparação das notas',
  G1: 'S3-VAL · CT-01 a CT-10', G2: 'S3-VAL · controls e risks', G3: 'CT-01 a CT-04 · technical_evidence',
  G4: 'S3-INI e S3-VAL', G5: 'Ações P1 · completion_evidence', G6: 'CT-01 a CT-10 · dimensões e aplicabilidade',
  G7: 'CT-01 a CT-10 · technical_evidence', G8: 'AC-01 a AC-10 · completion_evidence',
};
const trace = ['# Rastreabilidade dos dashboards CyPark', '',
  'Gerado por `npm run dashboard`. Os IDs numéricos abrem o painel no Grafana. O painel 423 em Governança reúne os registros, arquivos e localizadores de evidência.', ''];
const cell = value => value.replaceAll('|', '&#124;').replaceAll('\n', ' ');
for (const [key, definition] of Object.entries(dashboards)) {
  const contract = DASHBOARDS[key];
  trace.push('## ' + contract.title, '', '| Bloco e painel | Fonte ou cálculo | Evidência ou localizador | Recorte | Meta ou limiar | Responsável | Decisão |',
    '|---|---|---|---|---|---|---|');
  for (const block of contract.blocks) for (const id of block.panelIds) {
    const panel = definition.panels.find(p => p.id === id);
    const metadata = /Fonte: ([^]*?)\. Recorte: ([^]*?)\. Meta\/limiar: ([^]*?)\. Responsável: ([^]*?)\. Decisão: ([^]*)\.$/.exec(panel.description.slice(panel.description.lastIndexOf('Fonte: ')));
    if (!metadata) throw new Error('Metadados incompletos no painel ' + id);
    const link = '[' + block.id + ' · ' + panel.title + ' (' + id + ')](http://localhost:3001/d/' + definition.uid + '?viewPanel=panel-' + id + ')';
    trace.push('| ' + [link, metadata[1], evidence[block.id], ...metadata.slice(2)].map(cell).join(' | ') + ' |');
  }
  trace.push('');
}
writeFileSync(new URL('../docs/rastreabilidade-dashboards.md', import.meta.url), trace.join('\n'));
console.log('CyPark: cinco visões geradas a partir das fontes preservadas.');
