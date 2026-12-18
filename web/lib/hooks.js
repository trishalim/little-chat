import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from '@/lib/api';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} · Little Chat`;
  }, [title]);
}

// Loads JSON from the API. `reload` fetches again without clearing what's shown.
export function useResource(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      setState({ data: await api.get(path), error: null, loading: false });
    } catch (error) {
      setState((s) => ({ ...s, error, loading: false }));
    }
  }, [path]);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

// A one-time message carried to the next page in router state, like a server flash.
export function useFlash() {
  const location = useLocation();
  const navigate = useNavigate();
  const [flash, setFlash] = useState(location.state?.flash || null);
  useEffect(() => {
    if (location.state?.flash) {
      setFlash(location.state.flash);
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location, navigate]);
  return [flash, setFlash];
}

export const formatTime = (value) =>
  value ? `${new Date(Number(value)).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC` : 'Not yet';
