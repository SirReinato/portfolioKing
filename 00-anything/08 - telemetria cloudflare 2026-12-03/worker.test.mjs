import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../../.wrangler/telemetry-test/index.js';

const origin = 'https://francalabs.dev';
const env = {
  TELEMETRY_ORIGIN: origin,
  TELEGRAM_BOT_TOKEN: '0000000:test',
  TELEGRAM_CHAT_ID: '-1234',
  ASSETS: { fetch: () => new Response('site') },
};

test('encaminha o site aos assets e reserva a rota para POST', async () => {
  const home = await worker.fetch(new Request(origin), env);
  assert.equal(await home.text(), 'site');
  const api = await worker.fetch(new Request(origin + '/api/telemetria'), env);
  assert.equal(api.status, 405);
  assert.equal(api.headers.get('Allow'), 'POST');
});

test('limita a rota antes de chamar o Telegram', async () => {
  const request = new Request(origin + '/api/telemetria', {
    method: 'POST',
    headers: { origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.10' },
    body: JSON.stringify({ visibleSeconds: 12, interactions: ['details:2'] }),
  });
  const response = await worker.fetch(request, {
    ...env,
    TELEMETRY_RATE_LIMITER: {
      limit: ({ key }) => {
        assert.equal(key, '192.0.2.10');
        return { success: false };
      },
    },
  });
  assert.equal(response.status, 429);
});
