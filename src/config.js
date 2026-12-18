import { DEFAULT_ALERT_FROM } from './alerts.js';
export function loadConfig(env = process.env) {
  const config = {
    port: Number(env.PORT || 3000), host: env.HOST || '127.0.0.1',
    appUrl: env.APP_URL || 'http://127.0.0.1:3000', databasePath: env.TURSO_DATABASE_URL || env.DATABASE_PATH || './data/little-chat.sqlite',
    databaseToken: env.TURSO_AUTH_TOKEN, cronSecret: env.CRON_SECRET, serverless: env.VERCEL === '1',
    sessionSecret: env.SESSION_SECRET, encryptionKey: env.ENCRYPTION_KEY,
    passwordHash: env.ADMIN_PASSWORD_HASH, verifyToken: env.WEBHOOK_VERIFY_TOKEN,
    apiVersion: env.META_API_VERSION || 'v24.0', production: env.NODE_ENV === 'production',
    trustProxy: Number(env.TRUST_PROXY || (env.VERCEL === '1' ? 1 : 0)),
    privacyContact: env.PRIVACY_CONTACT?.trim() || undefined,
    privacyProviders: env.PRIVACY_PROVIDERS?.trim() || (env.VERCEL === '1' ? 'Vercel hosts the application and processes queued work, and Turso stores application data.' : undefined),
    alertEmailTo: env.ALERT_EMAIL_TO || undefined, resendApiKey: env.RESEND_API_KEY || undefined
  };
  if (config.alertEmailTo || config.resendApiKey) {
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(config.alertEmailTo || '')) throw new Error('ALERT_EMAIL_TO must be one email address when alerts are enabled.');
    if (!config.resendApiKey) throw new Error('RESEND_API_KEY is required when ALERT_EMAIL_TO is set.');
    config.alertEmailFrom = env.ALERT_EMAIL_FROM || DEFAULT_ALERT_FROM;
  }
  if (!config.sessionSecret || config.sessionSecret.length < 32 || !/^[a-f0-9]{64}$/.test(config.encryptionKey || '') ||
      !/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(config.passwordHash || '') || !config.verifyToken || config.verifyToken.length < 32) {
    throw new Error('Missing or invalid secrets. Run npm run setup first.');
  }
  if (config.serverless && (!/^libsql:\/\//.test(config.databasePath) || !config.databaseToken || !config.cronSecret)) throw new Error('Vercel requires Turso credentials and CRON_SECRET.');
  const url = new URL(config.appUrl);
  if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/' || url.search || url.hash || url.username || url.password) throw new Error('APP_URL must be a plain http(s) origin.');
  if (config.production && url.protocol !== 'https:') throw new Error('Production requires an HTTPS APP_URL.');
  if (!/^v\d+\.0$/.test(config.apiVersion)) throw new Error('Invalid META_API_VERSION.');
  if (config.production && !config.privacyContact) throw new Error('Set PRIVACY_CONTACT to how people can reach you about their data (for example "@yourhandle on Instagram").');
  if ((config.privacyContact?.length || 0) > 300 || (config.privacyProviders?.length || 0) > 500) throw new Error('PRIVACY_CONTACT or PRIVACY_PROVIDERS is too long.');
  if (![0, 1].includes(config.trustProxy)) throw new Error('TRUST_PROXY must be 0 or 1.');
  config.appUrl = url.origin;
  return config;
}
