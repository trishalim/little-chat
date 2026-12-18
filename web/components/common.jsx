import { useEffect, useRef } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export function PageHeading({ title, description, children }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{title}</h1>
        {description && <p className="mt-2 text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </div>
  );
}

// Status is always written out; colour only reinforces it.
export function StatusBadge({ tone = 'neutral', children }) {
  return <Badge variant={tone}>{children}</Badge>;
}

// Errors are announced as alerts; everything else politely, as status.
export function Notice({ tone = 'default', title, children, className }) {
  const variant = { error: 'destructive', success: 'success', brand: 'brand' }[tone] || 'default';
  return (
    <Alert variant={variant} role={tone === 'error' ? 'alert' : 'status'} className={cn('mb-6', tone === 'error' && '[&_a]:font-semibold [&_a]:text-current [&_a]:underline', className)}>
      {title && <AlertTitle>{title}</AlertTitle>}
      {children && <AlertDescription>{children}</AlertDescription>}
    </Alert>
  );
}

export function Flash({ flash }) {
  if (!flash) return null;
  return <Notice tone={flash.error ? 'error' : 'success'}>{flash.text}</Notice>;
}

export function Field({ id, label, note, help, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {label}
        {note && <span className="font-normal text-muted-foreground">{note}</span>}
      </Label>
      {children}
      {help && (
        <p id={`${id}-help`} className="text-[0.8125rem] leading-relaxed text-muted-foreground">
          {help}
        </p>
      )}
    </div>
  );
}

export function Loading() {
  return (
    <p role="status" className="py-16 text-center text-sm text-muted-foreground">
      Loading…
    </p>
  );
}

export function LoadError({ error, onRetry }) {
  return (
    <Notice tone="error" title="This page didn’t load.">
      <p>{error.message}</p>
      <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
        Try again
      </Button>
    </Notice>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <section className="rounded-xl border border-dashed bg-card px-6 py-14 text-center">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </section>
  );
}

// A native <dialog>: focus trapping and Escape come from the browser, and it
// needs no injected styles, which the Content-Security-Policy forbids.
export function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onCancel, busy }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border bg-card p-6 text-card-foreground shadow-lg backdrop:bg-foreground/40"
    >
      <h2 id="confirm-title" className="text-lg font-semibold tracking-tight">
        {title}
      </h2>
      <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onCancel} autoFocus>
          Cancel
        </Button>
        <Button variant="destructive" onClick={onConfirm} disabled={busy} aria-busy={busy || undefined}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
