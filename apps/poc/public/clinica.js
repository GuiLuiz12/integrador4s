import { iniciarAtendimento } from '/assets/atendimento.js';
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

iniciarAtendimento(run, 'x-poc-rodada');
const menu = byId('presentation');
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
