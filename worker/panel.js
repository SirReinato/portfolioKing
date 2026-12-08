import { DurableObject } from 'cloudflare:workers';

const day = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Sao_Paulo', year:'numeric', month:'2-digit', day:'2-digit'});
const headers = {'Cache-Control':'private, no-store'};

export class PanelCounter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS visits (id TEXT PRIMARY KEY, at INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS visit_details (id TEXT PRIMARY KEY, updated INTEGER NOT NULL, payload TEXT NOT NULL)');
  }

  async record(messageId, issuedAt, updatedAt, details) {
    const id = String(messageId);
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('INSERT OR IGNORE INTO visits VALUES (?, ?)', id, issuedAt);
      this.sql.exec(
        'INSERT INTO visit_details VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET updated = excluded.updated, payload = excluded.payload WHERE excluded.updated >= visit_details.updated',
        id, updatedAt, JSON.stringify(details),
      );
    });
  }

  async saveBackup(savedAt) {
    await this.ctx.storage.transaction(async (tx) => {
      const current = await tx.get('backupSavedAt');
      if (!current || savedAt > current) await tx.put('backupSavedAt', savedAt);
    });
  }

  async readBackup() {
    return (await this.ctx.storage.get('backupSavedAt')) ?? null;
  }

  async read(now) {
    const date = day.format(now);
    const start = Date.parse(date + 'T00:00:00-03:00');
    const row = this.sql.exec('SELECT COUNT(*) AS total, MAX(at) AS latest FROM visits WHERE at >= ? AND at < ?',
      start, start + 86400000).one();
    const saved = this.sql.exec(
      'SELECT d.payload FROM visits v LEFT JOIN visit_details d ON v.id = d.id WHERE v.at >= ? AND v.at < ? ORDER BY v.at DESC, v.id DESC LIMIT 1',
      start, start + 86400000,
    ).toArray()[0];
    return {date, total: row.total, latest: row.latest === null ? null : new Date(row.latest).toISOString(),
      details: saved?.payload ? JSON.parse(saved.payload) : null};
  }
}

export async function readPanel(request, env) {
  if (request.method !== 'GET') return new Response(null, {status:405, headers:{...headers, Allow:'GET'}});
  if (!await authorized(request, env.EPRO_READ_TOKEN)) return new Response(null, {status:401, headers});
  try {
    return Response.json(await env.EPRO_COUNTER.getByName('portfolio').read(Date.now()), {headers});
  } catch {
    return new Response(null, {status:503, headers});
  }
}

async function authorized(request, token) {
  const supplied = request.headers.get('Authorization') || '';
  if (!token || supplied.length > 256) return false;
  const encoder = new TextEncoder();
  const [candidate, expected] = await Promise.all([supplied, 'Bearer ' + token]
    .map((token) => crypto.subtle.digest('SHA-256', encoder.encode(token))));
  return crypto.subtle.timingSafeEqual(candidate, expected);
}

export async function backupPanel(request, env) {
  const writing = request.method === 'POST';
  if (!writing && request.method !== 'GET') {
    return new Response(null, {status:405, headers:{...headers, Allow:'GET, POST'}});
  }
  if (!await authorized(request, writing ? env.EPRO_BACKUP_WRITE_TOKEN : env.EPRO_READ_TOKEN)) {
    return new Response(null, {status:401, headers});
  }
  const store = env.EPRO_COUNTER.getByName('hub-backup');
  try {
    if (!writing) return Response.json({savedAt: await store.readBackup()}, {headers});
    const stamp = request.headers.get('X-Backup-Saved-At') || '';
    const date = Date.parse(stamp);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(stamp)
        || !Number.isFinite(date) || date > Date.now() + 60000 || new Date(date).toISOString() !== stamp) {
      return new Response(null, {status:400, headers});
    }
    await store.saveBackup(stamp);
    return new Response(null, {status:204, headers});
  } catch {
    return new Response(null, {status:503, headers});
  }
}
