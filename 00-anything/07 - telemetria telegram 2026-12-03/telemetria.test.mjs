import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../.wrangler/telemetry-test/index.js';

const origin = 'https://portfolio.example.com';
const snapshot = { visibleSeconds: 68, interactions: ['details:2', 'repo:2', 'resume'] };
const originalFetch = globalThis.fetch;
const config = {
  TELEMETRY_ORIGIN: origin,
  TELEGRAM_BOT_TOKEN: '0000000:test',
  TELEGRAM_CHAT_ID: '-1234',
};
let calls;
let env;
const handler = { fetch: (request) => worker.fetch(request, env) };

function request(payload = snapshot, headers = {}) {
  return new Request(origin + '/api/telemetria', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  });
}

beforeEach(() => {
  env = { ...config };
  calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push([url.split('/').at(-1), JSON.parse(options.body)]);
    return Response.json({ ok: true, result: { message_id: 42 } });
  };
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('envia um resumo em texto e edita a mesma mensagem com o comprovante', async () => {
  const first = await handler.fetch(request());
  assert.equal(first.status, 200);
  const { receipt } = await first.json();
  const update = await handler.fetch(request({ ...snapshot, visibleSeconds: 75, receipt }));
  assert.equal(update.status, 200);
  assert.deepEqual(calls.map(([method]) => method), ['sendMessage', 'editMessageText']);
  assert.equal(calls[1][1].message_id, 42);
  assert.equal(calls[1][1].chat_id, '-1234');
  assert.match(calls[1][1].text, /1 min 15 s/);
  assert.match(calls[1][1].text, /Peças Mozi — detalhes, repositório/);
  assert.match(calls[1][1].text, /Currículo/);
  assert.ok(!JSON.stringify(calls).includes(receipt));
});

test('rejeita origem, comprovante, eventos, duração e tamanho inválidos', async () => {
  assert.equal((await handler.fetch(request(snapshot, { origin: 'https://other.example' }))).status, 403);
  for (const payload of [
    { ...snapshot, interactions: ['details:999'] },
    { ...snapshot, interactions: ['details:02'] },
    { ...snapshot, visibleSeconds: -1 },
    { ...snapshot, receipt: '42.0.invalid' },
    { ...snapshot, extra: 'x'.repeat(3000) },
  ]) assert.equal((await handler.fetch(request(payload))).status, 400);
  assert.equal(calls.length, 0);
});

test('fica inativa sem configuração e respeita preferências de privacidade', async () => {
  assert.equal((await handler.fetch(request(snapshot, { 'sec-gpc': '1' }))).status, 204);
  assert.equal((await handler.fetch(request(snapshot, { dnt: '1' }))).status, 204);
  delete env.TELEGRAM_CHAT_ID;
  assert.equal((await handler.fetch(request())).status, 204);
  assert.equal(calls.length, 0);
});

test('trata atualizações idênticas e falhas do Telegram sem expor detalhes', async () => {
  const { receipt } = await (await handler.fetch(request())).json();
  globalThis.fetch = async () => Response.json({
    ok: false, description: 'Bad Request: message is not modified',
  }, { status: 400 });
  assert.equal((await handler.fetch(request({ ...snapshot, receipt }))).status, 200);
  globalThis.fetch = async () => { throw new Error('token privado'); };
  const failure = await handler.fetch(request());
  assert.equal(failure.status, 502);
  assert.equal(await failure.text(), '');
});
