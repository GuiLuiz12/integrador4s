// The operator controls maintenance in a second terminal. This verifier only observes it.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const clinic = 'http://localhost:3000';
const grafana = 'http://localhost:3001';
const base = new Date().toISOString().replaceAll(':', '-');
const out = join('evidence/runs', 'atendimento-' + base);
await mkdir(out, { recursive: true });
const settings = Object.fromEntries(
  (await readFile('.env', 'utf8'))
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
const sql =
  "SELECT json_build_object('id',id,'paciente',paciente,'resumo',resumo) FROM prontuarios WHERE id=1";
const original = JSON.parse(
  execFileSync(
    'docker',
    [
      'compose',
      '--env-file',
      '.env',
      '-f',
      'infra/compose.yaml',
      'exec',
      '-T',
      'postgres',
      'psql',
      '-U',
      'lab_owner',
      '-d',
      'healthlab',
      '-Atqc',
      sql,
    ],
    { encoding: 'utf8' },
  ),
);
const script = [
  'Primeiro entro como profissional e abro um prontuário fictício. A consulta lê o registro do PostgreSQL da clínica.',
  'O banco entrou em manutenção. Atualizo o prontuário da sessão aberta e tento entrar em outra janela com as mesmas credenciais.',
  'No Grafana principal vemos as quatro ações da rodada. Login e consulta tiveram sucesso antes da interrupção. Durante a manutenção as duas operações ficaram indisponíveis.',
];
const scratch = await mkdtemp(join(tmpdir(), 'atendimento-voz-'));
const audio = [];
try {
  for (const [i, line] of script.entries()) {
    const wav = join(scratch, i + '.wav');
    execFileSync('python3', ['scripts/poc-voz.py', wav], { input: line });
    audio.push('data:audio/wav;base64,' + (await readFile(wav)).toString('base64'));
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({
  locale: 'pt-BR',
  timezoneId: 'America/Sao_Paulo',
  viewport: { width: 1440, height: 900 },
});
const report = { result: 'running', started_at: new Date().toISOString(), steps: [], out };
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(check, limit, message) {
  const end = Date.now() + limit;
  while (Date.now() < end) {
    const value = await check();
    if (value) return value;
    await delay(500);
  }
  throw Error(message);
}
async function narrate(page, index) {
  await page.evaluate(async (src) => {
    const voice = new Audio(src);
    const done = new Promise((resolve, reject) => {
      voice.onended = resolve;
      voice.onerror = () => reject(Error('Áudio indisponível'));
    });
    await voice.play();
    await done;
  }, audio[index]);
}
async function popup(page, id) {
  await page.locator('#presentation summary').click();
  const [win] = await Promise.all([page.waitForEvent('popup'), page.locator(id).click()]);
  return win;
}
async function click(page, button, path, status) {
  const [res] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname === path),
    page.locator(button).click(),
  ]);
  assert.equal(res.status(), status);
  assert.equal(res.request().headers()['x-clinica-rodada'], report.round);
  const output = path === '/auth/login' ? '#loginResult' : '#recordResult';
  await page.locator(output + '[data-http="' + status + '"]').waitFor({ state: 'attached' });
  if (status === 503) assert.match(await page.locator(output).innerText(), /indisponível/i);
  report.steps.push({
    event: path === '/auth/login' ? 'authentication' : 'record_access',
    status,
    at: new Date().toISOString(),
  });
  if (path === '/prontuarios/1' && status === 200) {
    const row = await res.json();
    assert.ok(
      row.id === original.id && row.paciente === original.paciente && row.resumo === original.resumo,
      'Conteúdo divergente do PostgreSQL',
    );
    await page.locator('#recordContent').waitFor();
    assert.ok(
      (await page.locator('#clinicalSummary').innerText()) === original.resumo,
      'Resumo exibido diverge do banco',
    );
  }
}
async function prom(expr) {
  const res = await ctx.request.get(grafana + '/api/datasources/proxy/uid/prometheus/api/v1/query', {
    params: { query: expr },
  });
  assert.ok(res.ok());
  return (await res.json()).data.result;
}
async function simulatorCounter(results) {
  const rows = await prom('sum(lab_load_attempts_total{job="lab",result=~"' + results + '"})');
  assert.equal(rows.length, 1, 'Contador do simulador ausente');
  return Number(rows[0].value[1]);
}
try {
  const login = await ctx.request.post(grafana + '/login', {
    data: { user: 'admin', password: settings.GRAFANA_PASSWORD },
  });
  assert.equal(login.status(), 200);
  const first = await ctx.newPage();
  await first.goto(clinic);
  const second = await popup(first, '#second');
  const panel = await popup(first, '#grafana');
  report.round = new URL(first.url()).searchParams.get('rodada');
  await panel.waitForURL((url) => url.pathname.includes('/d/cypark-secops'));
  assert.equal(new URL(panel.url()).searchParams.get('var-rodada'), report.round);
  const region = panel.getByRole('region', { name: 'Investigação · eventos da API', exact: true });
  await region.waitFor();
  await first.screenshot({ path: join(out, 'clinica-login.png') });
  for (const p of [first, second]) {
    await p.locator('#user').fill('profissional2');
    await p.locator('#password').fill(settings.PROF_2_PASSWORD);
  }
  await first.bringToFront();
  const initialErrors = await simulatorCounter('http_error|transport_or_login_error');
  const begin = Date.now();
  await narrate(first, 0);
  await click(first, '#access button', '/auth/login', 200);
  await first.screenshot({ path: join(out, 'clinica-listagem.png') });
  await click(first, '#openRecord', '/prontuarios/1', 200);
  console.log('PRONTO PARA MANUTENÇÃO. Execute npm run simulate:db-outage -- 45 em outro terminal.');
  await until(
    async () => (await ctx.request.get(clinic + '/health/ready')).status() === 503,
    90000,
    'Manutenção não observada',
  );
  const stopped = Date.now();
  await narrate(first, 1);
  await click(first, '#refreshRecord', '/prontuarios/1', 503);
  assert.equal(await first.locator('#recordContent').isVisible(), false);
  await first.screenshot({ path: join(out, 'consulta-indisponivel.png') });
  await second.bringToFront();
  await click(second, '#access button', '/auth/login', 503);
  await panel.bringToFront();
  async function visibleSteps(count) {
    const text = await region.innerText();
    const rows = [...text.matchAll(/(authentication|record_access) · HTTP (\d{3}) · ([\da-f.-]+)/g)];
    const unique = [...new Map(rows.map((row) => [row[3], row])).values()];
    if (unique.length !== count) return false;
    assert.ok(unique.every((row) => row[3].startsWith(report.round + '.')));
    assert.deepEqual(
      unique.reverse().map((row) => [row[1], Number(row[2])]),
      report.steps.map((s) => [s.event, s.status]),
    );
    return true;
  }
  await until(() => visibleSteps(4), 45000, 'Os quatro eventos não apareceram na rodada');
  report.four_visible_seconds = (Date.now() - begin) / 1000;
  await panel.screenshot({ path: join(out, 'grafana-quatro-cliques.png') });
  await narrate(panel, 2);
  report.presentation_seconds = (Date.now() - begin) / 1000;
  assert.ok(report.presentation_seconds <= 120, 'Roteiro narrado excedeu dois minutos');
  await until(
    async () => (await ctx.request.get(clinic + '/health/ready')).status() === 200,
    100000,
    'Banco não recuperou',
  );
  report.maintenance_observed_seconds = (Date.now() - stopped) / 1000;
  await click(second, '#access button', '/auth/login', 200);
  await click(second, '#openRecord', '/prontuarios/1', 200);
  await until(() => visibleSteps(6), 45000, 'Os dois eventos de recuperação não apareceram');
  await panel.screenshot({ path: join(out, 'grafana-recuperacao.png') });
  const window = Math.ceil((Date.now() - begin) / 1000) + 30;
  for (const [name, expr, expected] of [
    ['probe_indisponivel', 'min_over_time(probe_success{job="probe"}[' + window + 's])', 0],
    ['probe_recuperado', 'probe_success{job="probe"}', 1],
    [
      'respostas_503',
      'sum(increase(clinical_requests_total{status="503",route="/prontuarios/:id",traffic="clinical"}[' +
        window +
        's])) > bool 0',
      1,
    ],
  ])
    await until(
      async () => {
        const rows = await prom(expr);
        if (!rows.length || Number(rows[0].value[1]) !== expected) return false;
        report[name] = true;
        return true;
      },
      45000,
      'Sem evidência Prometheus: ' + name,
    );
  const incidentErrors = await simulatorCounter('http_error|transport_or_login_error');
  assert.ok(incidentErrors > initialErrors, 'Simulador não registrou erro durante a rodada');
  report.simulator_errors_observed = incidentErrors - initialErrors;
  const successesAtRecovery = await simulatorCounter('success');
  await until(
    async () => (await simulatorCounter('success')) > successesAtRecovery,
    45000,
    'Simulador não retomou consultas',
  );
  report.simulator_recovered = true;
  report.database_match = true;
  report.result = 'passed';
  console.log('PASS', out, report.presentation_seconds);
} finally {
  if (report.result !== 'passed') report.result = 'failed';
  await writeFile(join(out, 'resultado.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
