import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { chromium } from 'playwright';

const output = resolve(process.argv[2] ?? 'evidence/runs/poc', new Date().toISOString().replaceAll(':', '-'));
await mkdir(output, { recursive: true });
const speech = [
  'Vamos acompanhar um atendimento pela tela do profissional e, em seguida, pela tela de quem monitora o serviço. Primeiro eu entro com a conta de demonstração.',
  'Minha sessão abriu. Agora consulto o prontuário fictício. O resumo está disponível, como estaria em um atendimento normal.',
  'A simulação começa agora. Eu mantenho a sessão aberta e peço o mesmo prontuário outra vez. Desta vez, o serviço informa que a consulta está indisponível.',
  'Na segunda janela, uso a mesma conta para iniciar outro atendimento. O acesso também fica indisponível, embora as credenciais continuem válidas.',
  'No Grafana, acompanhe as quatro linhas na ordem dos cliques. Primeiro, o login e a consulta tiveram sucesso. Durante a simulação, a consulta falhou e o novo login também.',
  'Isso mostra o impacto nas duas pontas do atendimento. A pessoa que já estava trabalhando perdeu o acesso ao prontuário, e quem chegou depois não conseguiu entrar.'
];
const audio = [];
const wavDir = await mkdtemp(join(tmpdir(), 'poc-voz-'));
try {
  for (const [i, phrase] of speech.entries()) {
    const wav = join(wavDir, i + '.wav');
    const synth = spawnSync('python3', ['scripts/poc-voz.py', wav], { input: phrase, encoding: 'utf8' });
    if (synth.status !== 0) throw new Error(synth.stderr || 'Falha na síntese da narração');
    audio.push('data:audio/wav;base64,' + (await readFile(wav)).toString('base64'));
  }
} finally {
  await rm(wavDir, { recursive: true, force: true });
}

async function narrate(page, index) {
  await page.evaluate(async source => {
    const voice = new Audio(source);
    const ended = new Promise((resolve, reject) => {
      voice.onended = resolve;
      voice.onerror = () => reject(Error('Falha na reprodução da narração'));
    });
    await voice.play();
    await ended;
  }, audio[index]);
}

async function rehearse(browser, number) {
  const context = await browser.newContext({ viewport: {width: 1440, height: 900}, locale:'pt-BR', timezoneId:'America/Sao_Paulo' });
  try {
    const clinic = await context.newPage();
    await clinic.goto('http://127.0.0.1:3320');
    async function openPresenterLink(linkName) {
      await clinic.locator('#presentation summary').click();
      const [opened] = await Promise.all([
        clinic.waitForEvent('popup'),
        clinic.getByRole('link', { name: linkName }).click(),
      ]);
      return opened;
    }
    const second = await openPresenterLink('Segunda janela de login');
    await second.getByRole('heading', {name:'Acesso profissional'}).waitFor();
    const panel = await openPresenterLink('Abrir Grafana');
    await panel.getByText('Login e consulta ao prontuário', {exact:true}).waitFor();
    const run = new URL(clinic.url()).searchParams.get('rodada');
    const check = await context.request.get('http://127.0.0.1:3320/health/ready');
    assert.equal(check.status(), 200);
    await clinic.bringToFront();
    const marks = {};
    const startedAt = new Date().toISOString();
    const start = performance.now();
    const mark = name => { marks[name] = Number(((performance.now() - start) / 1000).toFixed(3)); };
    async function click(page, button, path, outputSelector, expected, name) {
      const [response] = await Promise.all([
        page.waitForResponse(r => new URL(r.url()).pathname === path && r.request().headers()['x-poc-rodada'] === run),
        page.getByRole('button', {name:button, exact:true}).click(),
      ]);
      assert.equal(response.status(), expected);
      await page.locator(outputSelector + '[data-http="' + expected + '"]').waitFor({state:'attached'});
      mark(name);
    }
    await narrate(clinic, 0);
    await click(clinic, 'Entrar', '/auth/login', '#loginResult', 200, 'login200');
    await clinic.getByRole('heading', {name:'Prontuários', exact:true}).waitFor();
    await narrate(clinic, 1);
    await click(clinic, 'Abrir prontuário', '/prontuarios/1', '#recordResult', 200, 'record200');
    await clinic.getByText('Retorno de rotina agendado.', {exact:true}).waitFor();
    await clinic.screenshot({path:join(output, 'ensaio-' + number + '-antes.png')});
    await clinic.locator('#presentation summary').click();
    await clinic.getByRole('button',{name:'Iniciar simulação de 45 s'}).click();
    await clinic.getByText('Simulação ativa.', {exact:true}).waitFor();
    mark('simulation');
    await click(clinic, 'Atualizar prontuário', '/prontuarios/1', '#recordResult', 503, 'record503');
    await clinic.locator('#recordResult').filter({hasText:/HTTP 503/}).waitFor();
    assert.equal(await clinic.locator('#recordContent').isVisible(), false);
    await narrate(clinic, 2);
    await clinic.screenshot({path:join(output, 'ensaio-' + number + '-consulta.png')});
    await second.bringToFront();
    await click(second, 'Entrar', '/auth/login', '#loginResult', 503, 'login503');
    await second.locator('#loginResult').filter({hasText:/HTTP 503/}).waitFor();
    await narrate(second, 3);
    await second.screenshot({path:join(output, 'ensaio-' + number + '-login.png')});
    await panel.bringToFront();
    mark('grafanaOpened');
    const rows = panel.getByRole('row').filter({hasText:run});
    await rows.nth(3).waitFor({timeout:18000});
    const cells = [];
    for (const row of await rows.all()) {
      const values = await row.locator('td,[role="cell"],[role="gridcell"]').allTextContents();
      cells.push(values);
    }
    assert.deepEqual(cells.map(cols => cols.slice(1,3)), [
      ['Login','200 · Sucesso'], ['Consulta ao prontuário','200 · Sucesso'],
      ['Consulta ao prontuário','503 · Indisponível'], ['Login','503 · Indisponível']
    ]);
    assert.equal(new Set(cells.map(cols => cols[3])).size, 4);
    mark('fourRowsConfirmed');
    await panel.screenshot({path:join(output, 'ensaio-' + number + '-grafana.png')});
    await narrate(panel, 4);
    await narrate(panel, 5);
    mark('finished');
    assert.ok(marks.finished <= 120, 'O ensaio excedeu dois minutos');
    // Untagged recovery requests cannot create extra rows in the presenter's panel.
    await clinic.waitForFunction(() => !document.querySelector('#simulate').disabled, undefined, {timeout:50000});
    const recoveredLogin = await context.request.post('http://127.0.0.1:3320/auth/login',{data:{username:'demo',password:'demonstracao'}});
    assert.equal(recoveredLogin.status(),200);
    const {access_token: token} = await recoveredLogin.json();
    const recoveredRecord = await context.request.get('http://127.0.0.1:3320/prontuarios/1',{headers:{Authorization:'Bearer ' + token}});
    assert.equal(recoveredRecord.status(),200);
    const report = {number, run, startedAt, marks, rows:cells, recovery:{login:200,record:200}, narration:'pt-BR, eSpeak NG, 155 palavras/min, Chromium headless'};
    await writeFile(join(output,'ensaio-' + number + '.json'), JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({number,output,marks,recovery:report.recovery}));
  } finally { await context.close(); }
}
const browser = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
try {
  for (const number of [1,2]) await rehearse(browser, number);
} finally { await browser.close(); }
