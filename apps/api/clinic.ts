import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import type { FastifyPluginAsync } from 'fastify';

const roundId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export function clinicalRequestId(request: IncomingMessage): string {
  const round = request.headers['x-clinica-rodada'];
  const id = randomUUID();
  return typeof round === 'string' && roundId.test(round) ? round + '.' + id : id;
}

export const clinicRoutes: FastifyPluginAsync = async app => {
  const files = [
    ['/', 'index.html', 'text/html; charset=utf-8'],
    ['/assets/clinica.css', 'public/clinica.css', 'text/css'],
    ['/assets/clinica.js', 'public/clinica.js', 'text/javascript'],
    ['/assets/atendimento.js', 'public/atendimento.js', 'text/javascript'],
    ['/assets/recepcao.webp', 'public/recepcao.webp', 'image/webp'],
  ] as const;
  for (const [url, file, type] of files) {
    const content = await readFile('apps/clinic/' + file);
    app.get(url, { schema: { hide: true } }, async (_, reply) =>
      reply.type(type).header('Cache-Control', 'no-store').header('X-Content-Type-Options', 'nosniff').send(content));
  }
};
