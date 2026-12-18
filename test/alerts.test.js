import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { openDatabase, setConnection, getConnection } from '../src/db.js';
import { createEngine } from '../src/engine.js';
import { MetaError } from '../src/instagram.js';
import { createNotifier } from '../src/alerts.js';
import { loadConfig } from '../src/config.js';
const DAY = 86400000;
const TOKEN = 'TOKEN_DO_NOT_EXPOSE';

async function harness(t, { connectedAgo = 2 * DAY, expiresIn = 50 * DAY } = {}) {
  const db = await openDatabase(':memory:'); t.after(() => db.close());
  const config = { appUrl: 'https://chat.example', encryptionKey: randomBytes(32).toString('hex'), apiVersion: 'v24.0' };
  const sent = [];
  const notify = async (alert) => { sent.push(alert); return true; };
  const instagram = {
    identify: async () => ({ id: '100', username: 'creator' }),
    refresh: async (c) => ({ ...c, expiresAt: Date.now() + 60 * DAY, refreshError: null })
  };
  const engine = await createEngine(db, config, instagram, { notify });
  const now = Date.now();
  await setConnection(db, config, { id: '100', username: 'creator', token: TOKEN, appSecret: 'a'.repeat(32), ready: true,
    connectedAt: now - connectedAgo, expiresAt: expiresIn === null ? undefined : now + expiresIn });
  return { db, config, instagram, engine, sent, now };
}
const revoked = async () => { throw new MetaError('Instagram access token expired or was revoked. Reconnect in Instagram setup.'); };
const refreshFails = async () => { throw new MetaError('Could not refresh.'); };

test('a revoked token sends one alert without exposing the token', async t => {
  const h = await harness(t);
  h.instagram.refresh = refreshFails; h.instagram.identify = revoked;
  await h.engine.maintain(h.now);
  assert.equal(h.sent.length, 1);
  assert.match(h.sent[0].subject, /can.t send/i);
  assert.match(h.sent[0].text, /https:\/\/chat\.example\/admin\/settings/);
  assert(!JSON.stringify(h.sent).includes(TOKEN));
  // Same problem on later checks is not resent until three days have passed.
  await h.engine.maintain(h.now + DAY);
  await h.engine.maintain(h.now + 2 * DAY);
  assert.equal(h.sent.length, 1);
  await h.engine.maintain(h.now + 3 * DAY);
  assert.equal(h.sent.length, 2);
});

test('only one check runs per day, however often the worker wakes', async t => {
  const h = await harness(t);
  let checks = 0;
  h.instagram.refresh = async (c) => { checks++; throw new MetaError('nope'); };
  h.instagram.identify = revoked;
  await h.engine.maintain(h.now);
  await h.engine.maintain(h.now + 60000);
  await h.engine.maintain(h.now + 3600000);
  assert.equal(checks, 1);
  assert.equal(h.sent.length, 1);
});

test('a working token whose refresh fails warns before it expires', async t => {
  const h = await harness(t, { expiresIn: 5 * DAY });
  h.instagram.refresh = refreshFails;
  await h.engine.maintain(h.now);
  assert.equal(h.sent.length, 1);
  assert.match(h.sent[0].subject, /expires/i);
  assert.match(h.sent[0].text, /still working/i);
});

test('a refresh failure far from expiry still warns once, since it is the early sign', async t => {
  const h = await harness(t, { expiresIn: 40 * DAY });
  h.instagram.refresh = refreshFails;
  await h.engine.maintain(h.now);
  assert.equal(h.sent.length, 1);
  assert.match(h.sent[0].subject, /refresh/i);
});

test('recovery is reported once after a problem clears', async t => {
  const h = await harness(t);
  h.instagram.refresh = refreshFails; h.instagram.identify = revoked;
  await h.engine.maintain(h.now);
  h.instagram.refresh = async (c) => ({ ...c, expiresAt: h.now + 61 * DAY, refreshError: null });
  h.instagram.identify = async () => ({ id: '100', username: 'creator' });
  await h.engine.maintain(h.now + DAY);
  await h.engine.maintain(h.now + 2 * DAY);
  assert.equal(h.sent.length, 2);
  assert.match(h.sent[1].subject, /working again/i);
});

test('a healthy account sends nothing', async t => {
  const h = await harness(t);
  await h.engine.maintain(h.now);
  await h.engine.maintain(h.now + DAY);
  assert.equal(h.sent.length, 0);
});

test('failed deliveries since the last check are reported', async t => {
  const h = await harness(t);
  await h.db.prepare("INSERT INTO automations(id,name,reel_url,shortcode,media_id,keywords,dm,enabled,created_at) VALUES('r1','Guide','https://www.instagram.com/reel/ABC/','ABC','200','[\"guide\"]','Hi',1,?)").run(h.now - DAY);
  await h.db.prepare("INSERT INTO jobs(event_id,automation_id,kind,target,text,status,due_at,expires_at,created_at,error) VALUES('comment:1','r1','dm','c1','Hi','failed',?,?,?,'Instagram denied permission.')").run(h.now - 3600000, h.now + DAY, h.now - 3600000);
  await h.engine.maintain(h.now);
  assert.equal(h.sent.length, 1);
  assert.match(h.sent[0].subject, /1 message/i);
  assert.match(h.sent[0].text, /Activity/);
});

test('the daily check keeps the refreshed token encrypted', async t => {
  const h = await harness(t);
  h.instagram.refresh = async (c) => ({ ...c, token: 'rotated', expiresAt: h.now + 60 * DAY, refreshError: null });
  await h.engine.maintain(h.now);
  assert.equal((await getConnection(h.db, h.config)).token, 'rotated');
});

test('notifier sends through Resend without the API key in the body, and is off when unconfigured', async () => {
  assert.equal(createNotifier({}), null);
  const calls = [];
  const notify = createNotifier({ alertEmailTo: 'me@example.com', alertEmailFrom: 'Little Chat <onboarding@resend.dev>', resendApiKey: 're_test_key' },
    async (url, init) => { calls.push({ url, init }); return { ok: true, status: 200 }; });
  assert.equal(await notify({ subject: 'Hi', text: 'Body' }), true);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer re_test_key');
  const body = JSON.parse(calls[0].init.body);
  assert.deepEqual(body, { from: 'Little Chat <onboarding@resend.dev>', to: ['me@example.com'], subject: 'Hi', text: 'Body' });
  const failing = createNotifier({ alertEmailTo: 'me@example.com', resendApiKey: 're_test_key' }, async () => ({ ok: false, status: 403 }));
  assert.equal(await failing({ subject: 'Hi', text: 'Body' }), false);
});

test('an alert that fails to send is retried on the next daily check', async t => {
  const h = await harness(t);
  let attempts = 0;
  const engine = await createEngine(h.db, h.config, h.instagram, { notify: async () => { attempts++; return attempts > 1; } });
  h.instagram.refresh = refreshFails; h.instagram.identify = revoked;
  await engine.maintain(h.now);
  await engine.maintain(h.now + DAY);
  await engine.maintain(h.now + 2 * DAY);
  assert.equal(attempts, 2);
});

test('alert settings are validated together', () => {
  const base = { SESSION_SECRET: 'x'.repeat(32), ENCRYPTION_KEY: 'a'.repeat(64), ADMIN_PASSWORD_HASH: `${'a'.repeat(32)}:${'b'.repeat(128)}`, WEBHOOK_VERIFY_TOKEN: 'v'.repeat(32) };
  assert.equal(loadConfig(base).alertEmailTo, undefined);
  assert.equal(loadConfig({ ...base, ALERT_EMAIL_TO: 'me@example.com', RESEND_API_KEY: 're_x' }).alertEmailFrom, 'Little Chat <onboarding@resend.dev>');
  assert.throws(() => loadConfig({ ...base, ALERT_EMAIL_TO: 'me@example.com' }), /RESEND_API_KEY/);
  assert.throws(() => loadConfig({ ...base, RESEND_API_KEY: 're_x' }), /ALERT_EMAIL_TO/);
  assert.throws(() => loadConfig({ ...base, ALERT_EMAIL_TO: 'not-an-email', RESEND_API_KEY: 're_x' }), /ALERT_EMAIL_TO/);
});
