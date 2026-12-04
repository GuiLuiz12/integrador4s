import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { buildApp } from '../api/app.js';
import { hashPassword } from '../shared/password.js';

const windowMs = 45_000;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const professional = { id: 1, kind: 'clinical' as const, username: 'demo', password_hash: await hashPassword('demonstracao') };
const record = { id: 1, paciente: 'Paciente fictício 01', resumo: 'Retorno de rotina agendado.' };
let unavailableUntil = 0;

function checkRepository() {
  if (performance.now() < unavailableUntil) throw new Error('Repositório de demonstração indisponível');
}

const app = await buildApp({
  jwtSecret: randomUUID(), logger: { file: '/tmp/clinica-poc.jsonl' },
  genReqId(request) {
    const run = request.headers['x-poc-rodada'];
    return typeof run === 'string' && uuid.test(run) ? run + '.' + randomUUID() : randomUUID();
  },
  repository: {
    async professional(username) {
      checkRepository();
      return username === professional.username ? professional : undefined;
    },
    async record(id) {
      checkRepository();
      return id === record.id ? record : undefined;
    },
    async ping() { checkRepository(); },
    async close() {},
  },
  extensions: async routes => {
    routes.get('/', async (_, reply) => reply.type('text/html').header('Cache-Control', 'no-store')
      .send(await readFile('apps/poc/index.html', 'utf8')));
    const assets = { 'clinica.css': 'text/css', 'clinica.js': 'text/javascript', 'recepcao.webp': 'image/webp', 'atendimento.js': 'text/javascript' };
    for (const [name, type] of Object.entries(assets)) {
      routes.get('/assets/' + name, async (_, reply) => reply.type(type)
        .send(await readFile((name === 'clinica.js' ? 'apps/poc/public/' : 'apps/clinic/public/') + name)));
    }
    routes.post('/simulacao', async (request, reply) => {
      // Browser sessions control only this isolated, synthetic repository.
      if (request.headers.origin !== 'http://' + request.headers.host || request.headers['x-poc-control'] !== '1') {
        return reply.code(403).send();
      }
      const now = performance.now();
      if (now >= unavailableUntil) unavailableUntil = now + windowMs;
      return { remainingMs: Math.ceil(unavailableUntil - now) };
    });
  }
});
await app.listen({ host: '0.0.0.0', port: 3000 });
