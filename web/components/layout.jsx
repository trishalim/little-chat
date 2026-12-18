import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

const links = [
  { to: '/', label: 'Automations', end: true },
  { to: '/activity', label: 'Activity' },
  { to: '/settings', label: 'Instagram setup' }
];

export function Layout() {
  const [leaving, setLeaving] = useState(false);
  async function logout() {
    setLeaving(true);
    try {
      await api.post('/logout');
    } finally {
      window.location.assign('/admin/login');
    }
  }
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-10 rounded-md bg-card px-4 py-2 text-sm font-semibold focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-10 px-4 sm:px-8">
          <Link to="/" className="brand h-16">
            little chat
            <span className="brand-dot" aria-hidden="true" />
          </Link>
          <nav aria-label="Admin" className="order-last -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:mx-0 sm:w-auto sm:flex-1 sm:gap-6">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className="flex h-12 shrink-0 items-center border-b-2 border-transparent px-1 text-sm font-medium text-muted-foreground no-underline hover:text-foreground hover:no-underline aria-[current=page]:border-brand-deep aria-[current=page]:text-foreground sm:h-16"
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground sm:ml-0" onClick={logout} disabled={leaving}>
            Log out
          </Button>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 outline-none sm:px-8 sm:py-12">
        <Outlet />
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        Little Chat <span aria-hidden="true">·</span> Private admin
      </footer>
    </div>
  );
}
