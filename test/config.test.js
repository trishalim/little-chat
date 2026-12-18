import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { loadConfig } from '../src/config.js';
import { privacyRoutes } from '../src/privacy.js';

const base = { SESSION_SECRET: 'x'.repeat(32), ENCRYPTION_KEY: 'a'.repeat(64), ADMIN_PASSWORD_HASH: `${'a'.repeat(32)}:${'b'.repeat(128)}`, WEBHOOK_VERIFY_TOKEN: 'v'.repeat(32) };
const production = { ...base, NODE_ENV: 'production', APP_URL: 'https://chat.example.com' };

test('production requires a privacy contact', () => {
  assert.throws(() => loadConfig(production), /PRIVACY_CONTACT/);
  assert.throws(() => loadConfig({ ...production, PRIVACY_CONTACT: '   ' }), /PRIVACY_CONTACT/);
  assert.equal(loadConfig({ ...production, PRIVACY_CONTACT: '@me on Instagram' }).privacyContact, '@me on Instagram');
  assert.equal(loadConfig(base).privacyContact, undefined);
});

test('TRUST_PROXY defaults to 1 on Vercel and 0 elsewhere, and can be overridden', () => {
  assert.equal(loadConfig(base).trustProxy, 0);
  const vercel = { ...production, PRIVACY_CONTACT: 'x', VERCEL: '1', TURSO_DATABASE_URL: 'libsql://db.example', TURSO_AUTH_TOKEN: 't', CRON_SECRET: 'c'.repeat(32) };
  assert.equal(loadConfig(vercel).trustProxy, 1);
  assert.equal(loadConfig({ ...vercel, TRUST_PROXY: '0' }).trustProxy, 0);
  assert.match(loadConfig(vercel).privacyProviders, /Vercel/);
});

test('privacy pages show the configured contact, escaped, and no default operator', async () => {
  const app = express();
  privacyRoutes(app, { privacyContact: '<b>@owner</b> on Instagram', privacyProviders: 'Hetzner hosts the server.' });
  for (const url of ['/privacy', '/data-deletion']) {
    const { text } = await request(app).get(url).expect(200);
    assert(text.includes('&lt;b&gt;@owner&lt;/b&gt; on Instagram'));
    assert(!text.includes('<b>@owner'));
    assert(!text.includes('instagram.com/'));
  }
  assert((await request(app).get('/privacy')).text.includes('Hetzner hosts the server.'));
});
