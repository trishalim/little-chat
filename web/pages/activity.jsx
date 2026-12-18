import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { EmptyState, Flash, Loading, LoadError, PageHeading, StatusBadge } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { formatTime, usePageTitle, useResource } from '@/lib/hooks';

const kinds = { dm: 'Direct message', comment: 'Comment reply', followup: 'Follow-up DM' };

function status(job) {
  if (job.status === 'review') return { text: 'Check Instagram', tone: 'danger' };
  if (job.waitingForDm) return { text: 'Waiting for DM', tone: 'neutral' };
  const text = job.status.charAt(0).toUpperCase() + job.status.slice(1);
  if (job.status === 'sent') return { text, tone: 'success' };
  if (['failed', 'expired'].includes(job.status)) return { text, tone: 'danger' };
  return { text, tone: 'neutral' };
}

export function Activity() {
  usePageTitle('Activity');
  const [params] = useSearchParams();
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const { data, error, loading, reload } = useResource(`/activity?page=${page}`);
  const [flash, setFlash] = useState(null);

  async function act(path, body) {
    try {
      const result = await api.post(path, body);
      setFlash({ text: result.message });
    } catch (e) {
      setFlash({ text: e.message, error: true });
    }
    await reload();
  }

  const heading = (
    <PageHeading title="Activity" description="What was sent, what’s waiting, and what needs attention.">
      <Button variant="outline" onClick={reload} disabled={loading}>
        Refresh
      </Button>
    </PageHeading>
  );
  if (!data) return <>{heading}{loading ? <Loading /> : <LoadError error={error} onRetry={reload} />}</>;

  return (
    <>
      {heading}
      <Flash flash={flash} />
      {data.jobs.length ? (
        <>
          <Card className="gap-0 divide-y py-0">
            {data.jobs.map((job) => (
              <Job key={job.id} job={job} onAct={act} />
            ))}
          </Card>
          <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-sm">
            {page > 1 ? <Link to={`/activity?page=${page - 1}`}>← Newer</Link> : <span />}
            <span className="text-muted-foreground">Page {page}</span>
            {data.hasMore ? <Link to={`/activity?page=${page + 1}`}>Older →</Link> : <span />}
          </nav>
        </>
      ) : (
        <EmptyState title="No replies yet." action={<Link to="/">View automations</Link>}>
          After you turn on an automation, matching comments and delivery results will appear here.
        </EmptyState>
      )}
      <p className="mt-6 text-[0.8125rem] leading-relaxed text-muted-foreground">
        “Sent” means Instagram accepted the request; it does not confirm the person read it. Times are in UTC.
      </p>
    </>
  );
}

function Job({ job, onAct }) {
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const { text, tone } = status(job);
  const run = async (path, body) => {
    setBusy(true);
    await onAct(path, body);
    setBusy(false);
  };
  const checkId = `checked-${job.id}`;
  return (
    <article className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold tracking-tight">{kinds[job.kind]}</h2>
        <StatusBadge tone={tone}>{text}</StatusBadge>
      </div>
      <p className="mt-1 text-[0.8125rem] text-muted-foreground">
        <Link to={`/automations/${job.automationId}`}>{job.automationName}</Link> · {formatTime(job.createdAt)}
      </p>
      <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{job.text}</p>
      <p className="mt-2 text-[0.8125rem] text-muted-foreground">
        {job.kind === 'followup' ? 'Recipient' : 'Comment'} ID: <code>{job.target}</code>
      </p>
      {job.error && <p className="mt-3 rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive">{job.error}</p>}
      {['failed', 'review'].includes(job.status) && (
        <div className="mt-4 grid gap-3">
          {job.status === 'review' && (
            <div className="flex items-start gap-3">
              <Checkbox id={checkId} checked={checked} onCheckedChange={(v) => setChecked(v === true)} className="mt-0.5" />
              <Label htmlFor={checkId} className="leading-snug font-normal">
                I checked Instagram. This was not already sent.
              </Label>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={busy || (job.status === 'review' && !checked)}
              onClick={() => run(`/jobs/${job.id}/retry`, job.status === 'review' ? { checked: 'yes' } : {})}
            >
              Retry delivery
            </Button>
            <Button variant="ghost" size="sm" className="text-muted-foreground" disabled={busy} onClick={() => run(`/jobs/${job.id}/dismiss`)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}
      {job.status === 'pending' && (
        <Button variant="ghost" size="sm" className="mt-3 -ml-3 text-muted-foreground" disabled={busy} onClick={() => run(`/jobs/${job.id}/dismiss`)}>
          Cancel delivery
        </Button>
      )}
    </article>
  );
}
