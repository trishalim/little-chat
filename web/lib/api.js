// JSON calls to /admin/api. Writes carry the session's CSRF token, which the
// server puts in the page's <meta name="csrf-token">.
let csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function call(path, options = {}) {
  let response;
  try {
    response = await fetch(`/admin/api${path}`, { credentials: 'same-origin', ...options });
  } catch {
    throw new ApiError('Could not reach Little Chat. Check your connection and try again.', 0);
  }
  const data = response.headers.get('content-type')?.includes('application/json') ? await response.json() : {};
  if (response.status === 401 && path !== '/login') {
    window.location.assign('/admin/login');
    throw new ApiError(data.error || 'Your session ended. Log in again.', 401);
  }
  if (!response.ok) throw new ApiError(data.error || 'Something went wrong. Reload and try again.', response.status);
  if (data.csrf) csrf = data.csrf;
  return data;
}

export const api = {
  get: (path) => call(path),
  post: (path, body = {}) => call(path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify(body) })
};
