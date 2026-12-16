import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import download from '../../api/plugin/download';
import { COOKIE, sealSession } from '../../server/accountSession';
process.env.ZAMERIA_SESSION_SECRET = 'download-regression-isolated-secret-only';
const previousFetch = globalThis.fetch;
const session = { token: 'fixture-token', accountId: 'fixture-account', email: 'fixture@example.invalid', expiresAt: Date.now() + 60000 };
let mode = 'ok', calls = 0;
globalThis.fetch = async () => { calls++; if (mode === 'offline') throw new Error('Fixture offline'); return new Response(JSON.stringify({ account: { id: mode === 'mismatch' ? 'someone-else' : session.accountId } }), { status: mode === 'revoked' ? 401 : 200 }); };
async function request(cookie = '', method = 'GET') {
  const headers: Record<string, unknown> = {}; let body: any;
  const res: any = { statusCode: 200, setHeader: (k: string, v: unknown) => { headers[k] = v; }, end: (v: unknown) => { body = v; } };
  await download({ method, headers: { cookie } } as any, res);
  return { status: res.statusCode, headers, body };
}
try {
  const anonymous = await request(); assert.equal(anonymous.status, 303); assert.match(String(anonymous.headers.Location), /get-started\?next=/); assert.equal(calls, 0);
  assert.equal((await request(`${COOKIE}=tampered`)).status, 303);
  assert.equal((await request(`${COOKIE}=${sealSession({ ...session, expiresAt: Date.now() - 1000 })}`)).status, 303);
  const cookie = `${COOKIE}=${sealSession(session)}`;
  const authenticated = await request(cookie); assert.equal(authenticated.status, 200); assert.deepEqual(authenticated.body, readFileSync('public/downloads/zameria.zip'));
  assert.equal(authenticated.headers['Cache-Control'], 'private, no-store'); assert.equal(authenticated.headers['Content-Type'], 'application/zip');
  const head = await request(cookie, 'HEAD'); assert.equal(head.status, 200); assert.equal(head.body, undefined);
  mode = 'revoked'; assert.equal((await request(cookie)).status, 303);
  mode = 'mismatch'; assert.equal((await request(cookie)).status, 503);
  mode = 'offline'; assert.equal((await request(cookie)).status, 503);
  assert.equal((await request(cookie, 'POST')).status, 405);
  assert(!existsSync('dist/downloads/zameria.zip'), 'The build must not publish a static ZIP that bypasses authentication');
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.equal(config.rewrites.find((row: any) => row.source === '/downloads/zameria.zip').destination, '/api/plugin/download');
  assert.equal(config.functions['api/plugin/download.ts'].includeFiles, 'public/downloads/zameria.zip');
  console.log('Plugin download: anonymous/expired/tampered/revoked sessions, real ZIP, HEAD, identity mismatch, unavailable backend, methods and static bypass checks passed.');
} finally { globalThis.fetch = previousFetch; }
