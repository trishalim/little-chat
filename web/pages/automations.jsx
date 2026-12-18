import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState, Flash, Loading, LoadError, Notice, PageHeading, StatusBadge } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api';
import { useFlash, usePageTitle, useResource } from '@/lib/hooks';

export function Automations() {
  usePageTitle('Automations');
  const { data, error, loading, reload } = useResource('/automations');
  const [flash, setFlash] = useFlash();
  const [pausing, setPausing] = useState(null);

  async function pause(id) {
    setPausing(id);
    try {
      const result = await api.post(`/automations/${id}/pause`);
      setFlash({ text: result.message });
      await reload();
    } catch (e) {
      setFlash({ text: e.message, error: true });
    } finally {
      setPausing(null);
    }
  }

  const heading = (
    <PageHeading title="Automations" description="A comment comes in. Your reply goes out.">
      <Button asChild>
        <Link to="/automations/new">New automation</Link>
      </Button>
    </PageHeading>
  );
  if (!data) return <>{heading}{loading ? <Loading /> : <LoadError error={error} onRetry={reload} />}</>;
  const { rules, connection, problems } = data;

  return (
    <>
      {heading}
      <Flash flash={flash} />
      {!connection?.ready ? (
        <Notice tone="brand" title={connection ? 'Finish connecting Instagram.' : 'Connect Instagram to start sending.'}>
          <p>You can write and save your automations now.</p>
          <Link to="/settings" className="font-semibold">
            {connection ? 'Finish setup' : 'Connect Instagram'} <span aria-hidden="true">→</span>
          </Link>
        </Notice>
      ) : (
        <p className="mb-6 flex flex-wrap items-center gap-3 text-sm">
          <StatusBadge tone="success">Connected</StatusBadge>
          <span className="font-medium">@{connection.username}</span>
          <Link to="/settings" className="ml-auto">
            Manage
          </Link>
        </p>
      )}
      {connection?.refreshError && (
        <Notice tone="error">
          <p>
            {connection.refreshError} <Link to="/settings">Instagram setup</Link>
          </p>
        </Notice>
      )}
      {problems > 0 && (
        <Notice tone="error">
          <p>
            {problems} {problems === 1 ? 'delivery needs' : 'deliveries need'} attention. <Link to="/activity">View activity</Link>
          </p>
        </Notice>
      )}
      {rules.length ? (
        <Card className="gap-0 divide-y py-0">
          {rules.map((rule) => (
            <article key={rule.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-semibold tracking-tight">
                    <Link to={`/automations/${rule.id}`} className="text-foreground">
                      {rule.name}
                    </Link>
                  </h2>
                  <StatusBadge tone={rule.enabled ? 'success' : 'neutral'}>{rule.enabled ? 'On' : 'Draft / paused'}</StatusBadge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  When someone comments{' '}
                  {rule.keywords.map((keyword, i) => (
                    <span key={keyword}>
                      {i > 0 && ' or '}
                      <code>{keyword}</code>
                    </span>
                  ))}
                </p>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed [overflow-wrap:anywhere]">{rule.dm}</p>
                <a className="mt-2 inline-block text-[0.8125rem]" href={rule.reel_url} target="_blank" rel="noopener noreferrer">
                  View reel <span aria-hidden="true">↗</span>
                </a>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to={`/automations/${rule.id}`}>Edit</Link>
                </Button>
                {rule.enabled && (
                  <Button variant="outline" size="sm" onClick={() => pause(rule.id)} disabled={pausing === rule.id} aria-busy={pausing === rule.id || undefined}>
                    Pause
                  </Button>
                )}
              </div>
            </article>
          ))}
        </Card>
      ) : (
        <EmptyState
          title="Your first automation starts here."
          action={
            <Button asChild variant="outline">
              <Link to="/automations/new">Create an automation</Link>
            </Button>
          }
        >
          Paste a reel link, choose a keyword, and write the message you want to send.
        </EmptyState>
      )}
    </>
  );
}
