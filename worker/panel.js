import { DurableObject } from 'cloudflare:workers';

const day = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Sao_Paulo', year:'numeric', month:'2-digit', day:'2-digit'});
const headers = {'Cache-Control':'private, no-store'};

export class PanelCounter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS visits (id TEXT PRIMARY KEY, at INTEGER NOT NULL)');
  }

  async record(messageId, now) {
    this.sql.exec('INSERT OR IGNORE INTO visits VALUES (?, ?)', String(messageId), now);
  }

  async read(now) {
    const date = day.format(now);
    const start = Date.parse(date + 'T00:00:00-03:00');
    const row = this.sql.exec('SELECT COUNT(*) AS total, MAX(at) AS latest FROM visits WHERE at >= ? AND at < ?',
      start, start + 86400000).one();
    return {date, total: row.total, latest: row.latest === null ? null : new Date(row.latest).toISOString()};
  }
}

export async function readPanel(request, env) {
  if (request.method !== 'GET') return new Response(null, {status:405, headers:{...headers, Allow:'GET'}});
  const supplied = request.headers.get('Authorization') || '';
  if (!env.EPRO_READ_TOKEN || supplied.length > 256) return new Response(null, {status:401, headers});
  const encoder = new TextEncoder();
  const [candidate, expected] = await Promise.all([supplied, 'Bearer ' + env.EPRO_READ_TOKEN]
    .map((token) => crypto.subtle.digest('SHA-256', encoder.encode(token))));
  if (!crypto.subtle.timingSafeEqual(candidate, expected)) return new Response(null, {status:401, headers});
  try {
    return Response.json(await env.EPRO_COUNTER.getByName('portfolio').read(Date.now()), {headers});
  } catch {
    return new Response(null, {status:503, headers});
  }
}
