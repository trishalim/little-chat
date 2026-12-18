import { Link } from 'react-router';
import { EmptyState } from '@/components/common';
import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/lib/hooks';

export function NotFound({ message = 'This page doesn’t exist.' }) {
  usePageTitle('Not found');
  return (
    <EmptyState
      title="Not found"
      action={
        <Button asChild variant="outline">
          <Link to="/">Return to automations</Link>
        </Button>
      }
    >
      {message}
    </EmptyState>
  );
}
