import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const verifierModule = new URL('../scripts/verify-dashboard.mjs', import.meta.url).href;
const { expandExpression, dashboardUrl } = await import(verifierModule);
const definition = { templating: { list: [
  { name: 'servico', includeAll: true, allValue: '.*', current: { value: '$__all' } },
  { name: 'evento', includeAll: true, allValue: '.*', current: { value: '$__all' } },
  { name: 'correlacao', current: { value: '.*' } },
  { name: 'instancia', current: { value: '.*' } },
] } };

test('consultas usam o intervalo exato e o filtro escolhido, incluindo Todos', () => {
  const expression = 'sum(rate(metric{service=~"${servico:regex}"}[$__rate_interval])) / $__range_s';
  assert.equal(expandExpression(expression, definition, 1000, 61000), 'sum(rate(metric{service=~".*"}[1m])) / 60');
  assert.equal(expandExpression(expression, definition, 1000, 61000, { servico: 'api' }), 'sum(rate(metric{service=~"api"}[1m])) / 60');
  assert.equal(expandExpression('sum_over_time(metric[$__range])', definition, 1000, 2515), 'sum_over_time(metric[1515ms])');
  assert.throws(() => expandExpression('metric{job="$desconhecido"}', definition, 0, 60000), /não resolvida/);
});

test('correlação e instância mantêm aspas, barras e acentos graves fora da sintaxe LogQL', () => {
  const correlation = 'pedido-"\\-`';
  const expression = '${correlacao:percentencode}|${instancia:percentencode}';
  const expanded = expandExpression(expression, definition, 0, 60000, { evento: 'authentication', correlacao: correlation, instancia: 'instancia-1' });
  assert.equal(expanded, 'pedido-%22%5C-%60|instancia-1');
  assert.equal(expandExpression('${correlacao:percentencode}', definition, 0, 60000), '.%2A');
});

test('drill-down conserva período, kiosk e correlação codificada na URL', () => {
  const link = new URL(dashboardUrl('cypark-secops', 1000, 61000, { kiosk: true, panelId: 420, variables: { correlacao: 'req?&=1' } }), 'http://localhost:3001');
  assert.equal(link.pathname, '/d/cypark-secops');
  assert.equal(link.searchParams.get('from'), '1000');
  assert.equal(link.searchParams.get('to'), '61000');
  assert.equal(link.searchParams.get('kiosk'), 'true');
  assert.equal(link.searchParams.get('viewPanel'), 'panel-420');
  assert.equal(link.searchParams.get('var-correlacao'), 'req?&=1');
});

test('as cinco visões são determinísticas e preservam os dados dos cenários', async () => {
  const modelModule = new URL('../scripts/dashboard-model.mjs', import.meta.url).href;
  const { buildDashboards, DASHBOARDS } = await import(modelModule);
  const sprint2 = JSON.parse(readFileSync(new URL('../analysis/sprint2/analysis.json', import.meta.url), 'utf8'));
  const sprint3 = JSON.parse(readFileSync(new URL('../analysis/sprint3/analysis.json', import.meta.url), 'utf8'));
  const originals = JSON.stringify([sprint2, sprint3]);
  const dashboards = buildDashboards(sprint2, sprint3);
  assert.deepEqual(dashboards, buildDashboards(sprint2, sprint3));
  assert.equal(JSON.stringify([sprint2, sprint3]), originals, 'A apresentação não altera análises preservadas');
  assert.equal(Object.keys(dashboards).length, 5);
  for (const [key, definition] of Object.entries(dashboards) as [string, any][]) {
    const contract = DASHBOARDS[key];
    assert.equal(contract.blocks.length, key === 'risks' ? 9 : 8);
    assert.deepEqual(definition, JSON.parse(readFileSync(new URL('../dashboards/' + contract.file, import.meta.url), 'utf8')));
    assert.equal(definition.links.length, 4);
    const ids = definition.panels.flatMap((p: any) => [p.id, ...(p.panels ?? []).map((child: any) => child.id)]);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(definition.panels.filter((p: any) => !['text', 'row'].includes(p.type)).length, ['risks', 'infrastructure'].includes(key) ? 9 : 8);
    const occupied = new Set<string>();
    for (const p of definition.panels) {
      const { x, y, h, w } = p.gridPos;
      assert.ok(x >= 0 && x + w <= 24 && w > 0 && h > 0);
      for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) {
        const cell = row + ':' + col;
        assert.ok(!occupied.has(cell), 'Sobreposição em ' + definition.uid + ' ' + cell);
        occupied.add(cell);
      }
    }
    const visible = definition.panels.filter((p: any) => !['row', 'text'].includes(p.type));
    assert.deepEqual(visible.map((p: any) => p.id).sort(), contract.blocks.flatMap((b: any) => b.panelIds).sort());
    for (const p of visible) {
      for (const term of ['Fonte:', 'Recorte:', 'Responsável:', 'Decisão:', 'Meta/limiar:']) assert.ok(p.description.includes(term), p.title);
    }
  }
  const response = dashboards.technical.panels.find((p: any) => p.id === 2);
  assert.match(response.targets[0].csvContent, /Continuidade \(1\)/);
  assert.match(response.targets[0].csvContent, /Login \(2\)/);
  const panels = dashboards.infrastructure.panels.flatMap((p: any) => p.panels ?? [p]);
  const continuity = panels.find((p: any) => p.id === 5);
  const loginFailure = continuity.targets.find((target: any) => target.legendFormat === 'Login 503');
  assert.match(loginFailure.expr, /route="\/auth\/login"/);
  assert.doesNotMatch(loginFailure.expr, /traffic=/);
  assert.match(panels.find((p: any) => p.id === 101).title, /bem-sucedidas/);
  const value = (view: any, id: number) => view.panels.find((p: any) => p.id === id).targets[0].csvContent.split('\n').at(-1);
  assert.equal(value(dashboards.governance, 605), '"25"');
  assert.equal(value(dashboards.governance, 603), '"50"');
  assert.equal(value(dashboards.risks, 503), '"80"');
  const groups = (data: any) => data.executive.panels.find((p: any) => p.id === 15).targets[0].csvContent;
  assert.match(groups(dashboards), /"50","100","100","0"$/);
  const noRecovery = buildDashboards(sprint2, { ...sprint3, controls: sprint3.controls.map((c: any) =>
    ['CT-09', 'CT-10'].includes(c.id) ? { ...c, applicable: false } : c) });
  assert.match(groups(noRecovery), /"50","100","100",$/, 'Dimensão sem controles aplicáveis não equivale a zero por cento');
  const treatment = dashboards.risks.panels.find((p: any) => p.id === 505);
  assert.match(treatment.targets[0].csvContent, /"5","0"$/);
  const empty = buildDashboards(sprint2, { ...sprint3, actions: sprint3.actions.filter((a: any) => a.priority !== 'P1') });
  assert.equal(value(empty.governance, 605), '', 'Ausência de ações P1 não deve produzir zero por cento');
});

test('a apresentação mantém unidades comparáveis, ordenação e semântica de alerta', () => {
  const readDashboard = (name: string) => JSON.parse(readFileSync(new URL('../dashboards/' + name + '.json', import.meta.url), 'utf8'));
  const infra = readDashboard('infraestrutura');
  const panel = (dashboard: any, id: number) => dashboard.panels.find((p: any) => p.id === id);
  const volume = panel(infra, 103), errors = panel(infra, 102);
  assert.equal(volume.targets.length, 1);
  assert.equal(errors.fieldConfig.defaults.unit, 'reqps');
  assert.equal(errors.targets.length, 2);
  for (const t of errors.targets) assert.doesNotMatch(t.expr, /100 \*/);
  assert.deepEqual(volume.options.legend.calcs, ['mean', 'lastNotNull']);
  for (const id of [430, 431]) {
    const ranking = panel(infra, id);
    assert.equal(ranking.options.orientation, 'horizontal');
    assert.match(ranking.targets[0].expr, /sort_desc\(topk\(8,/);
    assert.equal(ranking.targets[0].instant, true);
    assert.equal(ranking.targets[0].range, false);
    assert.match(ranking.targets[0].expr, /\$\{servico:regex\}/);
  }
  const executive = readDashboard('saude');
  for (const id of [11, 12]) {
    const gauge = panel(executive, id);
    assert.equal(gauge.type, 'bargauge');
    assert.equal(gauge.fieldConfig.defaults.color.fixedColor, id === 12 ? '#A59AFF' : '#5B8CFF');
    assert.equal(gauge.options.showThresholdMarkers, false);
  }
  const failures = panel(readDashboard('secops'), 3);
  assert.match(failures.targets[0].expr, /ALERTS\{alertname="FalhasDeLoginRepetidas",alertstate="firing"\}/);
});

test('Navy mantém os números de risco, a cronologia e o estado de coleta independentes', () => {
  const read = (name: string) => JSON.parse(readFileSync(new URL('../dashboards/' + name + '.json', import.meta.url), 'utf8'));
  const panels = (name: string) => read(name).panels.flatMap((p: any) => p.panels ?? [p]);
  const risks = panels('riscos'), executive = panels('saude'), sec = panels('secops');
  const n = JSON.parse(readFileSync(new URL('../analysis/sprint3/analysis.json', import.meta.url), 'utf8')).risks.length;
  for (const panel of [...risks, ...executive].filter(p => [4, 501, 502].includes(p.id))) {
    assert.equal(panel.fieldConfig.defaults.unit, 'suffix: de ' + n);
    assert.equal(panel.options.textMode, 'value');
  }
  const timeline = sec.find((p: any) => p.id === 110);
  assert.equal(timeline.targets.filter((t: any) => t.range).length, 1);
  assert.match(timeline.targets[1].expr, /^absent_over_time\(ALERTS.*\) \* NaN$/);
  assert.match(timeline.targets[0].expr, /^ALERTS/);
  assert.match(sec.find((p: any) => p.id === 119).targets[0].expr, /up\{job="prometheus"/);
  assert.equal(sec.find((p: any) => p.id === 425).gridPos.w, 24);
  for (const p of ['saude', 'secops', 'governanca', 'infraestrutura', 'riscos'].flatMap(panels).filter(p => p.type === 'table')) {
    assert.equal(p.options.cellHeight, 'md');
    assert.equal(p.options.showHeader, true);
    assert.equal(p.fieldConfig.defaults.custom.wrapText, false);
  }
});
