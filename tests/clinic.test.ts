import assert from 'node:assert/strict';
import test from 'node:test';
import Fastify from 'fastify';
import { clinicalRequestId, clinicRoutes } from '../apps/api/clinic.js';

test('a rodada agrupa requisições sem permitir que o cliente escolha o identificador do evento', async t => {
  const app = Fastify({ genReqId: clinicalRequestId });
  t.after(() => app.close());
  app.get('/id', async request => request.id);
  const round = 'f08f9190-57e4-4e2d-8c48-e81c0183119a';
  const requestId = async (value: string) =>
    (await app.inject({ url: '/id', headers: { 'x-clinica-rodada': value } })).body;
  const first = await requestId(round);
  assert.equal(first.split('.')[0], round);
  assert.notEqual(first, await requestId(round));
  assert.match(await requestId('rodada inválida'), /^[0-9a-f-]{36}$/);
});

test('a clínica principal serve os ativos da apresentação e pede as credenciais do operador', async t => {
  const app = Fastify();
  t.after(() => app.close());
  await app.register(clinicRoutes);
  const index = await app.inject('/');
  assert.equal(index.statusCode, 200);
  assert.match(index.body, /Acesso profissional/);
  assert.doesNotMatch(index.body, /<input[^>]*\bvalue=/);
  for (const url of ['/assets/atendimento.js', '/assets/clinica.js', '/assets/clinica.css', '/assets/recepcao.webp']) {
    const response = await app.inject(url);
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['x-content-type-options'], 'nosniff');
  }
  assert.equal((await app.inject('/assets/server.ts')).statusCode, 404);
});
