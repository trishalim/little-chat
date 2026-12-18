import { useState } from 'react';
import { Notice } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { usePageTitle } from '@/lib/hooks';

export function Login() {
  usePageTitle('Log in');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/login', { password: new FormData(event.currentTarget).get('password') });
      // A full load picks up the new session's CSRF token.
      window.location.assign('/admin');
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 py-12">
      <div className="brand mb-10">
        little chat
        <span className="brand-dot" aria-hidden="true" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight">Welcome back.</h1>
      <p className="mt-2 mb-8 text-muted-foreground">Log in to manage your Instagram automations.</p>
      {error && <Notice tone="error">{error}</Notice>}
      <Card className="py-6">
        <CardContent>
          <form onSubmit={submit} className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" autoComplete="current-password" required maxLength={200} autoFocus />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy || undefined}>
              Log in
            </Button>
          </form>
        </CardContent>
      </Card>
      <p className="mt-6 text-center text-xs text-muted-foreground">Private admin access.</p>
    </main>
  );
}
