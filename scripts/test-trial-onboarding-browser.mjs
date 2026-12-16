// Actual registration/download UI and server session cookies on disposable localhost origins.
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
const artifacts = path.resolve('../regression-artifacts/trial14-2026-12-15/website-browser'); mkdirSync(artifacts, { recursive: true });
const account = { id: 'onboarding-fixture', email: 'onboarding@example.invalid', business_name: 'Fixture Shop', full_name: 'Fixture Owner', trial: { status: 'not_started' }, licenses: [], billing: [] };
let registrations = 0; const requests = [];
const backend = http.createServer(async (req, res) => {
  requests.push(req.url);
  let raw = ''; for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
  if (req.url.endsWith('/account/register')) { registrations++; assert.equal(body.email, account.email); res.end(JSON.stringify({ account, token: 'isolated-onboarding-token', expires_in: 3600 })); }
  else if (req.url.endsWith('/account/me')) res.end(JSON.stringify({ account }));
  else if (req.url.endsWith('/account/licenses')) res.end(JSON.stringify({ licenses: [] }));
  else if (req.url.endsWith('/lead/capture')) res.end(JSON.stringify({ success: true }));
  else if (req.url.endsWith('/trial/request')) { res.statusCode = 400; res.end(JSON.stringify({ error: 'Connect your store before requesting a trial' })); }
  else if (req.url.endsWith('/account/billing')) res.end(JSON.stringify({ orders: [] }));
  else { res.statusCode = 404; res.end(JSON.stringify({ error: 'Disposable fixture route unavailable' })); }
});
await new Promise(resolve => backend.listen(0, '127.0.0.1', resolve));
process.env.ZAMERIA_BACKEND_URL = `http://127.0.0.1:${backend.address().port}/api/v1/zameria`;
process.env.ZAMERIA_SESSION_SECRET = 'isolated-onboarding-browser-session-secret';
const vite = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } }); await vite.listen();
const origin = `http://127.0.0.1:${vite.httpServer.address().port}`; process.env.ZAMERIA_SITE_ORIGIN = origin;
let browser, page;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  page = await context.newPage();
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
  page.on('response', response => { if (response.url().includes('/api/')) console.log(response.status(), response.url()); });
  await page.goto(origin + '/api/plugin/download');
  await page.getByRole('heading', { name: 'Create your account', exact: true }).waitFor();
  assert.match(page.url(), /next=/);
  await page.locator('#reg-store-name').fill('Fixture Shop'); await page.locator('#reg-email').fill(account.email); await page.locator('#reg-password').fill('isolated-fixture-password');
  const downloading = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  const file = await downloading; const output = path.join(artifacts, 'registered-plugin.zip'); await file.saveAs(output);
  const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
  assert.equal(hash(output), hash('public/downloads/zameria.zip')); assert.equal(registrations, 1);
  await page.getByRole('heading', { name: 'Set up your store', exact: true }).waitFor();
  await page.getByText(/Plugins → Add New → Upload Plugin/).waitFor();
  await page.screenshot({ path: path.join(artifacts, 'account-next-steps.png'), fullPage: true });
  const again = page.waitForEvent('download'); await page.getByRole('link', { name: 'Download WordPress plugin', exact: true }).click(); await again;
  const legacyLink = await context.request.get(origin + '/downloads/zameria.zip'); assert.equal(legacyLink.status(), 200); assert.equal(legacyLink.headers()['content-type'], 'application/zip');
  const fresh = await browser.newContext(); const anonymous = await fresh.request.get(origin + '/downloads/zameria.zip', { maxRedirects: 0 }); assert.equal(anonymous.status(), 303);
  await fresh.close(); await context.close();
  writeFileSync(path.join(artifacts, 'results.json'), JSON.stringify({ passed: true, checks: ['Anonymous download opens registration with a safe return destination', 'Registration sets a real server session and automatically downloads the exact plugin ZIP', 'Account dashboard displays WordPress installation and connection steps', 'Signed-in dashboard download works without registration', 'Legacy ZIP URL also enforces server authentication'], pluginSha256: hash(output), scope: 'Real website/Vite/account-cookie/download handlers and Chromium; isolated account-service fixture only' }, null, 2));
  console.log('PASS 5 website onboarding/download browser checks');
} catch (error) { console.log('Fixture requests:', requests, 'Registrations:', registrations); if (page) { console.log('PAGE:', await page.locator('body').innerText()); await page.screenshot({ path: path.join(artifacts, 'failure.png'), fullPage: true }); } throw error; } finally { await browser?.close(); await vite.close(); backend.closeAllConnections(); await new Promise(resolve => backend.close(resolve)); }
