import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { backendBase, readSession } from '../../server/accountSession.js';

export default async function download(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const register = () => { res.statusCode = 303; res.setHeader('Location', '/get-started?next=%2Faccount%3Fdownload%3Dplugin'); res.end(); };
  if (!['GET', 'HEAD'].includes(req.method || '')) { res.statusCode = 405; res.end(); return; }
  const session = readSession(req);
  if (!session) return register();
  try {
    const response = await fetch(`${backendBase()}/account/me`, { headers: { Authorization: `Bearer ${session.token}` }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000) });
    if ([401, 403].includes(response.status)) return register();
    if (!response.ok) throw new Error('Account unavailable');
    const data = await response.json();
    if (String(data.account?.id) !== session.accountId) throw new Error('Account mismatch');
    const file = await readFile(path.join(process.cwd(), 'public/downloads/zameria.zip'));
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="zameria.zip"');
    res.setHeader('Content-Length', file.length);
    res.end(req.method === 'HEAD' ? undefined : file);
  } catch {
    res.statusCode = 503; res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Your plugin download is temporarily unavailable. Please return to your account and try again.');
  }
}
