const byId = id => document.getElementById(id);
const url = new URL(location.href);
let run = url.searchParams.get('rodada');
if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(run ?? '')) {
  run = crypto.randomUUID();
  url.searchParams.set('rodada', run);
}
history.replaceState({ view: 'login' }, '', url);

byId('second').href = url.href;
const grafana = new URL('/d/poc-atendimento/atendimento', url);
grafana.port = '3321';
grafana.search = new URLSearchParams({ 'var-rodada': run, from: 'now-10m', to: 'now', kiosk: '1' });
byId('grafana').href = grafana.href;

let token;
function show(view) {
  const onLogin = view === 'login';
  const onRecord = view === 'record';
  byId('login').hidden = !onLogin;
  byId('workspace').hidden = onLogin;
  byId('listing').hidden = view !== 'listing';
  byId('record').hidden = !onRecord;
  byId('listCrumb').hidden = onRecord;
  byId('recordCrumb').hidden = !onRecord;
  byId('backToList').hidden = !onRecord;
  const heading = byId({ login: 'login-title', listing: 'list-title', record: 'record-title' }[view]);
  document.title = heading.textContent + ' · CyPark Clínica';
  heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

window.addEventListener('popstate', event => {
  if (token && event.state?.view === 'record') {
    show('record');
    void readRecord();
    return;
  }
  show(token ? 'listing' : 'login');
});
byId('backToList').addEventListener('click', () => history.back());

function setFeedback(output, message, { status, error = false } = {}) {
  output.textContent = message;
  if (status) output.dataset.http = status;
  else delete output.dataset.http;
  output.toggleAttribute('data-error', error);
}

async function request(output, path, options) {
  setFeedback(output, 'Aguarde…');
  try {
    const response = await fetch(path, {
      ...options, cache: 'no-store', headers: { ...options.headers, 'x-poc-rodada': run }
    });
    if (response.ok) {
      const data = await response.json();
      setFeedback(output, '', { status: response.status });
      return data;
    }
    const reason = response.status === 503 ? 'Serviço temporariamente indisponível. Tente novamente em instantes.'
      : response.status === 401 ? 'Acesso recusado. Verifique suas credenciais.' : 'Não foi possível concluir a solicitação.';
    setFeedback(output, reason + ' (HTTP ' + response.status + ')', { status: response.status, error: true });
  } catch {
    setFeedback(output, 'Falha de comunicação. Tente novamente.', { error: true });
  }
}

byId('access').addEventListener('submit', async event => {
  event.preventDefault();
  const button = byId('access').querySelector('button');
  if (button.disabled) return;
  button.disabled = true;
  const data = await request(byId('loginResult'), '/auth/login', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: byId('user').value, password: byId('password').value })
  });
  button.disabled = false;
  if (data) {
    token = data.access_token;
    history.replaceState({ view: 'listing' }, '');
    show('listing');
  }
});

async function readRecord() {
  if (!token || byId('refreshRecord').disabled) return;
  byId('refreshRecord').disabled = true;
  byId('openRecord').disabled = true;
  byId('recordContent').hidden = true;
  byId('patientName').textContent = '';
  byId('clinicalSummary').textContent = '';
  if (byId('record').hidden) {
    history.pushState({ view: 'record' }, '');
    show('record');
  }
  const data = await request(byId('recordResult'), '/prontuarios/1', { headers: { authorization: 'Bearer ' + token } });
  if (data) {
    byId('patientName').textContent = data.paciente;
    byId('clinicalSummary').textContent = data.resumo;
    byId('recordContent').hidden = false;
  }
  byId('refreshRecord').disabled = false;
  byId('openRecord').disabled = false;
}
byId('openRecord').addEventListener('click', readRecord);
byId('refreshRecord').addEventListener('click', readRecord);

const menu = byId('presentation');
document.addEventListener('click', event => {
  if (!menu.contains(event.target) || event.target.closest('#presentation a')) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
byId('simulate').addEventListener('click', async () => {
  const button = byId('simulate');
  const status = byId('simulation');
  menu.open = false;
  menu.querySelector('summary').focus();
  button.disabled = true;
  try {
    const response = await fetch('/simulacao', { method: 'POST', headers: { 'x-poc-control': '1' } });
    if (!response.ok) throw new Error();
    const { remainingMs } = await response.json();
    status.textContent = 'Simulação ativa.';
    setTimeout(() => {
      button.disabled = false;
      status.textContent = 'Simulação encerrada.';
    }, remainingMs);
  } catch {
    button.disabled = false;
    status.textContent = 'Falha ao iniciar a simulação.';
  }
});
