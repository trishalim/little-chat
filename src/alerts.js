export const DEFAULT_ALERT_FROM = 'Little Chat <onboarding@resend.dev>';

// Owner alerts go through Resend's HTTP API. Messages carry no tokens, secrets or
// Instagram user data: only what is wrong and a link to the admin page.
export function createNotifier(config, fetcher = fetch) {
  if (!config.alertEmailTo || !config.resendApiKey) return null;
  return async function notify({ subject, text }) {
    try {
      const response = await fetcher('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(15000),
        headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: config.alertEmailFrom || DEFAULT_ALERT_FROM, to: [config.alertEmailTo], subject, text })
      });
      if (!response.ok) console.error(`Alert email was not accepted (HTTP ${response.status}).`);
      return response.ok;
    } catch {
      console.error('Alert email could not be sent.');
      return false;
    }
  };
}
