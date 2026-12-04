import { iniciarAtendimento } from '/assets/atendimento.js';
const byId = id => document.getElementById(id);
const url = new URL(location.href);
let run = url.searchParams.get('rodada');
if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(run ?? '')) {
  run = crypto.randomUUID();
  url.searchParams.set('rodada', run);
}
history.replaceState({ view: 'login' }, '', url);

byId('second').href = url.href;
const grafana = new URL('/d/cypark-secops', url);
grafana.port = '3001';
grafana.search = new URLSearchParams({ 'var-rodada': run, from: 'now-10m', to: 'now', kiosk: 'true', viewPanel: 'panel-114', refresh: '5s' });
byId('grafana').href = grafana.href;

iniciarAtendimento(run, 'x-clinica-rodada');
