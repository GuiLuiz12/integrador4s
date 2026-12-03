import { sprint2Panels } from './dashboard-sprint2.mjs';
import { sprint3Panels } from './dashboard-sprint3.mjs';

import { COLORS } from './dashboard-palette.mjs';

export { COLORS };
export const IDS = { alerts: 110, logs: 114, fullLogs: 420, controls: 401, evolution: 402, actions: 403, indicators: 404, risks: 405, residual: 406, vulnerabilities: 407, incidents: 421, comparison: 422, evidence: 423 };
const prometheus = { type: 'prometheus', uid: 'prometheus' };
const loki = { type: 'loki', uid: 'loki' };
const analytical = { type: 'grafana-testdata-datasource', uid: 'sprint2-analysis' };
const clinical = 'route="/prontuarios/:id",traffic="clinical"';
const group = 'container_label_com_docker_compose_service';
const project = 'container_label_com_docker_compose_project="governanca-saude"';
const sourceIds = refs => [...new Set((refs ?? []).map(r => r.source))].join(', ');
const round = value => value == null ? null : Number(value.toFixed(2));
const localDate = value => new Date(value).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
const noData = [{ type: 'special', options: { match: 'null', result: { text: 'Sem dados', color: COLORS.secondary } } }];
const thresholds = steps => ({ mode: 'absolute', steps: steps.map(([value, color]) => ({ value, color })) });
const fixed = color => ({ mode: 'fixed', fixedColor: color });

export function dashboardLink(uid, panelId) {
  return '/d/' + uid + '?${__url_time_range}&${__all_variables}&kiosk=true' + (panelId ? '&viewPanel=panel-' + panelId : '');
}
function navigate(panel, title, panelId, uid) {
  const url = dashboardLink(uid, panelId);
  panel.links = [{ title, url, targetBlank: false }];
  if (['stat', 'gauge'].includes(panel.type)) panel.fieldConfig.defaults.links = [{ title, url, targetBlank: false }];
  return panel;
}
function base(id, title, type, x, y, w, h) {
  return { id, title, type, gridPos: { x, y, w, h },
    fieldConfig: { defaults: { unit: 'short', decimals: 2, noValue: 'Sem dados', mappings: structuredClone(noData), color: fixed(COLORS.cyan) }, overrides: [] }, options: {}, targets: [] };
}
function csv(headers, rows) {
  return [headers, ...rows].map(row => row.map(value => value == null ? '' : '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\n');
}
function data(panel, headers, rows) {
  panel.datasource = analytical;
  panel.fieldConfig.defaults.mappings = [];
  panel.targets = [{ refId: 'A', datasource: analytical, scenarioId: 'csv_content', csvContent: csv(headers, rows) }];
  return panel;
}
function table(id, title, x, y, w, h, headers, rows, widths = {}) {
  const p = data(base(id, title, 'table', x, y, w, h), headers, rows);
  p.options = { showHeader: true, cellHeight: 'md', footer: { show: false } };
  p.fieldConfig.defaults.custom = { minWidth: 86, align: 'auto', wrapText: false, wrapHeaderText: true, cellOptions: { type: 'auto' }, inspect: false };
  p.fieldConfig.overrides = Object.entries(widths).map(([name, width]) => ({ matcher: { id: 'byName', options: name }, properties: [{ id: 'custom.width', value: width }] }));
  return p;
}
// Also apply the table contract to the evidence panels imported from earlier sprints.
function styleTable(panel) {
  Object.assign(panel.options, { showHeader: true, cellHeight: 'md' });
  Object.assign(panel.fieldConfig.defaults.custom, { minWidth: 86, wrapText: false, wrapHeaderText: true, inspect: true });
  const description = /^(Categoria|Cenário|Critério|Decisão|Controle|Objetivo|Evidência|Impacto|Justificativa|Observação|Localizador|Arquivo|Achado|Situação atual|Conclusão|Ação$|Responsável|Estratégia|Resultado|Indicador|Meta|Tendência|Fórmula|Tratamento|Unidade|Métrica|Ativo)/;
  const columns = panel.targets[0].csvContent.split('\n', 1)[0].slice(1, -1).split('","');
  for (const name of columns) {
    const properties = {};
    if (description.test(name) && !(name === 'Ação' && [425, 1118].includes(panel.id))) properties['custom.wrapText'] = true;
    if (name === 'ID') properties['custom.width'] = 82;
    if (name === 'Categoria') properties['custom.width'] = 225;
    if (/^Evidências?$/.test(name)) properties['custom.width'] = 190;
    if (/ UTC$/.test(name)) properties['custom.width'] = 230;
    if (name === 'Data') properties['custom.width'] = 108;
    if (Object.keys(properties).length) field(panel, name, properties);
  }
}
function field(panel, name, properties) {
  panel.fieldConfig.overrides.push({ matcher: { id: 'byName', options: name }, properties: Object.entries(properties).map(([id, value]) => ({ id, value })) });
}
function statusField(panel, name, states) {
  field(panel, name, { mappings: [{ type: 'value', options: Object.fromEntries(Object.entries(states).map(([text, color]) => [text, { text, color }])) }], 'custom.cellOptions': { type: 'color-text' } });
}
function text(id, title, x, y, w, h, content) {
  const p = base(id, title, 'text', x, y, w, h);
  p.options = { mode: 'markdown', content }; p.transparent = true;
  return p;
}
function series(id, title, x, y, w, h, queries, unit = 'short') {
  const p = base(id, title, 'timeseries', x, y, w, h);
  p.datasource = prometheus;
  p.targets = queries.map(([legendFormat, expr], i) => ({ refId: String.fromCharCode(65 + i), datasource: prometheus, expr, legendFormat, range: true, instant: false }));
  p.fieldConfig.defaults.unit = unit;
  p.fieldConfig.defaults.mappings = [];
  p.fieldConfig.defaults.custom = { drawStyle: 'line', lineInterpolation: 'linear', lineWidth: 2, fillOpacity: 7, gradientMode: 'opacity',
    showPoints: 'never', spanNulls: false, insertNulls: false, axisPlacement: 'auto', axisColorMode: 'text',
    hideFrom: { legend: false, tooltip: false, viz: false }, thresholdsStyle: { mode: 'off' } };
  p.options = { tooltip: { mode: 'multi' }, legend: { displayMode: 'list', placement: 'bottom', calcs: [] } };
  p.description = 'Operação no período selecionado. Lacunas preservadas; ausência de dados não representa normalidade.';
  return p;
}
function stat(id, title, x, y, w, h, expr, unit = 'short') {
  const p = base(id, title, 'stat', x, y, w, h);
  p.datasource = prometheus; p.targets = [{ refId: 'A', datasource: prometheus, expr, instant: true }];
  p.fieldConfig.defaults.unit = unit;
  p.options = { reduceOptions: { calcs: ['lastNotNull'], fields: '', values: false }, colorMode: 'value', graphMode: 'none', textMode: 'auto', justifyMode: 'center' };
  return p;
}
function limit(panel, value) {
  panel.fieldConfig.defaults.thresholds = thresholds([[null, 'transparent'], [value, COLORS.yellow]]);
  panel.fieldConfig.defaults.custom.thresholdsStyle = { mode: 'dashed' };
}
function matrix(id, title, x, y, w, h, risks, assessment) {
  const impacts = [1, 2, 3, 4, 5];
  const styleName = impact => 'Estilo I=' + impact;
  const rows = [...impacts].reverse().map(probability => {
    const cells = impacts.map(impact => {
      const ids = risks.filter(r => r[assessment].probability === probability && r[assessment].impact === impact).map(r => r.id);
      const score = probability * impact;
      const fill = score >= 17 ? COLORS.red : score >= 10 ? COLORS.orange : score >= 5 ? COLORS.yellow : COLORS.blue;
      const style = ids.length ? { color: COLORS.background, backgroundColor: fill, fontWeight: 600 } : { color: COLORS.secondary };
      return { text: ids.join(' / ') || '—', style: JSON.stringify(style) };
    });
    return ['P ' + probability, ...cells.map(c => c.text), ...cells.map(c => c.style)];
  });
  const panel = table(id, title, x, y, w, h, ['P ↓ / I →', ...impacts.map(String), ...impacts.map(styleName)], rows, { 'P ↓ / I →': 76 });
  panel.fieldConfig.defaults.decimals = 0;
  for (const impact of impacts) {
    field(panel, String(impact), { 'custom.styleField': styleName(impact), 'custom.align': 'center' });
    field(panel, styleName(impact), { 'custom.hidden': true });
  }
  panel.description = 'Avaliação qualitativa P × I (1–5). Baixo 1–4; moderado 5–9; alto 10–16; crítico 17–25. Células vazias não possuem riscos. Melhorar detecção não reduz automaticamente o risco residual.';
  return panel;
}
export function containerQueries(service) {
  const selector = project + ',' + group + '=~"' + service + '"';
  const active = 'container_last_seen{' + selector + '} > (time() - 60)';
  // Match each current container before aggregating; old instances must not inflate usage.
  const cpu = 'sum by (' + group + ') (rate(container_cpu_usage_seconds_total{' + selector + '}[5m]) and on(id,instance) (' + active + '))';
  const quota = 'sum by (' + group + ') ((container_spec_cpu_quota{' + selector + '} / container_spec_cpu_period{' + selector + '}) and on(id,instance) (' + active + '))';
  const memory = 'sum by (' + group + ') (container_memory_working_set_bytes{' + selector + '} and on(id,instance) (' + active + '))';
  const memoryLimit = 'sum by (' + group + ') (container_spec_memory_limit_bytes{' + selector + '} and on(id,instance) (' + active + '))';
  return { cpu: '100 * (' + cpu + ') / (' + quota + ' > 0)', memory: '100 * (' + memory + ') / (' + memoryLimit + ' > 0)' };
}
function variables(hidden = false) {
  const choice = (name, label, values, description) => ({
    name, label, description, type: 'custom', query: values.join(','), includeAll: true, allValue: '.*', multi: false,
    current: { text: 'All', value: '$__all' }, hide: hidden ? 2 : 0, skipUrlSync: false,
    options: [{ text: 'All', value: '$__all', selected: true }, ...values.map(value => ({ text: value, value, selected: false }))],
  });
  return [
    choice('servico', 'Serviço · infraestrutura', ['api', 'postgres', 'lab', 'prometheus', 'grafana', 'node-exporter', 'cadvisor', 'loki', 'alloy'], 'Filtra as séries de contêineres na infraestrutura. O host mantém sua própria série.'),
    choice('evento', 'Evento · logs API', ['authentication', 'record_access', 'request_error'], 'Filtra logs da API; não altera métricas nem registros históricos.'),
    { name: 'correlacao', label: 'Correlação · logs', description: 'ID literal ou .* para todos. O detalhe preserva service, instance_id e correlation_id.', type: 'textbox', query: '.*', current: { text: '.*', value: '.*' }, options: [], hide: hidden ? 2 : 0, skipUrlSync: false },
    { name: 'instancia', label: 'Instância · logs', type: 'textbox', query: '.*', current: { text: '.*', value: '.*' }, options: [], hide: 2, skipUrlSync: false },
  ];
}
// Encode textbox values before interpolation: quotes, slashes and backticks stay data.
// These comparison labels exist only in the query and are removed from its result.
export const LOG_QUERY = '{service="api",event=~"${evento:regex}"} | json | label_format cypark_correlation=`{{ or (eq "${correlacao:percentencode}" ".%2A") (eq (urlquery .correlation_id) "${correlacao:percentencode}") }}`, cypark_instance=`{{ or (eq "${instancia:percentencode}" ".%2A") (eq (urlquery .instance_id) "${instancia:percentencode}") }}` | cypark_correlation="true" and cypark_instance="true" | drop cypark_correlation,cypark_instance';
function logs(id, title, x, y, w, h, maxLines) {
  const p = base(id, title, 'logs', x, y, w, h);
  p.datasource = loki; p.targets = [{ refId: 'A', datasource: loki, expr: LOG_QUERY, queryType: 'range', maxLines }];
  p.options = { showTime: true, showLabels: false, showCommonLabels: false, wrapLogMessage: true, prettifyLogMessage: false, enableLogDetails: true, sortOrder: 'Descending', dedupStrategy: 'none' };
  p.description = 'Eventos estruturados no período. Fonte: API. Correlação = service + instance_id + correlation_id. Visualização limitada a ' + maxLines + ' linhas recentes; a exportação paginada permanece nos comandos existentes. Não somar request_error à resposta correspondente.';
  return p;
}
function collapse(id, title, panels, y) {
  const children = structuredClone(panels), firstY = Math.min(...panels.map(p => p.gridPos.y));
  for (const p of children) p.gridPos.y += y + 1 - firstY;
  return { id, title, type: 'row', collapsed: true, gridPos: { x: 0, y, w: 24, h: 1 }, panels: children };
}
const view = (uid, file, title, prefix, ids, rows, details = []) => ({
  uid, file, title, rows, blocks: ids.map((id, i) => ({ id: prefix + (i + 1), panelIds: Array.isArray(id) ? id : [id] })),
  details: details.map(([id, panelId, expectedRows]) => ({ id, panelId, expectedRows })),
});
// Each row declares its height, followed by [panel ID, width] in the native 24-column grid.
export const DASHBOARDS = {
  executive: view('saude-v01', 'saude.json', 'Executiva', 'E', [1, 4, 11, 12, 13, 14, 15, 8], [
    [5, [1, 6], [4, 6], [11, 6], [12, 6]], [7, [13, 8], [14, 16]], [10, [15, 24]], [8, [8, 24]],
  ]),
  infrastructure: view('cypark-infra', 'infraestrutura.json', 'Infraestrutura e continuidade', 'I', [436, 101, [103, 102], 430, 431, 432, 105, 1108], [
    [2, [91, 24]], [6, [436, 10], [101, 14]], [7, [103, 12], [102, 12]],
    [2, [92, 24]], [5, [432, 12], [105, 12]], [8, [430, 12], [431, 12]], [18, [1108, 24]],
  ]),
  technical: view('cypark-secops', 'secops.json', 'Segurança e incidentes', 'S', [3, 116, [110, 119, 120], 111, 2, 117, 425, [114, 118]], [
    [5, [3, 6], [119, 5], [120, 13]], [8, [116, 10], [110, 14]], [10, [111, 12], [2, 12]], [10, [425, 24]], [8, [117, 9], [114, 10], [118, 5]],
  ], [['cronologia-integral', 426, 4], ['logs', 420], ['incidentes', 421, 2], ['comparacao', 422, 2]]),
  risks: view('cypark-riscos', 'riscos.json', 'Riscos e vulnerabilidades', 'R', [501, 502, 503, 504, 6, 7, 406, 405], [
    [5, [501, 8], [502, 8], [503, 8]], [6, [504, 12], [6, 12]], [10, [7, 12], [406, 12]], [16, [405, 24]],
  ], [['achados', 407, 5]]),
  governance: view('cypark-governanca', 'governanca.json', 'Governança e privacidade', 'G', [601, 602, 603, 402, 605, 606, 401, 403], [
    [5, [601, 6], [602, 6], [603, 6], [605, 6]], [10, [402, 10], [606, 14]], [19, [401, 24]], [16, [403, 24]],
  ], [['evidencias', 423], ['indicadores-s3', 404, 12], ['indicadores-s2', 1500, 18]]),
};

const operacao = 'Operação de TI', seguranca = 'Segurança de TI', governanca = 'Operação / Segurança de TI';
const pct = (part, total) => part == null || !(total > 0) ? null : 100 * part / total;
const point = [0, 0, 24, 6];
const snapshot = (id, title, headers, rows, widths) => table(id, title, ...point, headers, rows, widths);
const live = (id, title, queries, unit) => series(id, title, ...point, queries, unit);
const current = (id, title, expr, unit) => stat(id, title, ...point, expr, unit);
function indicator(id, title, label, value, unit = 'short', type = 'stat') {
  const p = data(base(id, title, type, ...point), [label], [[value]]);
  p.options = {
    reduceOptions: { calcs: ['lastNotNull'], fields: '', values: false }, graphMode: 'none',
    textMode: 'value_and_name', colorMode: 'value', orientation: 'auto', showThresholdMarkers: false
  };
  Object.assign(p.fieldConfig.defaults, { unit, decimals: 0, min: 0 });
  if (unit === 'percent') p.fieldConfig.defaults.max = 100;
  if (type === 'gauge') {
    Object.assign(p.options, { shape: 'gauge', showThresholdMarkers: false });
    p.fieldConfig.defaults.color = fixed(COLORS.blue);
  }
  if (type === 'bargauge') Object.assign(p.options, { orientation: 'horizontal', displayMode: 'basic', namePlacement: 'top' });
  return p;
}
function riskCount(id, title, count, total, color) {
  const p = indicator(id, title, 'Riscos', count, 'suffix: de ' + total);
  Object.assign(p.options, { textMode: 'value', justifyMode: 'center', text: { valueSize: 40 } });
  p.fieldConfig.defaults.color = fixed(count > 0 ? color : COLORS.text);
  return p;
}
function bars(id, title, headers, rows) {
  const p = data(base(id, title, 'barchart', ...point), headers, rows);
  p.options = {
    xField: headers[0], orientation: 'horizontal', showValue: 'always', stacking: 'none',
    legend: { showLegend: headers.length > 2, displayMode: 'list', placement: 'bottom' }, tooltip: { mode: 'multi' }
  };
  Object.assign(p.fieldConfig.defaults, { decimals: 0, min: 0 });
  return p;
}
function categoryColors(panel, column, mappings) {
  // Native bar charts can take the color of a mapped category field for each row.
  panel.options.colorByField = column;
  field(panel, column, { mappings });
  return panel;
}
function valueColors(colors) {
  return [{ type: 'value', options: Object.fromEntries(Object.entries(colors).map(([text, color]) => [text, { text, color }])) }];
}
function executiveTable(id, title, headers, rows, widths) {
  const style = 'Estilo da linha';
  const p = snapshot(id, title, [...headers, style], rows.map((row, i) => [
    ...row, JSON.stringify({ backgroundColor: i % 2 ? COLORS.surface : COLORS.card, color: COLORS.text }),
  ]), widths);
  p.fieldConfig.defaults.custom.styleField = style;
  field(p, style, { 'custom.hidden': true });
  return p;
}
function documentPanel(panel, source, window, owner, decision, target = 'Sem limiar definido') {
  panel.description = [panel.description, 'Fonte: ' + source + '.', 'Recorte: ' + window + '.',
  'Meta/limiar: ' + target + '.', 'Responsável: ' + owner + '.', 'Decisão: ' + decision + '.'].filter(Boolean).join(' ');
  return panel;
}
function assemble(key, panels, sections, date) {
  const cfg = DASHBOARDS[key];
  const links = Object.values(DASHBOARDS).filter(v => v !== cfg).map(v => ({ title: v.title, type: 'link', url: dashboardLink(v.uid), targetBlank: false }));
  const header = '**CyPark · ' + cfg.title + '**　·　Operação no período selecionado　·　Checkpoint de governança em ' + date;
  const visible = [text(90, '', 0, 0, 24, 2, header)];
  let y = 2;
  for (const [height, ...items] of cfg.rows) {
    let x = 0;
    for (const [id, width] of items) {
      const p = panels.find(panel => panel.id === id);
      if (!p) throw new Error('Painel ausente: ' + id);
      p.gridPos = { x, y, w: width, h: height }; visible.push(p); x += width;
    }
    if (x !== 24) throw new Error('Grade incompleta: ' + cfg.uid);
    y += height;
  }
  for (const [id, title, children] of sections) {
    let offset = 0;
    for (const p of children) { p.gridPos = { x: 0, y: offset, w: 24, h: p.gridPos.h }; offset += p.gridPos.h; }
    visible.push(collapse(id, title, children, y++));
  }
  const vars = variables().map(v => ({
    ...v, hide: (key === 'infrastructure' && v.name === 'servico') ||
      (key === 'technical' && ['evento', 'correlacao'].includes(v.name)) ? 0 : 2
  }));
  return {
    uid: cfg.uid, title: 'CyPark · ' + cfg.title, tags: ['cypark', 'saude', 'sprint-3'], schemaVersion: 39,
    version: 7, editable: false, timezone: 'America/Sao_Paulo', refresh: '15s', time: { from: 'now-1h', to: 'now' },
    graphTooltip: 1, panels: visible, templating: { list: vars }, links,
    annotations: { list: [{ builtIn: 1, datasource: { type: 'grafana', uid: '-- Grafana --' }, enable: true, hide: true, name: 'Annotations & Alerts', type: 'dashboard' }] }
  };
}
const probe = 'probe_success{job="probe"}';
const availability = '(100 * avg_over_time(' + probe + '[$__range])) and on() (up{job="probe"} == 1)';
const observed = 'count_over_time(' + probe + '[$__range])';
const completeness = 'clamp_max(100 * ' + observed + ' / ($__range_s / 15), 100)';
const period = 'período selecionado, coleta a cada 15 s';
const prom = (panel, source, decision, target, owner = operacao) =>
  documentPanel(panel, 'Prometheus · ' + source, period, owner, decision, target);
const jump = (p, key, id, title) => navigate(p, title, id, DASHBOARDS[key].uid);
function measures(panel, extra) {
  panel.targets[0].range = false;
  for (const [label, expr, unit] of extra) {
    panel.targets.push({
      refId: String.fromCharCode(65 + panel.targets.length), datasource: prometheus, expr,
      instant: true, range: false, legendFormat: label
    });
    field(panel, label, { unit, decimals: unit === 'short' ? 0 : 1 });
  }
  panel.options.textMode = 'value_and_name';
  return panel;
}
function stateColors(p, steps) {
  Object.assign(p.fieldConfig.defaults, { color: { mode: 'thresholds' }, thresholds: thresholds(steps) });
  return p;
}

function executivePanels(s2, s3, historical, gaps) {
  const c = s3.counts, panels = [];
  const availabilityPanel = current(1, 'Disponibilidade assistencial', availability, 'percent');
  availabilityPanel.targets[0].legendFormat = 'Fluxo autenticado';
  measures(availabilityPanel, [['Cobertura', completeness, 'percent']]);
  Object.assign(availabilityPanel.options, { wideLayout: false, text: { titleSize: 13, valueSize: 34 } });
  field(availabilityPanel, 'Cobertura', { color: fixed(COLORS.secondary) });
  panels.push(jump(prom(stateColors(availabilityPanel, [[null, COLORS.red], [99, COLORS.green]]), probe,
    'Investigar a jornada de login, consulta e banco quando a disponibilidade observada cair', '≥99%'), 'infrastructure', 436, 'Investigar continuidade'));
  panels.push(jump(historical(riskCount(4, 'Riscos prioritários', c.residual_risks_high_critical, s3.risks.length, s3.risks.some(r => r.residual.level === 'Crítico') ? COLORS.red : COLORS.orange),
    'counts.residual_risks_high_critical e risks[].residual.level', s3.risks.length, 'Priorizar tratamento de altos e críticos'), 'risks', 405, 'Consultar registro de riscos'));
  panels.push(jump(historical(indicator(11, 'Controles implementados', c.implemented + ' / ' + c.applicable, pct(c.implemented, c.applicable), 'percent', 'gauge'),
    'counts.implemented / counts.applicable × 100', c.applicable, 'Tratar controles incompletos', '100%'), 'governance', 401, 'Consultar controles'));
  panels.push(jump(historical(indicator(12, 'Execução do plano', c.actions_completed + ' / ' + c.actions_total, pct(c.actions_completed, c.actions_total), 'percent', 'gauge'),
    'counts.actions_completed / counts.actions_total × 100', c.actions_total, 'Conferir a evidência de conclusão'), 'governance', 403, 'Consultar plano de ação'));
  const budget = current(13, 'Orçamento de falhas consumido', '100 * (100 - (' + availability + ')) / (100 - 99)', 'percent');
  budget.targets[0].legendFormat = 'Orçamento usado';
  panels.push(jump(prom(measures(budget, [['Coleta', completeness, 'percent'], ['Amostras', observed, 'short']]), probe,
    'Comparar (100 − disponibilidade observada) / (100 − meta) × 100 com o orçamento do período, considerando a completude', 'meta de disponibilidade ≥99%'), 'infrastructure', 436, 'Conferir amostras e estado'));
  panels.push(jump(documentPanel(categoryColors(bars(14, 'Respostas 503 por operação · ' + localDate(s2.experiment.start), ['Operação', 'Respostas'], [
    ['Login', s2.events.authentication_503], ['Consulta de prontuário', s2.events.clinical_record_503]]), 'Operação', valueColors({ Login: COLORS.blue, 'Consulta de prontuário': COLORS.violet })),
    'analysis/sprint2/analysis.json · events.authentication_503 e events.clinical_record_503 · E04/E05',
    'INC-01 no experimento de ' + localDate(s2.experiment.start) + ', n=' + (s2.events.authentication_503 + s2.events.clinical_record_503) + ' respostas', operacao,
    'Priorizar a operação prejudicada. A unidade é resposta HTTP'), 'infrastructure', 5, 'Ver séries por rota'));
  panels.push(jump(historical(executiveTable(15, 'Controles com gaps prioritários', ['ID', 'Critério', 'Riscos prioritários', 'Responsável'],
    gaps.map(x => [x.id, x.criterion, x.priorityRisks.join(', '), x.owner]), { ID: 82, Critério: 430 }),
    'controls[].status, criterion, risks, owner × risks[].residual.level', s3.controls.length, 'Tratar cada controle incompleto uma vez', 'zero gaps'), 'governance', 401, 'Abrir critérios e evidências'));
  field(budget, 'Coleta', { color: fixed(COLORS.blue) });
  field(budget, 'Amostras', { color: fixed(COLORS.secondary) });
  const planned = s3.actions.filter(a => a.priority === 'P1' && a.status !== 'Concluída');
  panels.push(jump(historical(executiveTable(8, 'Decisões P1 pendentes', ['ID', 'Decisão', 'Risco', 'Responsável', 'Prazo', 'Situação'],
    planned.map(a => [a.id, a.action, a.risk, a.owner, 'D+' + a.deadline_days, a.status]), { ID: 82, Decisão: 380, Risco: 86, Prazo: 86 }),
    'actions[] · priority, status, action, risk, owner, deadline_days', planned.length, 'Priorizar aprovações pelos prazos relativos D+'), 'governance', 403, 'Abrir plano completo'));
  return panels;
}
const rate = selector => 'sum(rate(clinical_requests_total{' + selector + '}[5m]))';
const loginRoute = 'route="/auth/login"';
const responseRate = (selector, status) => '(' + rate(selector + ',status="' + status + '"') + ' or on() (0 * ' + rate(selector) + '))';
function resourceRanking(id, title, containers, host, color) {
  const services = 'label_join((' + containers + '), "ativo", "", "' + group + '")';
  const hostAsset = 'label_replace((' + host + '), "ativo", "Host", "", "")';
  const query = 'sort_desc(topk(8, max by (ativo) (' + services + ' or ' + hostAsset + ')))';
  const p = base(id, title, 'barchart', ...point);
  p.datasource = prometheus;
  p.targets = [{ datasource: prometheus, refId: 'A', expr: query, instant: true, range: false, format: 'table' }];
  p.transformations = [
    { id: 'organize', options: { excludeByName: { Time: true }, renameByName: { ativo: 'Ativo', Value: 'Uso' } } },
    { id: 'sortBy', options: { sort: [{ field: 'Uso', desc: true }] } },
  ];
  p.options = { orientation: 'horizontal', xField: 'Ativo', colorByField: 'Uso', showValue: 'always',
    legend: { showLegend: false }, tooltip: { mode: 'single' } };
  Object.assign(p.fieldConfig.defaults, { unit: 'percent', decimals: 1, min: 0, max: 100 });
  stateColors(p, [[null, color], [80 * (1 + Number.EPSILON), COLORS.orange]]);
  return p;
}

function peakStyle(metric) {
  const value = metric.experiment.peak, target = metric.threshold;
  let color = COLORS.text;
  if (Number.isFinite(value) && Number.isFinite(target)) {
    if (metric.key === 'availability_percent') {
      if (value < target) color = COLORS.red;
    } else if (value > target || (value === target && metric.key === 'clinical_errors_percent')) color = COLORS.red;
  }
  return JSON.stringify({ color, fontWeight: 600 });
}

function infrastructurePanels(s2) {
  const flow = current(436, 'Estado da jornada clínica', 'lab:clinical_available');
  flow.targets[0].legendFormat = 'Consulta atual';
  field(flow, 'Consulta atual', { mappings: [{ type: 'value', options: { 0: { text: 'Indisponível', color: COLORS.red }, 1: { text: 'Disponível', color: COLORS.green } } }] });
  measures(flow, [['Disponibilidade', availability, 'percent'], ['Coleta', completeness, 'percent'], ['Amostras', observed, 'short']]);
  const disk = current(432, 'Disco e uptime do host', '100 * (1 - node_filesystem_avail_bytes{mountpoint="/",fstype!~"tmpfs|overlay"} / (node_filesystem_size_bytes{mountpoint="/",fstype!~"tmpfs|overlay"} > 0))', 'percent');
  disk.targets[0].legendFormat = 'Raiz utilizada';
  measures(disk, [['Uptime', 'time() - node_boot_time_seconds', 'dtdurations']]);
  Object.assign(disk.options, { wideLayout: false, text: { titleSize: 14, valueSize: 26 } });
  const coverage = current(105, 'Cobertura dos alvos', 'lab:collection_coverage_percent', 'percent');
  coverage.targets[0].legendFormat = 'Cobertura'; measures(coverage, [['Alvos ativos', 'sum(lab:target_up)', 'short'], ['Esperados', 'count(lab:target_expected)', 'short']]);
  const hist = 'clinical_request_duration_seconds_';
  const p95 = live(101, 'Latência p95 · consultas bem-sucedidas', [['p95', '1000 * histogram_quantile(0.95, sum by(le) (rate(' + hist + 'bucket{' + clinical + '}[5m]))) and on() (sum(rate(' + hist + 'count{' + clinical + '}[5m])) > 0)']], 'ms');
  limit(p95, 500);
  const volume = rate(clinical);
  const errors = '100 * ' + rate(clinical + ',status=~"5.."') + ' / (' + volume + ' > 0)';
  const throughput = live(103, 'Vazão clínica · janela de 5 min', [['Consultas/s', volume]], 'reqps');
  Object.assign(throughput.fieldConfig.defaults.custom, { lineInterpolation: 'linear', fillOpacity: 7 });
  throughput.options.legend = { displayMode: 'list', placement: 'bottom', showLegend: true, calcs: ['mean', 'lastNotNull'] };
  const failures = live(102, 'Erros e indisponibilidade · janela de 5 min', [
    ['Login 503/s', responseRate(loginRoute, '503')], ['Consultas 5xx/s', rate(clinical + ',status=~"5.."')],
  ], 'reqps');
  Object.assign(failures.fieldConfig.defaults.custom, { drawStyle: 'line', fillOpacity: 5, lineWidth: 2, stacking: { mode: 'none', group: 'A' } });
  field(failures, 'Login 503/s', { color: fixed(COLORS.orange) });
  field(failures, 'Consultas 5xx/s', { color: fixed(COLORS.red) });
  const service = containerQueries('${servico:regex}');
  const hostCpu = '100 * (1 - avg(rate(node_cpu_seconds_total{mode="idle"}[5m])))';
  const hostMemory = '100 * (1 - node_memory_MemAvailable_bytes / (node_memory_MemTotal_bytes > 0))';
  const cpu = resourceRanking(430, 'CPU por ativo · top 8 atual', service.cpu, hostCpu, COLORS.blue);
  const memory = resourceRanking(431, 'Memória por ativo · top 8 atual', service.memory, hostMemory, COLORS.violet);
  p95.fieldConfig.defaults.decimals = 0;
  Object.assign(p95.fieldConfig.defaults.custom, { axisSoftMin: 0, axisSoftMax: 550 });
  Object.assign(throughput.fieldConfig.defaults.custom, { axisSoftMin: 0, axisSoftMax: 1 });
  failures.fieldConfig.defaults.min = 0;
  failures.options.legend = { displayMode: 'list', placement: 'bottom', showLegend: true, calcs: ['lastNotNull'] };
  const comparison = snapshot(1108, 'Capacidade · baseline e experimento', ['Métrica', 'Unidade', 'Base · média', 'Base · pico', 'Base · n', 'Exp. · média', 'Exp. · pico', 'Exp. · n', 'Fontes', 'Estilo do pico'],
    s2.metrics.map(m => [m.metric, m.unit, round(m.baseline.mean), round(m.baseline.peak), m.baseline.samples, round(m.experiment.mean), round(m.experiment.peak), m.experiment.samples, m.evidence.join(', '), peakStyle(m)]), { Métrica: 180, Unidade: 185 });
  for (const name of ['Base · n', 'Exp. · n']) field(comparison, name, { decimals: 0 });
  field(comparison, 'Estilo do pico', { 'custom.hidden': true });
  field(comparison, 'Exp. · pico', { 'custom.styleField': 'Estilo do pico' });
  const panels = [
    text(91, '', ...point, '### Jornada clínica'),
    text(92, '', ...point, '### Infraestrutura e capacidade'),
    prom(flow, 'lab:clinical_available e ' + probe, 'Comparar disponibilidade e completude antes de atribuir falha', '≥99% de disponibilidade'),
    prom(disk, 'node_filesystem_avail_bytes / size_bytes e time() − node_boot_time_seconds', 'Verificar espaço na raiz e reinícios'),
    jump(prom(coverage, 'lab:collection_coverage_percent, lab:target_up e lab:target_expected', 'Localizar o job com coleta ausente', '100% dos jobs esperados'), 'infrastructure', 434, 'Detalhar os alvos'),
    prom(p95, hist + 'bucket e count, rota de prontuários e tráfego clínico HTTP 200', 'Avaliar atraso junto com erros', '≤500 ms'),
    prom(throughput, 'clinical_requests_total · taxa de respostas da rota clínica em 5 min', 'Comparar a média e o valor mais recente da vazão clínica'),
    jump(prom(failures, 'clinical_requests_total · taxas de login 503 e de consultas 5xx em respostas/s', 'Localizar a operação afetada e verificar o percentual de erros no detalhe'), 'infrastructure', 104, 'Ver percentual de 5xx e meta'),
    jump(prom(cpu, 'cAdvisor · uso / quota dos contêineres ativos e node_cpu_seconds_total', 'Comparar CPU usada com a quota do contêiner ou com todos os núcleos do host', '>80%'), 'infrastructure', 439, 'Ver séries completas de CPU'),
    jump(prom(memory, 'cAdvisor · working set / limite dos contêineres ativos e node_memory_MemAvailable_bytes / MemTotal', 'Comparar working set com limite do contêiner ou memória ocupada com memória total do host', '>80%'), 'infrastructure', 440, 'Ver séries completas de memória'),
    documentPanel(comparison, 'analysis/sprint2/analysis.json · metrics[].baseline, experiment e evidence',
      'baseline ' + localDate(s2.baseline.start) + ' e experimento ' + localDate(s2.experiment.start) + '; n por métrica na tabela', operacao, 'Comparar média e pico com suas unidades e amostras'),
  ];
  const details = [
    prom(live(439, 'CPU · séries completas', [['{{' + group + '}}', service.cpu], ['Host', hostCpu]], 'percent'), 'cAdvisor e node_exporter', 'Comparar contêineres ativos com o host no período', '>80%'),
    prom(live(440, 'Memória · séries completas', [['{{' + group + '}}', service.memory], ['Host', hostMemory]], 'percent'), 'cAdvisor e node_exporter', 'Conferir as séries anteriores ao ranking final', '>80%'),
    prom(live(104, 'Erros clínicos 5xx · percentual', [['Consultas 5xx', errors]], 'percent'), 'clinical_requests_total · 5xx / total clínico em 5 min', 'Comparar erros com a meta quando houver tráfego', '<1%'),
    prom(live(434, 'Coleta por alvo', [['{{job}}', 'lab:target_up']]), 'lab:target_up', 'Investigar cada alvo', '1 em cada job'),
    prom(live(5, 'Continuidade clínica por rota', [['Consultas 2xx', rate(clinical + ',status=~"2.."')], ['Consultas 5xx', rate(clinical + ',status=~"5.."')], ['Login 503', responseRate(loginRoute, '503')]], 'reqps'), 'clinical_requests_total', 'Localizar falha de login ou consulta'),
    prom(live(435, 'Rede por serviço', [['{{' + group + '}}', 'sum by (' + group + ') (rate(container_network_receive_bytes_total{' + project + ',' + group + '=~"${servico:regex}"}[5m]) + rate(container_network_transmit_bytes_total{' + project + ',' + group + '=~"${servico:regex}"}[5m]))']], 'Bps'), 'cAdvisor · rede transmitida e recebida', 'Comparar tráfego entre serviços'),
    prom(current(437, 'Completude da coleta', completeness, 'percent'), probe, 'Conferir amostras observadas sobre esperadas'),
    prom(current(438, 'Amostras observadas', observed), probe, 'Dimensionar a população da disponibilidade'),
  ];
  return { panels, details };
}

function securityPanels(s2, s3, detail) {
  const incidents = [...s2.incidents, ...s3.incidents], c = s3.counts;
  const fixedRange = 'S2 ' + localDate(s2.experiment.start) + ' e S3 ' + localDate(s3.assessed_at) + '; n=' + s2.incidents.length + ' e ' + s3.incidents.length + ' incidentes respectivamente';
  const incident = (p, fields, decision) => documentPanel(p, 'analysis/sprint{2,3}/analysis.json · ' + fields, fixedRange, seguranca, decision);
  const loginFailures = '(sum(increase(clinical_auth_failures_total{stage="login"}[1m])) and on() (up{job="api"} == 1))';
  const firing = 'ALERTS{alertname="FalhasDeLoginRepetidas",alertstate="firing"}';
  const loginState = (expr, state) => 'label_replace((' + expr + '), "estado", "' + state + '", "", "")';
  const withoutAlert = loginFailures + ' unless on() ' + firing;
  const count = current(3, 'Falhas de login · último minuto', [
    loginState(loginFailures + ' and on() ' + firing, 'Alerta disparado'),
    loginState('(' + withoutAlert + ') > 0', 'Em observação'),
    loginState('(' + withoutAlert + ') == 0', 'Sem falhas'),
  ].join(' or '));
  Object.assign(count.targets[0], { range: false, legendFormat: '{{estado}}' });
  count.options.textMode = 'value_and_name';
  field(count, 'Alerta disparado', { color: fixed(COLORS.red) });
  field(count, 'Em observação', { color: fixed(COLORS.yellow) });
  field(count, 'Sem falhas', { color: fixed(COLORS.green) });
  const errorRate = live(116, 'Respostas 401 no login · taxa em 5 min', [['Login 401', '100 * ' + responseRate(loginRoute, '401') + ' / (' + rate(loginRoute) + ' > 0)']], 'percent');
  const alertSelector = 'ALERTS{alertname=~"ConsultaAssistencialIndisponivel|FalhaDeColeta|FalhasDeLoginRepetidas",alertstate=~"pending|firing"}';
  const alerts = live(110, 'Atividade de alertas · período', [
    ['{{alertname}} · {{job}} · {{severity}} · {{alertstate}}', alertSelector],
  ]);
  alerts.targets[0].interval = '15s';
  // An empty Prometheus frame has no time field. A single null at the endpoint
  // keeps Grafana's time axis available without inventing a state or filling gaps.
  alerts.targets.push({ refId: 'C', datasource: prometheus, legendFormat: ' ', instant: true, range: false,
    expr: 'absent_over_time(' + alertSelector + '[$__range]) * NaN' });
  alerts.type = 'state-timeline';
  alerts.options = { showValue: 'auto', mergeValues: true, rowHeight: 0.45, legend: { showLegend: false }, tooltip: { mode: 'single' } };
  alerts.fieldConfig.defaults.custom = { lineWidth: 1, fillOpacity: 48, spanNulls: false };
  for (const [suffix, label, color] of [['pending', 'Pendente', COLORS.yellow], ['warning · firing', 'Aviso disparado', COLORS.orange], ['critical · firing', 'Crítico disparado', COLORS.red]]) {
    alerts.fieldConfig.overrides.push({ matcher: { id: 'byRegexp', options: '.*' + suffix + '$' }, properties: [
      { id: 'color', value: fixed(color) }, { id: 'mappings', value: [{ type: 'value', options: { 1: { text: label, color } } }] },
    ] });
  }
  const up = 'up{job="prometheus"}';
  const collection = current(119, 'Coleta Prometheus', 'last_over_time(' + up + '[15s])');
  collection.fieldConfig.defaults.mappings.push({ type: 'value', options: { 1: { text: 'Ativa', color: COLORS.green }, 0: { text: 'Indisponível', color: COLORS.red } } });
  const samples = 'min(count_over_time(' + up + '[$__range]))';
  const evaluationFailures = 'prometheus_rule_evaluation_failures_total{job="prometheus",rule_group=~".*;(continuity|security)"}';
  const missed = 'prometheus_rule_group_iterations_missed_total{job="prometheus",rule_group=~".*;(continuity|security)"}';
  const rulesHealthy = [evaluationFailures, missed].map(metric =>
    '(count(increase(' + metric + '[$__range]) == 0) == 2)').join(' and on() ');
  const healthy = '(' + rulesHealthy + ') and on() (min(min_over_time(' + up + '[$__range])) == 1) and on() (' + samples + ' >= clamp_min(ceil(vector($__range_s / 15)), 1))';
  const observedAlerts = 'count(max_over_time(' + alertSelector + '[$__range])) > 0';
  const activity = current(120, 'Observação de alertas no período', [
    '(2 * (' + observedAlerts + ' > bool 0)) and on() (' + healthy + ')',
    '(3 * (' + observedAlerts + ' > bool 0))',
    '((' + healthy + ') > bool 0)',
    '(0 * ' + samples + ')',
  ].join(' or on() '));
  activity.fieldConfig.defaults.mappings.push({ type: 'value', options: {
    0: { text: 'Cobertura incompleta', color: COLORS.yellow },
    1: { text: 'Nenhum alerta ativo observado', color: COLORS.secondary },
    2: { text: 'Alerta observado', color: COLORS.orange },
    3: { text: 'Alerta observado · cobertura incompleta', color: COLORS.orange },
  } });
  for (const p of [activity, collection]) {
    p.targets[0].range = false;
    Object.assign(p.options, { textMode: 'value', text: { valueSize: 24 } });
  }
  const categories = snapshot(111, 'Incidentes por categoria', ['Categoria', 'Data', 'Status', 'Severidade'], incidents.map(i => [i.category, localDate(i.onset), i.status, i.severity]), { Categoria: 175, Data: 95 });
  const response = snapshot(2, 'Tempos de resposta por cenário', ['Cenário (n)', 'MTTD (s)', 'MTTR (s)', 'Data'],
    [...s2.incidents.map(i => [i.category + ' (1)', round(i.detection_seconds), round(i.recovery_seconds), localDate(i.onset)]),
    ['Login (' + c.security_samples + ')', round(c.mttd_seconds), round(c.mttr_seconds), localDate(s3.assessed_at)]], { 'Cenário (n)': 165, 'MTTD (s)': 82, 'MTTR (s)': 82, Data: 90 });
  const eventCounts = base(117, 'Eventos de resposta por tipo e status', 'barchart', ...point);
  eventCounts.datasource = loki;
  // Keep only low-cardinality dimensions before counting log entries for the selected range.
  const eventQuery = 'sum by (categoria) (count_over_time(' + LOG_QUERY + ' | __error__="" | event=~"authentication|record_access" | label_format categoria=`{{.event}} · HTTP {{.status}}` | keep categoria [$__range]))';
  eventCounts.targets = [{ refId: 'A', datasource: loki, expr: eventQuery, queryType: 'instant', legendFormat: '{{categoria}}' }];
  eventCounts.transformations = [
    { id: 'labelsToFields', options: { mode: 'columns' } },
    { id: 'organize', options: { excludeByName: { Time: true }, renameByName: { Value: 'Eventos' } } },
  ];
  eventCounts.options = {
    xField: 'categoria', orientation: 'horizontal', showValue: 'always',
    legend: { showLegend: false }, tooltip: { mode: 'single' }
  };
  Object.assign(eventCounts.fieldConfig.defaults, { min: 0, decimals: 0, unit: 'none' });
  const responseColors = { 200: COLORS.cyan, 401: COLORS.yellow, 503: COLORS.red };
  categoryColors(eventCounts, 'categoria', Object.entries(responseColors).map(([status, color]) => ({
    type: 'regex', options: { pattern: 'HTTP ' + status + '$', result: { color } },
  })));
  field(errorRate, 'Login 401', { color: fixed(COLORS.orange) });
  const clock = value => new Date(value).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hourCycle: 'h23' });
  const timeCell = (value, onset) => localDate(value) === localDate(onset) ? clock(value) : localDate(value) + ' ' + clock(value);
  const timeline = snapshot(425, 'Cronologia dos ensaios · BRT', ['ID', 'Categoria', 'Data', 'Início', 'Detecção', 'Ação', 'Encerramento', 'Evidências'],
    incidents.map(i => [i.id, i.category, localDate(i.onset), ...[i.onset, i.detected, i.response, i.recovered].map(t => timeCell(t, i.onset)), sourceIds(i.technical_evidence)]),
    { ID: 82, Categoria: 235, Data: 110, Início: 105, Detecção: 105, Ação: 105, Encerramento: 115, Evidências: 210 });
  const originalTimes = snapshot(426, 'Cronologia integral · timestamps de origem', ['ID', 'Categoria', 'Início UTC', 'Detecção UTC', 'Ação UTC', 'Encerramento UTC', 'Evidências'],
    incidents.map(i => [i.id, i.category, i.onset, i.detected, i.response, i.recovered, sourceIds(i.technical_evidence)]), { ID: 82, Categoria: 225 });
  const recent = logs(114, 'Investigação · eventos da API', ...point, 30);
  recent.targets[0].expr += ' | line_format "{{.event}} · HTTP {{.status}} · {{.service}}"';
  const sources = current(118, 'Coleta das fontes de logs', 'lab:target_up{job=~"loki|alloy"}'); sources.targets[0].legendFormat = '{{job}}';
  sources.options.textMode = 'value_and_name'; sources.fieldConfig.defaults.mappings = [{ type: 'value', options: { 0: { text: 'Sem coleta', color: COLORS.secondary }, 1: { text: 'Ativa', color: COLORS.green } } }];
  const panels = [
    jump(prom(count, 'increase(clinical_auth_failures_total{stage="login"}[1m])', 'Confirmar as respostas 401 nos eventos. Incremento estimado', '≥5/min por 15 s', seguranca), 'technical', 420, 'Investigar eventos'),
    prom(errorRate, 'clinical_requests_total · 401 / todas as respostas de login, incluindo 503', 'Conferir status de autenticação e indisponibilidade', undefined, seguranca),
    prom(collection, up, 'Conferir a última amostra de coleta nos 15 s finais', '1 = ativa', operacao),
    prom(activity, 'ALERTS e up do Prometheus', 'Ler a timeline quando houver alertas. A ausência observada exige todas as amostras esperadas com valor 1 e avaliações sem falhas ou iterações perdidas nos grupos de continuidade e segurança. A consulta conta presença, não episódios', 'uma amostra a cada 15 s', seguranca),
    prom(alerts, 'ALERTS por regra, alvo, estado e severidade', 'Ler cada faixa junto do resumo de cobertura. A resolução da regra não determina encerramento do incidente', 'clínico e coleta 1 min, login 15 s', seguranca),
    incident(categories, 'incidents[].category, severity, status, onset', 'Consultar situação final de cada ensaio'),
    jump(incident(response, 'incidents[].detection_seconds, recovery_seconds e S3 counts.mttd_seconds/mttr_seconds', 'Comparar início → detecção e detecção → recuperação apenas na mesma categoria'), 'technical', 422, 'Comparar ensaios de autenticação'),
    documentPanel(eventCounts, 'Loki · count_over_time de linhas de resposta agrupadas por event/status', period, seguranca, 'Comparar volumes registrados. Para a contagem exata, deduplicar a exportação por service, instance_id e correlation_id. request_error fica nos logs'),
    jump(incident(timeline, 'incidents[].onset/detected/response/recovered/technical_evidence', 'Verificar disparo, ação e encerramento nas fontes'), 'governance', 423, 'Abrir evidências'),
    jump(documentPanel(recent, 'Loki · eventos filtrados da API', period, seguranca, 'Investigar a correlação com a instância de origem'), 'technical', 420, 'Abrir logs e correlação'),
    prom(sources, 'lab:target_up para loki/alloy', 'Confirmar a entrega com uma consulta aos eventos', 'coleta ativa', operacao),
  ];
  timeline.links.unshift({ title: 'Abrir horários originais com fuso e precisão', url: dashboardLink(DASHBOARDS.technical.uid, 426), targetBlank: false });
  const details = [documentPanel(logs(420, 'Eventos e correlação · API', ...point, 200), 'Loki · eventos da API', period, seguranca, 'Inspecionar service, instance_id e correlation_id'),
  incident(originalTimes, 'incidents[].onset/detected/response/recovered', 'Conferir datas, fuso e precisão de cada marco'),
  incident(detail('Incidentes de segurança · cronologia', 421), 'S3 incidents', 'Reconstituir as duas execuções de login'),
  incident(detail('Evolução entre execuções · mesma categoria', 422), 'S3 incidents', 'Comparar detecção e encerramento das execuções de login')];
  details[0].gridPos.h = 15;
  return { panels, details };
}

function riskPanels(s2, s3, historical, detail) {
  const risks = s3.risks, n = risks.length, counts = s3.counts;
  const byLevel = (id, title, level, band) => historical(riskCount(id, title, risks.filter(r => r.residual.level === level).length, n, level === 'Crítico' ? COLORS.red : COLORS.orange),
    'risks[].residual.level', n, 'Priorizar os registros deste nível', band);
  const priority = historical(indicator(503, 'Exposição prioritária', 'Altos e críticos · ' + counts.residual_risks_high_critical + '/' + n,
    pct(counts.residual_risks_high_critical, n), 'percent', 'gauge'), 'counts.residual_risks_high_critical / risks.length × 100', n, 'Priorizar o tratamento dos riscos altos e críticos');
  const hasCritical = risks.some(r => r.residual.level === 'Crítico');
  priority.fieldConfig.defaults.color = fixed(hasCritical ? COLORS.red : counts.residual_risks_high_critical ? COLORS.orange : COLORS.text);
  priority.description += ' O destaque rosa identifica a presença de risco residual crítico no registro.';
  const historicalFinding = (p, source) => jump(documentPanel(p, 'analysis/sprint2/analysis.json · ' + source,
    'revisão da Sprint 2 · ' + localDate(s2.experiment.start) + ' · n=' + s2.vulnerabilities.length + ' achados', seguranca,
    'Verificar a situação do achado no checkpoint e consultar suas fontes'), 'risks', 407, 'Consultar situação dos achados');
  const severity = historicalFinding(bars(504, 'Achados por severidade', ['Severidade', 'Achados'], Object.entries(s2.counts.vulnerabilities_by_severity)), 'counts.vulnerabilities_by_severity');
  categoryColors(severity, 'Severidade', valueColors({ Alta: COLORS.orange, Média: COLORS.yellow }));
  const assets = [...new Set(s2.vulnerabilities.map(v => v.asset))];
  const levels = Object.keys(s2.counts.vulnerabilities_by_severity);
  const byAsset = historicalFinding(bars(6, 'Ativos com achados', ['Ativo', ...levels], assets.map(asset => [asset, ...levels.map(level => s2.vulnerabilities.filter(v => v.asset === asset && v.severity === level).length)])), 'vulnerabilities[].asset e severity');
  byAsset.options.stacking = 'normal'; field(byAsset, 'Alta', { color: fixed(COLORS.orange) }); field(byAsset, 'Média', { color: fixed(COLORS.yellow) });
  const heat = (id, title, key) => historical(matrix(id, title, ...point, risks, key), 'risks[].' + key + '.probability × impact', n, 'Revisar as avaliações e justificativas', 'baixo 1–4, moderado 5–9, alto 10–16, crítico 17–25');
  const register = historical(snapshot(405, 'Registro de riscos e tratamento', ['ID', 'Ativo', 'Residual', 'Responsável', 'Tratamento', 'Ações', 'Impacto', 'Justificativa residual', 'Evidências'],
    risks.map(r => [r.id, r.asset, r.residual.level, r.owner, r.treatment, r.actions.join(', '), r.impact_description, r.residual.rationale, sourceIds(r.technical_evidence)]),
    { ID: 68, Ativo: 180, Residual: 95, Responsável: 140, Tratamento: 110, Ações: 160, Impacto: 270, 'Justificativa residual': 310 }),
    'risks[].impact_description, residual, owner, treatment, actions, technical_evidence', n, 'Conferir o tratamento e a sustentação do risco residual');
  statusField(register, 'Residual', { Crítico: COLORS.red, Alto: COLORS.orange, Moderado: COLORS.yellow, Baixo: COLORS.blue });
  return {
    panels: [byLevel(501, 'Riscos residuais críticos', 'Crítico', 'P × I de 17 a 25'), byLevel(502, 'Riscos residuais altos', 'Alto', 'P × I de 10 a 16'),
      priority, severity, byAsset, heat(7, 'Matriz inerente · P × I', 'inherent'), heat(406, 'Matriz residual · P × I', 'residual'), register],
    details: [historical(detail('Achados históricos · situação atual', 407), 'vulnerabilities[].current_status', s3.vulnerabilities.length, 'Conferir a situação atual e a fonte do achado')]
  };
}

function governancePanels(s2, s3, historical, detail, gaps) {
  const c = s3.counts, controls = s3.controls;
  const sourceMap = new Map([...s2.sources, ...s3.sources].map(s => [s.id, s]));
  const access = controls.filter(x => ['CT-01', 'CT-02', 'CT-03', 'CT-04'].includes(x.id));
  const implemented = access.filter(x => x.status === 'Implementado').length;
  const p1 = s3.actions.filter(a => a.priority === 'P1');
  const finished = p1.filter(a => a.status === 'Concluída' && a.completion_evidence?.some(e => sourceMap.has(e.source) && e.locator && e.observation));
  const movement = bars(402, 'Evolução dos controles · checkpoints', ['Checkpoint', 'Implementados (%)'], s3.checkpoints.map(x => [x.source + ' · ' + localDate(x.at), pct(x.implemented, x.applicable)]));
  Object.assign(movement.fieldConfig.defaults, { unit: 'percent', max: 100 });
  categoryColors(movement, 'Checkpoint', valueColors(Object.fromEntries(s3.checkpoints.map((x, index) => [
    x.source + ' · ' + localDate(x.at), index === 0 ? COLORS.violet : COLORS.blue,
  ]))));
  const protectionGroups = new Map([
    ['Segurança e prevenção', ['CT-01', 'CT-02', 'CT-03', 'CT-04']], ['Minimização', ['CT-06']],
    ['Monitoramento e evidência', ['CT-05', 'CT-07', 'CT-08']], ['Recuperação e prevenção', ['CT-09', 'CT-10']],
  ].flatMap(([group, ids]) => ids.map(id => [id, group])));
  const controlColors = { Implementado: COLORS.green, Pendente: COLORS.yellow, Parcial: COLORS.orange, Crítico: COLORS.red, Ausente: COLORS.red };
  const registry = snapshot(401, 'Controles técnicos de proteção de dados', ['ID', 'Objetivo técnico', 'Controle', 'Status', 'Responsável', 'Critério', 'Evidências', 'Estilo do status'],
    controls.map(x => {
      const color = controlColors[x.status] ?? COLORS.secondary;
      const badge = { color, fontWeight: 600 };
      return [x.id, protectionGroups.get(x.id), x.name, x.status, x.owner, x.criterion, sourceIds(x.technical_evidence), JSON.stringify(badge)];
    }), { ID: 72, 'Objetivo técnico': 165, Controle: 220, Status: 115, Responsável: 140, Critério: 300 });
  field(registry, 'Estilo do status', { 'custom.hidden': true });
  field(registry, 'Status', { 'custom.styleField': 'Estilo do status' });
  const retention = controls.filter(x => ['CT-06', 'CT-07', 'CT-08'].includes(x.id));
  const evidence = snapshot(606, 'Minimização, retenção e preservação', ['ID', 'Controle e configuração', 'Situação', 'Evidência'],
    retention.map(x => [x.id, x.id === 'CT-07' ? x.name + ' · Loki 168 h · Docker 10 MB × 3' : x.name, x.status, sourceIds(x.technical_evidence)]), { ID: 66, 'Controle e configuração': 240, Situação: 110 });
  statusField(evidence, 'Situação', controlColors);
  const gapGauge = indicator(602, 'Gaps críticos', 'Controles incompletos', c.critical_gaps, 'short', 'gauge');
  gapGauge.fieldConfig.defaults.max = controls.length;
  stateColors(gapGauge, [[null, COLORS.green], [1, COLORS.red]]);
  const panels = [
    historical(indicator(601, 'Aderência interna', c.implemented + '/' + c.applicable + ' controles', pct(c.implemented, c.applicable), 'percent', 'gauge'),
      'counts.implemented / counts.applicable × 100', c.applicable, 'Priorizar controles parciais e pendentes', '100%'),
    jump(historical(gapGauge, 'counts.critical_gaps · ' + gaps.map(x => x.id).join(', '), controls.length, 'Tratar os controles incompletos com risco alto/crítico', 'zero gaps'), 'executive', 15, 'Consultar gaps prioritários'),
    historical(indicator(603, 'Controles de acesso', implemented + '/' + access.length + ' controles', pct(implemented, access.length), 'percent', 'gauge'),
      'controls[CT-01 a CT-04] · implementados / aplicáveis × 100', access.length, 'Verificar os critérios dos controles de acesso'),
    historical(movement, 'checkpoints[].implemented / applicable × 100 e source', s3.checkpoints.length, 'Comparar somente os checkpoints preservados', '100% de implementação'),
    historical(indicator(605, 'Ações P1 concluídas', finished.length + '/' + p1.length + ' ações', pct(finished.length, p1.length), 'percent', 'gauge'),
      'actions[priority=P1] · concluídas com completion_evidence / total P1 × 100', p1.length, 'Inspecionar evidências de conclusão e decisões pendentes'),
    historical(evidence, 'controls[CT-06, CT-07, CT-08].technical_evidence · logging/loki.yml e infra/compose.yaml', retention.length,
      'Conferir retenção configurada de 168 h e rotação Docker de 10 MB × 3. A observação efetiva depende das evidências'),
    historical(registry, 'controls[].criterion, status, technical_evidence, owner', controls.length, 'Verificar critérios internos por objetivo técnico. Agrupamento proposto, sem avaliação jurídica'),
    historical(detail('Plano de ação · execução e conclusão', 403), 'actions[].priority, owner, deadline_days, status, completion_evidence', s3.actions.length, 'Verificar cada conclusão e manter prazos relativos à aprovação'),
  ];
  const entities = [...controls, ...s3.actions, ...s3.risks, ...s2.vulnerabilities, ...s2.incidents, ...s3.incidents, ...s2.indicators, ...s3.indicators];
  const rows = entities.flatMap(x => (x.technical_evidence ?? []).map(e => [x.id ?? x.name, e.source, sourceMap.get(e.source)?.path ?? sourceMap.get(e.source)?.origin, e.locator ?? e.pointer,
  typeof e.observation === 'object' ? JSON.stringify(e.observation) : e.observation]));
  const support = snapshot(423, 'Sustentação técnica · fontes e observações', ['Registro', 'Fonte', 'Arquivo preservado', 'Localizador', 'Observação'], rows,
    { Registro: 175, Fonte: 105, 'Arquivo preservado': 300, Localizador: 250, Observação: 450 });
  field(support, 'Registro', { 'custom.filterable': true }); support.gridPos.h = 20;
  documentPanel(support, 'analysis/sprint{2,3}/analysis.json · sources e technical_evidence',
    'S2 ' + localDate(s2.experiment.start) + ' e S3 ' + localDate(s3.assessed_at) + ' · n=' + rows.length + ' referências', governanca, 'Localizar a observação pelo ID do registro');
  return { panels, details: [support, historical(detail('Indicadores Sprint 3 · cálculo e decisão', 404), 'indicators[]', s3.indicators.length, 'Consultar a fórmula e a decisão de cada indicador')] };
}

export function buildDashboards(s2, s3) {
  const date = localDate(s3.assessed_at);
  const historical = (p, source, n, decision, target) => documentPanel(p, 'analysis/sprint3/analysis.json · ' + source, 'checkpoint de ' + date + ' · n=' + n, governanca, decision, target);
  const originals = sprint3Panels(s3).panels;
  function detail(title, id) {
    const p = structuredClone(originals.find(p => p.title === title)); p.id = id;
    return p;
  }
  const priorityRisks = new Set(s3.risks.filter(r => ['Alto', 'Crítico'].includes(r.residual.level)).map(r => r.id));
  const gaps = s3.controls.filter(x => ['Pendente', 'Parcial'].includes(x.status)).map(x => ({ ...x, priorityRisks: x.risks.filter(id => priorityRisks.has(id)) })).filter(x => x.priorityRisks.length);
  const infrastructure = infrastructurePanels(s2), security = securityPanels(s2, s3, detail), risks = riskPanels(s2, s3, historical, detail);
  const governance = governancePanels(s2, s3, historical, detail, gaps);
  const history = sprint2Panels(s2).panels.filter(p => p.type !== 'row').map(p => {
    p.id = p.title === 'Indicadores e decisão associada' ? 1500 : 1000 + p.id;
    p.title = 'Histórico Sprint 2 · ' + p.title;
    return documentPanel(p, 'analysis/sprint2/analysis.json · registros e catálogo preservados',
      'baseline ' + localDate(s2.baseline.start) + ' e experimento ' + localDate(s2.experiment.start), operacao, 'Consultar os IDs de origem e a interpretação do indicador');
  });
  const result = {
    executive: assemble('executive', executivePanels(s2, s3, historical, gaps), [], date),
    infrastructure: assemble('infrastructure', infrastructure.panels, [[429, 'Detalhes de coleta, rede e operação', infrastructure.details]], date),
    technical: assemble('technical', security.panels, [[419, 'Investigação e comparação dos ensaios', security.details]], date),
    risks: assemble('risks', risks.panels, [[400, 'Achados históricos e situação atual', risks.details]], date),
    governance: assemble('governance', governance.panels, [[409, 'Fontes e indicadores da Sprint 3', governance.details], [999, 'Catálogo e histórico da Sprint 2', history]], date),
  };
  for (const def of Object.values(result)) {
    for (const p of def.panels.flatMap(p => p.panels ?? [p])) {
      if (p.type === 'table') styleTable(p);
      if (p.type === 'text' || p.id === IDS.evidence) continue;
      const url = dashboardLink(DASHBOARDS.governance.uid, IDS.evidence);
      p.links = [...(p.links ?? []).filter(link => link.url !== url), { title: 'Consultar fontes e localizadores', url, targetBlank: false }];
    }
  }
  return result;
}
