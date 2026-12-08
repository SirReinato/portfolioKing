import { backupPanel, readPanel } from './panel.js';
export { PanelCounter } from './panel.js';

import projects from '../src/data/projects.json';
import {
  maxVisibleSeconds, minVisitSeconds, projectActions, visitActions,
} from '../src/telemetry/events.js';

const allowedInteractions = new Set([
  ...Object.keys(visitActions),
  ...projects.flatMap(({ id }) => Object.keys(projectActions).map((action) => `${action}:${id}`)),
]);
const maxBodyBytes = 2048;
const visitLifetime = 24 * 60 * 60 * 1000;
const encoder = new TextEncoder();
const brazilianDate = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

function receiptKey(token) {
  return crypto.subtle.importKey('raw', encoder.encode(token), {
    name: 'HMAC',
    hash: 'SHA-256',
  }, false, ['sign', 'verify']);
}

function receiptBytes(value, config) {
  return encoder.encode(JSON.stringify(['portfolioKing/telemetria', config.origin, config.chatId, value]));
}

async function signReceipt(value, config) {
  const key = await receiptKey(config.token);
  const signature = await crypto.subtle.sign('HMAC', key, receiptBytes(value, config));
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

async function readReceipt(receipt, config, now) {
  const match = /^(\d{1,15})\.(\d{13})\.([\w-]{43})$/.exec(receipt);
  if (!match) return null;

  const [, messageId, createdAt, provided] = match;
  const issuedAt = Number(createdAt);
  if (issuedAt > now || now - issuedAt >= visitLifetime) return null;

  const decoded = atob(provided.replaceAll('-', '+').replaceAll('_', '/'));
  const signature = Uint8Array.from(decoded, (character) => character.charCodeAt(0));
  const key = await receiptKey(config.token);
  const valid = await crypto.subtle.verify(
    'HMAC', key, signature, receiptBytes(`${messageId}.${createdAt}`, config),
  );
  if (!valid) return null;

  return { messageId: Number(messageId), issuedAt };
}

function describeVisit({ visibleSeconds, interactions }) {
  const events = new Set(interactions);
  const minutes = Math.floor(visibleSeconds / 60);
  const seconds = visibleSeconds % 60;
  const projectLines = projects.flatMap(({ id, nome }) => {
    const actions = Object.entries(projectActions)
      .filter(([action]) => events.has(`${action}:${id}`))
      .map(([, label]) => label);
    return actions.length ? [{name: nome, actions}] : [];
  });
  const otherLines = Object.entries(visitActions)
    .filter(([action]) => events.has(action))
    .map(([, label]) => label);
  return {visibleSeconds, minutes, seconds, projects: projectLines, otherClicks: otherLines};
}

function formatSummary({minutes, seconds, projects: projectLines, otherClicks: otherLines}, issuedAt) {

  return [
    '📊 Visita ao portfólio',
    `Registro em ${brazilianDate.format(issuedAt)} (Brasília)`,
    `Tempo com a página visível: ${minutes} min ${seconds} s`,
    ...(projectLines.length ? ['', 'Projetos', ...projectLines.map(({name, actions}) => `• ${name} — ${actions.join(', ')}`)] : []),
    ...(otherLines.length ? ['', 'Outros cliques', ...otherLines.map((label) => `• ${label}`)] : []),
  ].join('\n');
}

async function readSnapshot(request) {
  if (!request.body) return null;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let input = '';
  let bytes = 0;
  try {
    for await (const chunk of request.body) {
      bytes += chunk.length;
      if (bytes > maxBodyBytes) return null;
      input += decoder.decode(chunk, { stream: true });
    }
    const data = JSON.parse(input + decoder.decode());
    if (!data || !Array.isArray(data.interactions)) return null;
    const { visibleSeconds, interactions, receipt } = data;
    if (!Number.isInteger(visibleSeconds) || visibleSeconds < 0 || visibleSeconds > maxVisibleSeconds) {
      return null;
    }
    if (interactions.length > allowedInteractions.size ||
        !interactions.every((event) => allowedInteractions.has(event))) return null;
    if (receipt !== undefined && (typeof receipt !== 'string' || receipt.length > 75)) return null;
    return { visibleSeconds, interactions, receipt };
  } catch {
    return null;
  }
}

function empty(status, headers) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if (path === '/api/epro/backup') return backupPanel(request, env);
    if (path === '/api/epro/acessos') return readPanel(request, env);
    if (path !== '/api/telemetria') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return empty(405, { Allow: 'POST' });

    const config = {
      origin: env.TELEMETRY_ORIGIN,
      token: env.TELEGRAM_BOT_TOKEN,
      chatId: env.TELEGRAM_CHAT_ID,
    };
    if (!config.origin || !config.token || !config.chatId) return empty(204);
    if (request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1') return empty(204);
    if (request.headers.get('origin') !== config.origin) return empty(403);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return empty(415);

    const clientIp = request.headers.get('CF-Connecting-IP');
    if (clientIp) {
      const { success } = await env.TELEMETRY_RATE_LIMITER.limit({ key: clientIp });
      if (!success) return empty(429, { 'Retry-After': '60' });
    }

    const snapshot = await readSnapshot(request);
    if (!snapshot) return empty(400);
    const now = Date.now();
    const registration = snapshot.receipt === undefined
      ? null
      : await readReceipt(snapshot.receipt, config, now);
    if (snapshot.receipt !== undefined && !registration) return empty(400);
    if (!registration && snapshot.visibleSeconds < minVisitSeconds && !snapshot.interactions.length) {
      return empty(400);
    }

    const method = registration ? 'editMessageText' : 'sendMessage';
    const details = describeVisit(snapshot);
    const payload = {
      chat_id: config.chatId,
      text: formatSummary(details, registration?.issuedAt ?? now),
      ...(registration && { message_id: registration.messageId }),
    };

    try {
      const response = await fetch(`https://api.telegram.org/bot${config.token}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000),
      });
      const result = await response.json();
      const unchanged = registration && response.status === 400 &&
        result.description?.startsWith('Bad Request: message is not modified');
      if (!unchanged && (!response.ok || !result.ok)) return empty(502);
      const messageId = registration?.messageId ?? result.result?.message_id;
      if (!Number.isSafeInteger(messageId) || messageId <= 0) return empty(502);
      if (env.EPRO_COUNTER) {
        ctx.waitUntil(env.EPRO_COUNTER.getByName('portfolio').record(messageId, registration?.issuedAt ?? now, now, details)
          .catch(() => console.error('Portfolio visit counter write failed')));
      }
      if (registration) return empty(200);
      const value = `${messageId}.${now}`;
      return Response.json({ receipt: `${value}.${await signReceipt(value, config)}` }, {
        headers: { 'Cache-Control': 'no-store' },
      });
    } catch {
      return empty(502);
    }
  },
};
