import { useState } from 'react';
import { ConfirmDialog, Field, Flash, Loading, LoadError, Notice, PageHeading, StatusBadge } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { formatTime, usePageTitle, useResource } from '@/lib/hooks';

const external = { target: '_blank', rel: 'noopener noreferrer' };

function Section({ title, description, children }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          <h2>{title}</h2>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="grid gap-5 text-sm leading-relaxed">{children}</CardContent>
    </Card>
  );
}

const Help = ({ children }) => <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">{children}</p>;

export function Settings() {
  usePageTitle('Instagram setup');
  const { data, error, loading, reload } = useResource('/settings');
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');

  // Runs one action; forms are cleared only when it succeeds.
  async function act(name, path, body, form) {
    setBusy(name);
    try {
      const result = await api.post(path, body);
      setFlash({ text: result.message });
      form?.reset();
      await reload();
    } catch (e) {
      setFlash({ text: e.message, error: true });
    } finally {
      setBusy('');
      setConfirming(false);
      window.scrollTo({ top: 0 });
    }
  }
  const submit = (name, path, fields) => (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(fields.map((f) => [f, form.elements[f].value]));
    act(name, path, values, form);
  };
  async function copy(id) {
    const input = document.getElementById(id);
    try {
      await navigator.clipboard.writeText(input.value);
      setCopyStatus('Copied.');
    } catch {
      input.focus();
      input.select();
      setCopyStatus('Select and copy the highlighted text.');
    }
  }

  const heading = <PageHeading title="Instagram setup" description="Connect your account once, then manage your automations." />;
  if (!data) return <div className="max-w-2xl">{heading}{loading ? <Loading /> : <LoadError error={error} onRetry={reload} />}</div>;
  const { connection, callbackUrl, verifyToken, local, verified, lastWebhook } = data;

  return (
    <div className="grid max-w-2xl gap-6">
      <div>
        {heading}
        <Flash flash={flash} />
        {connection && (
          <Card className="gap-2 py-5">
            <CardContent className="grid gap-1 text-sm">
              <div className="mb-1 flex flex-wrap items-center gap-3">
                <strong className="text-base">@{connection.username}</strong>
                <StatusBadge tone={connection.ready ? 'success' : 'neutral'}>{connection.ready ? 'Subscribed' : 'Setup incomplete'}</StatusBadge>
              </div>
              <p className="text-muted-foreground">Last Instagram webhook: {formatTime(lastWebhook)}</p>
              <p className="text-muted-foreground">
                {connection.expiresAt ? `Token expires: ${formatTime(connection.expiresAt)}` : 'Token expiry is unknown until its first successful refresh.'}
              </p>
              {connection.refreshError && <p className="mt-2 rounded-md bg-destructive-soft px-3 py-2 text-destructive">{connection.refreshError}</p>}
            </CardContent>
          </Card>
        )}
      </div>

      <Section title="1. Get your Instagram credentials">
        <ol className="grid list-decimal gap-3 pl-5 marker:font-semibold marker:text-muted-foreground">
          <li>
            Your Instagram account needs to be a <strong>Business or Creator</strong> account.
          </li>
          <li>
            Open{' '}
            <a href="https://developers.facebook.com/apps/" {...external}>
              Meta for Developers <span aria-hidden="true">↗</span>
            </a>
            , create an app with the Instagram API, and use <strong>Instagram API with Instagram Login</strong>.
          </li>
          <li>Add your own Instagram account as an app tester/account and accept its invitation in Instagram. Enable access to messages in Instagram’s connected tools settings.</li>
          <li>
            Give the app these permissions: <code>instagram_business_basic</code>, <code>instagram_business_manage_comments</code>, and{' '}
            <code>instagram_business_manage_messages</code>.
          </li>
          <li>
            In <strong>Instagram → API setup with Instagram business login</strong>, choose <strong>Generate token</strong> next to your account. Dashboard tokens are
            long-lived (60 days). Also copy your app secret from the Meta app dashboard.
          </li>
        </ol>
        <Help>
          For your own account, use the app’s permitted test/standard access where available. Meta may require review or additional setup for your app.{' '}
          <a href="https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/" {...external}>
            Meta setup guide <span aria-hidden="true">↗</span>
          </a>
        </Help>
        <form onSubmit={submit('connect', '/settings/connect', ['token', 'app_secret'])} className="grid gap-5 border-t pt-5">
          <Field id="token" label="Instagram access token">
            <Input id="token" name="token" type="password" required maxLength={4096} autoComplete="off" spellCheck={false} placeholder="Paste your token" />
          </Field>
          <Field id="app_secret" label="Meta app secret" help="Stored encrypted on the server. Saved secrets are never shown here.">
            <Input
              id="app_secret"
              name="app_secret"
              type="password"
              required
              minLength={32}
              maxLength={32}
              autoComplete="off"
              spellCheck={false}
              placeholder="Paste your app secret"
              aria-describedby="app_secret-help"
            />
          </Field>
          <div>
            <Button type="submit" disabled={busy === 'connect'} aria-busy={busy === 'connect' || undefined}>
              {connection ? 'Update connection' : 'Connect account'}
            </Button>
          </div>
        </form>
      </Section>

      <Section title="2. Set up Instagram webhooks">
        {local && (
          <Notice tone="brand" className="mb-0">
            This is running locally. Meta needs a public HTTPS address to deliver comments. Deploy this app, set APP_URL to that address, then use the callback below.
          </Notice>
        )}
        <p>In your Meta app’s Instagram webhook settings, enter:</p>
        {[
          ['callback', 'Callback URL', callbackUrl],
          ['verify', 'Verify token', verifyToken]
        ].map(([id, label, value]) => (
          <Field key={id} id={id} label={label}>
            <div className="flex gap-2">
              <Input id={id} readOnly value={value} className="bg-muted font-mono text-[0.8125rem]" />
              <Button type="button" variant="outline" onClick={() => copy(id)} aria-label={`Copy ${label.toLowerCase()}`}>
                Copy
              </Button>
            </div>
          </Field>
        ))}
        <p id="copy-status" role="status" className="-mt-3 min-h-5 text-[0.8125rem] text-muted-foreground">
          {copyStatus}
        </p>
        <Help>
          Choose “Verify and save” in Meta, then subscribe to the <code>comments</code> and <code>messages</code> webhook fields.
        </Help>
        <p>
          <StatusBadge tone={verified ? 'success' : 'neutral'}>{verified ? 'Callback verified' : 'Waiting for Meta verification'}</StatusBadge>
        </p>
        <div className="grid gap-3">
          <div>
            <Button onClick={() => act('subscribe', '/settings/subscribe')} disabled={!connection || !verified || busy === 'subscribe'}>
              Enable Instagram webhooks
            </Button>
          </div>
          <Help>
            After verifying in Meta,{' '}
            <button type="button" onClick={reload} className="cursor-pointer text-brand-deep underline underline-offset-4">
              check again
            </button>{' '}
            to enable the button. Then test with a real comment from another account.
          </Help>
        </div>
      </Section>

      {connection && (
        <Section
          title="Connection maintenance"
          description="Long-lived tokens are refreshed automatically each day while the server is running. A token must be at least 24 hours old to refresh."
        >
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => act('refresh', '/settings/refresh')} disabled={busy === 'refresh'}>
              Refresh token now
            </Button>
            <Button variant="destructive" onClick={() => setConfirming(true)}>
              Disconnect account
            </Button>
          </div>
        </Section>
      )}

      <Card className="py-0">
        <details>
          <summary className="px-6 py-5 text-base font-semibold">Change admin password</summary>
          <form onSubmit={submit('password', '/settings/password', ['current_password', 'new_password'])} className="grid gap-5 px-6 pb-6">
            <Field id="current_password" label="Current password">
              <Input id="current_password" name="current_password" type="password" required autoComplete="current-password" maxLength={200} />
            </Field>
            <Field id="new_password" label="New password" help="At least 12 characters. Changing it signs out other sessions.">
              <Input
                id="new_password"
                name="new_password"
                type="password"
                required
                autoComplete="new-password"
                minLength={12}
                maxLength={200}
                aria-describedby="new_password-help"
              />
            </Field>
            <div>
              <Button type="submit" variant="outline" disabled={busy === 'password'}>
                Update password
              </Button>
            </div>
          </form>
        </details>
      </Card>

      <ConfirmDialog
        open={confirming}
        title="Disconnect Instagram?"
        confirmLabel="Disconnect account"
        busy={busy === 'disconnect'}
        onCancel={() => setConfirming(false)}
        onConfirm={() => act('disconnect', '/settings/disconnect')}
      >
        This removes the saved credentials and pauses all automations. Queued deliveries are cancelled.
      </ConfirmDialog>
    </div>
  );
}
