import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Field, Loading, LoadError, Notice, PageHeading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { usePageTitle, useResource } from '@/lib/hooks';
import { NotFound } from '@/pages/not-found';

const blank = { name: '', reel_url: '', keywords: '', dm: '', comment_reply: '', followup: '', enabled: false };

export function AutomationForm() {
  const { id } = useParams();
  usePageTitle(id ? 'Edit automation' : 'New automation');
  if (!id) return <Editor initial={blank} />;
  return <ExistingEditor id={id} />;
}

function ExistingEditor({ id }) {
  const { data, error, loading, reload } = useResource(`/automations/${encodeURIComponent(id)}`);
  if (error?.status === 404) return <NotFound message="Automation not found." />;
  if (!data) return loading ? <Loading /> : <LoadError error={error} onRetry={reload} />;
  const { rule } = data;
  return <Editor key={rule.id} id={rule.id} initial={{ ...rule, keywords: rule.keywords.join(', ') }} />;
}

function Section({ title, children }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6">{children}</CardContent>
    </Card>
  );
}

function Editor({ id, initial }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const errorRef = useRef(null);
  const set = (key) => (event) => setValues((v) => ({ ...v, [key]: event.target.value }));
  const field = (key) => ({ id: key, name: key, value: values[key], onChange: set(key) });

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center' });
  }, [error]);

  async function submit(event) {
    event.preventDefault();
    const intent = event.nativeEvent.submitter?.value === 'enable' ? 'enable' : 'draft';
    setBusy(true);
    setError('');
    try {
      const { name, reel_url, keywords, dm, comment_reply, followup } = values;
      const result = await api.post(id ? `/automations/${encodeURIComponent(id)}` : '/automations', { name, reel_url, keywords, dm, comment_reply, followup, intent });
      navigate('/', { state: { flash: { text: result.message } } });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <Link to="/" className="mb-6 inline-block text-sm">
        <span aria-hidden="true">←</span> Automations
      </Link>
      <PageHeading title={id ? 'Edit automation' : 'New automation'} description="One reel. A keyword. Your replies." />
      <div ref={errorRef}>{error && <Notice tone="error">{error}</Notice>}</div>
      <form onSubmit={submit} className="grid gap-6">
        <Field id="name" label="Name" note="Just for you">
          <Input {...field('name')} placeholder="September guide" required maxLength={100} />
        </Field>
        <Section title="1. When someone comments">
          <Field id="reel_url" label="Reel or post link" help="Use a reel or post from your connected account.">
            <Input {...field('reel_url')} type="url" placeholder="https://www.instagram.com/reel/…/" required maxLength={500} aria-describedby="reel_url-help" />
          </Field>
          <Field
            id="keywords"
            label="Keywords"
            help="Separate with commas. Matches whole words, ignoring capitals. “Guide please!” matches “guide”. If multiple rules match, the oldest one wins."
          >
            <Input {...field('keywords')} placeholder="guide, link" required maxLength={500} aria-describedby="keywords-help" />
          </Field>
          <KeywordTester keywords={values.keywords} />
        </Section>
        <Section title="2. Send them a DM">
          <Field id="dm" label="Your message" help="You can include a link. Instagram allows one initial DM per comment.">
            <Textarea {...field('dm')} rows={5} required maxLength={1000} placeholder="Hey! Here’s the guide you asked for: https://…" aria-describedby="dm-help" />
          </Field>
          <Field
            id="comment_reply"
            label="Public comment reply"
            note="Optional"
            help="Posted after Instagram accepts your DM. Add one reply per line to randomly choose between variations."
          >
            <Textarea {...field('comment_reply')} rows={2} maxLength={1000} placeholder="Sent! Check your DMs." aria-describedby="comment_reply-help" />
          </Field>
        </Section>
        <Section title="3. If they reply to your DM">
          <Field
            id="followup"
            label="Follow-up message"
            note="Optional"
            help="Sent once after their first text reply, within Instagram’s 24-hour reply window. Leave blank to handle replies yourself."
          >
            <Textarea {...field('followup')} rows={3} maxLength={1000} placeholder="You’re welcome! Let me know how you get on." aria-describedby="followup-help" />
          </Field>
        </Section>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" name="intent" value="enable" size="lg" disabled={busy}>
              {initial.enabled ? 'Save & keep on' : 'Save & turn on'}
            </Button>
            <Button type="submit" name="intent" value="draft" variant="outline" size="lg" disabled={busy}>
              Save as draft
            </Button>
            <Link to="/" className="text-sm sm:px-2">
              Cancel
            </Link>
          </div>
          <p className="mt-4 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Turning this on applies to new comments. Saving an edit cancels queued replies with the previous copy.
          </p>
        </div>
      </form>
    </div>
  );
}

function KeywordTester({ keywords }) {
  const [comment, setComment] = useState('');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  async function test() {
    setBusy(true);
    setResult('Checking…');
    try {
      const data = await api.post('/preview', { keywords, comment });
      setResult(data.matches ? 'Match. This comment would trigger your DM when the automation is on.' : 'No match. This comment would not trigger a reply.');
    } catch {
      setResult('Could not check this comment. Reload the page and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="group rounded-lg border bg-muted/50 px-4 py-3">
      <summary className="text-sm font-semibold">Test a comment</summary>
      <div className="grid gap-4 pt-4">
        <p className="text-[0.8125rem] text-muted-foreground">Preview the keyword match. This does not send anything to Instagram.</p>
        <Field id="test_comment" label="Example comment">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="test_comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  test();
                }
              }}
              placeholder="Guide please!"
              maxLength={1000}
            />
            <Button type="button" variant="outline" onClick={test} disabled={busy}>
              Test keyword
            </Button>
          </div>
        </Field>
        <p role="status" className="min-h-5 text-sm font-medium">
          {result}
        </p>
      </div>
    </details>
  );
}
